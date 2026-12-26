"""Reproduce the paper's illustrative hardware and cost scenarios; Python 3.9+."""
from decimal import Decimal as D, ROUND_CEILING as UP, ROUND_FLOOR as DOWN
from math import log, log1p, floor

GPU = 3_120_000
GPU_PER_SERVER = 8
SERVERS = GPU // GPU_PER_SERVER
FP8_DENSE = D("36e15")
SERVER_KW = D("14.3")
BASE_PUE = D("1.20")
TARGET = SERVERS * FP8_DENSE * D("0.40")
IT_MW = SERVERS * SERVER_KW / 1000
HOURS = 8760
FX = D("1450")  # Example KRW/USD exchange rate, not an observed quote.
BILLION = D("1e9")


def crf(rate, years):
    """Capital recovery factor, with zero residual value."""
    return D(1) / years if rate == 0 else rate / (1 - (1 + rate) ** -years)


def footprint(eta, pue):
    servers = int((TARGET / (FP8_DENSE * eta)).to_integral_value(rounding=UP))
    per_site = int((D(100000) / (SERVER_KW * pue)).to_integral_value(rounding=DOWN))
    sites = (servers + per_site - 1) // per_site
    return servers * GPU_PER_SERVER, servers * SERVER_KW * pue / D("1e6"), sites


def own(server_usd, site_usd_mw, power_fraction, electricity, extra_annual=0):
    """Partial self-build model; site benchmark per installed server IT MW."""
    hardware = SERVERS * server_usd
    site = IT_MW * site_usd_mw
    kwh = IT_MW * 1000 * BASE_PUE * power_fraction * HOURS
    power_bill = kwh * electricity
    annual = hardware * crf(D(".08"), 4) + site * crf(D(".08"), 20) + power_bill + extra_annual
    return hardware + site, kwh, power_bill, annual



def crossing(initial, target, factor):
    """Earliest integer crossing, using exact decimals for these inputs."""
    if not (initial > 0 and target > 0 and factor > 1):
        raise ValueError("positive capacities and growth above one required")
    years = 0
    current = D(initial)
    # Cap iterations defensively; valid paper cases require at most 19 years.
    while current < target:
        if years >= 100:
            raise ValueError("no crossing within the 100-year model horizon")
        years += 1
        current *= factor
    return years


def zero_failure_examples():
    """Minimum failure-free IID trials with one-sided bound strictly below p."""
    return tuple(floor(log(0.05) / log1p(-p)) + 1 for p in (0.001, 0.0001))


