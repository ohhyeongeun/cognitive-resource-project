# 초지능 연산·비용과 기업 주권 / Compute, alignment, and corporate sovereignty

두 개의 독립 연구 원고입니다. 계산 논문은 하드웨어·전력·비용을 점검하고 연산 등가치의 조건부 시나리오를 제시합니다. 제도 논문은 기능하는 국가가 동의하지 않는 조건에서 재산권·위임 자치·국가성이 왜 다른지 비교합니다. 동료심사를 거치지 않았습니다.

Two independent working papers, not peer reviewed. The compute paper audits equipment, power, and costs and presents conditional compute-equivalence scenarios. The sovereignty paper distinguishes ownership, delegated authority, and statehood under a functioning, non-consenting host state.

| 원고 / Paper | 국문 / Korean | 영문 / English | 중문 / Chinese |
|---|---|---|---|
| 초지능의 연산 요구량은 추정 가능한가 / Can We Estimate the Compute Requirements of Superintelligence? | [Markdown](compute.ko.md) · [LaTeX](latex/compute.ko.tex) · [PDF](latex/compute.ko.pdf) | [Markdown](compute.en.md) · [LaTeX](latex/compute.en.tex) · [PDF](latex/compute.en.pdf) | [Markdown](compute.zh.md) · [LaTeX](latex/compute.zh.tex) · [PDF](latex/compute.zh.pdf) |
| 기업의 기술력이 왜 곧 주권이 되지 않는가 / Why Corporate Technological Power Does Not Confer Sovereignty | [Markdown](sovereignty.ko.md) · [LaTeX](latex/sovereignty.ko.tex) · [PDF](latex/sovereignty.ko.pdf) | [Markdown](sovereignty.en.md) · [LaTeX](latex/sovereignty.en.tex) · [PDF](latex/sovereignty.en.pdf) | [Markdown](sovereignty.zh.md) · [LaTeX](latex/sovereignty.zh.tex) · [PDF](latex/sovereignty.zh.pdf) |

## 재현 / Reproduce

From this directory, run with Python 3.9+ and Lean 4.19.0 (the local toolchain is pinned; if using elan, install it first).

```sh
python3 reproduce_compute.py
lean -DwarningAsError=true Verify.lean
```

[Compute script](reproduce_compute.py): only the standard library. Reproduces dollar and won cost subtotals, power, capacity, the scenario crossing years, and illustrative IID zero-failure trial counts. [Lean audit](Verify.lean): certifies discrete equipment and power arithmetic, cost arithmetic and rational annualization bounds, first crossing in the six growth cases of Table 4 (Table 5, which uses a published starting estimate, is checked only by the Python script), and one conditional result about public-service continuity. Its original 14 audited results do not rely on axioms; the additional timing results use only standard `propext`. No `sorryAx`, no custom axioms. It does not verify the Python implementation end-to-end, data provenance, law, observed hardware performance, capability, or alignment.

연산 등가 도달연도는 가정으로부터 계산한 값이며 초지능 출현 또는 정렬 날짜가 아닙니다. 비용 역시 구매·임대 계약가나 총소유비용이 아닙니다. / A compute crossing is not a predicted emergence or alignment date. The partial cost figures are neither contract quotes nor total cost of ownership.

## LaTeX

Standalone XeLaTeX sources are included. Korean versions need the font **Noto Serif CJK KR** and English versions use TeX defaults. Chinese versions need **Noto Serif CJK SC** and are translations; the English text prevails. To build all PDFs from this directory:

```sh
mkdir -p build
for manuscript in latex/*.tex; do
  latexmk -xelatex -interaction=nonstopmode -halt-on-error -outdir=build "$manuscript"
done
```

The Markdown papers are the editable source of record. The bibliography appears as linked footnotes in the manuscripts. No private transcripts, messages, or personal metadata are included. Project license: [Apache-2.0](../../LICENSE) for the repository's original material in this directory; external material is not relicensed.
