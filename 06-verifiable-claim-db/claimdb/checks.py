"""재현 계산 함수 모음.

모든 함수는 문자열 숫자를 Fraction으로 받아 정확한 유리수로 계산한다.
부동소수점 반올림이 판정을 흔들지 않도록, 표시용 반올림은 하지 않는다.
새 계산이 필요하면 여기에 함수를 더하고 FUNCTIONS에 이름을 등록한다.
"""
from fractions import Fraction

HUNDRED = Fraction(100)


def pb_star_pct(r_pct, g_pct, b_pct):
    """부채비율 안정화에 필요한 기초재정수지 pb* = (r − g)/(1 + g) · b, GDP 대비 %.

    korea-fiscal-model의 `stationary_pb_iff` 정리가 이 식의 필요충분조건을 증명한다.
    """
    r, g, b = r_pct / HUNDRED, g_pct / HUNDRED, b_pct / HUNDRED
    return (r - g) / (1 + g) * b * HUNDRED


def growth_pct(current, increase):
    """전년 대비 증가율(%): 증가분 / (현재값 − 증가분)."""
    previous = current - increase
    return increase / previous * HUNDRED


def change_pct(previous, current):
    """previous에서 current로의 변화율(%)."""
    return (current - previous) / previous * HUNDRED


def stationary_residual(r_pct, g_pct, b_pct):
    """pb*를 다음 기 부채식 b' = (1 + r)/(1 + g) · b − pb에 다시 넣었을 때 b' − b.

    식이 맞으면 어떤 입력에서도 정확히 0이다. 정확 유리수로 계산하므로 반올림 오차가 없다.
    """
    r, g, b = r_pct / HUNDRED, g_pct / HUNDRED, b_pct / HUNDRED
    pb = pb_star_pct(r_pct, g_pct, b_pct) / HUNDRED
    return (1 + r) / (1 + g) * b - pb - b


def ratio_pct(numerator, denominator):
    return numerator / denominator * HUNDRED


def difference(a, b):
    return a - b


def linear_path(start, step, steps):
    """start에서 매기 step씩 steps번 더한 값. 예: 9% + 0.5%p × 8 = 13%."""
    return start + step * steps


def implied_denominator(amount, ratio_pct_value):
    """금액과 비율(%)로부터 분모(예: 명목 GDP)를 되계산한다."""
    return amount / (ratio_pct_value / HUNDRED)


FUNCTIONS = {
    "pb_star_pct": pb_star_pct,
    "growth_pct": growth_pct,
    "change_pct": change_pct,
    "stationary_residual": stationary_residual,
    "ratio_pct": ratio_pct,
    "difference": difference,
    "linear_path": linear_path,
    "implied_denominator": implied_denominator,
}