def main():
    cases = [(".25","1.20"), (".40","1.10"), (".40","1.20"), (".40","1.35"), (".60","1.20")]
    actual = [footprint(D(e), D(p)) for e, p in cases]
    assert actual == [
        (4992000,D("10.70784"),108), (3120000,D("6.1347"),62),
        (3120000,D("6.6924"),67), (3120000,D("7.52895"),76),
        (2080000,D("4.4616"),45),
    ]
    assert TARGET == D("5.616e21")
    print("eta,pue,gpus,GW,sites")
    for (eta,pue),(gpu,gw,sites) in zip(cases,actual):
        print(f"{eta},{pue},{gpu},{gw:.5f},{sites}")
    print("rate_USD/server-hour,90_days_USD_billion,365_days_USD_billion,365_days_KRW_trillion")
    for rate in (D("61.52"), D("115.04")):
        print(f"{rate},{SERVERS*90*24*rate/BILLION:.4f},{SERVERS*HOURS*rate/BILLION:.4f},"
              f"{SERVERS*HOURS*rate*FX/D('1e12'):.4f}")
    print("scenario,CAPEX_USD_billion,TWh,Power_bill_USD_billion,Annualized_USD_billion")
    for name, price, mw, fraction, e in (
        ("low", 300000, 14000000, ".65", ".0600"),
        ("base", 360000, 15000000, ".80", ".0916"),
        ("high", 500000, 16000000, "1.00", ".1300"),
    ):
        capex,kwh,bill,annual = own(price,mw,D(fraction), D(e))
        assert annual > bill
        print(f"{name},{capex/BILLION:.4f},{kwh/BILLION:.4f},{bill/BILLION:.4f},{annual/BILLION:.4f}"
              f"; KRW trillion {capex*FX/D('1e12'):.4f}, {annual*FX/D('1e12'):.4f}")
    assert own(360000, 15000000, D(".80"), D(".0916"))[:3] == (
        D("224055000000"), D("46900339200"), D("4296071070.72"))
    assert D("575")*18_500_000/D("1e9") == D("10.6375")
    assert 30*65_000_000 == 1_950_000_000
    train_hours = D("1e28") / (D(3600) * TARGET)
    print(f"1e28 FLOP example: {train_hours:.2f} hours; " +
          ", ".join(f"{SERVERS * train_hours * r / BILLION:.3f} billion USD"
                    for r in (D("61.52"), D("115.04"))))
    data = [("slow","1.25","1.10"), ("reference","1.40","1.20"), ("fast","1.60","1.35")]
    years = []
    print("scenario,hardware_crossing_year,same_task_crossing_year")
    for name, h, a in data:
        hardware, same_task = (2026 + crossing(100000, GPU, f) for f in (D(h), D(h)*D(a)))
        years.append((hardware, same_task))
        print(f"{name},{hardware},{same_task}")
    # Table 5: published start (1.475M H100-equivalents, H100/B200 dense peak 0.44).
    start = int(D(1_475_000) * D("0.44"))
    assert start == 649_000
    published = data + [("trend 2.5x","2.50","3.00"), ("trend 3.3x","3.30","3.00")]
    anchored = []
    for name, h, a in published:
        pair = tuple(2026 + crossing(start, GPU, f) for f in (D(h), D(h)*D(a)))
        anchored.append(pair)
        print(f"published start: {name},{pair[0]},{pair[1]}")
    assert anchored == [(2034,2031),(2031,2030),(2030,2029),(2028,2027),(2028,2027)]
    # Published intervals for the algorithmic factor: 1.0 (no gain), 1.536 and
    # 6.754 (Gundlach et al., 90%), 14- and 5-month halving (Ho et al., 95%).
    factors = (D(1), D("1.536"), D(2)**(D(12)/D(14)), D(2)**(D(12)/D(5)), D("6.754"))
    bounds = {h: [2026 + crossing(start, GPU, D(h)*a) for a in factors] for h in ("2.50","3.30")}
    print("Table 5 algorithmic bounds:", bounds)
    assert bounds == {"2.50": [2028,2028,2028,2027,2027], "3.30": [2028,2027,2027,2027,2027]}
    # Stress input: all open-weight models, based on inference price, not training efficiency.
    stress = {h: 2026 + crossing(start, GPU, D(h)*D("0.850")) for h in ("2.50", "3.30")}
    print("Table 5 all-open-weight price sensitivity:", stress)
    assert stress == {"2.50": 2029, "3.30": 2028}
    # Cross-check: 2e22 FP16 FLOP/s in mid-2030 at 2.5x per year (Pilz et al.).
    fp16_peak = SERVERS * FP8_DENSE / 2
    assert fp16_peak == D("7.02e21")
    crosscheck = 2030.5 - log(2e22 / float(fp16_peak)) / log(2.5)
    print(f"Trend passes fleet FP16 peak around {crosscheck:.1f}")
    assert 2029 <= crosscheck < 2030
    # Earlier CoreWeave list price (before December 1, 2026).
    print(f"CoreWeave at 68.80: {SERVERS*HOURS*D('68.80')/BILLION:.2f} billion USD per 365 days")
    assert years == [(2042,2037),(2037,2033),(2034,2031)]
    assert [2026 + crossing(50000, GPU, f) for f in (D("1.4"), D("1.68"))] == [2039,2034]
    assert zero_failure_examples() == (2995, 29956)
    print("Failure-free IID trial examples:", zero_failure_examples())
    print("Assertions passed.")


if __name__ == "__main__":
    main()
