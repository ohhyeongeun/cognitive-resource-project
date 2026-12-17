#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Offline Korean/English reader and exact witness checker. Text licensing: README.md."""
import argparse
from collections import Counter
from itertools import combinations

PAPER = "https://arxiv.org/html/2507.16469v1#S4"
SMALL_CASE = "https://doi.org/10.33048/daio.2026.33.858"
# Numeric transcription of the two witnesses in arXiv:2507.16469v1 §4.
WITNESSES = {
    (3, 3): (0,1,2,3,4,5,6,0,3,7,8,6,1,2,0,4,7,1,5,3,4,8,6,7,2,5,8),
    (3, 4): (0,9,1,10,2,3,0,4,1,11,5,2,6,3,9,0,7,10,8,6,4,7,5,3,1,4,11,2,8,5,9,6,10,7,11,8),
}

NOTES = {
    "ko": """토로이달 격자의 단어 표현수
직관: 격자의 위아래와 좌우 끝을 각각 이어 두 방향 모두 순환하게 합니다.
정점마다 기호를 주고, 각 기호를 똑같이 k번 쓰면 표현 후보가 됩니다.
두 기호만 남겼을 때 번갈아 나오는 정점쌍이 정확히 간선과 같아야 합니다.
원문 추측: m,n ≥ 3이고 m+n ≥ 8이면 모든 C_m □ C_n의 표현수는 4 이상입니다.
경계 사례: m+n < 8인 3×3과 3×4에는 논문이 제시한 3-균일 표현이 있습니다.
검증 범위: 이 프로그램은 두 후보 단어가 모든 정점쌍에 맞는지만 검사합니다.
최소 표현수, 3-표현의 부재, 일반 추측의 증명은 검사하지 않습니다.
별도 결과: 후속 논문은 4×4와 동형인 4차원 큐브의 3-표현 불가를 보고합니다.
이 후속 결과는 인용일 뿐, 이 프로그램에서 재현한 결과가 아닙니다.""",
    "en": """Word representation of toroidal grids
Intuition: connect opposite boundaries of a grid, so each coordinate wraps around.
A candidate word uses one symbol for each vertex and repeats every symbol k times.
After retaining only the symbols of a vertex pair, their symbols must alternate exactly when the pair is an edge.
Source conjecture: if m,n ≥ 3 and m+n ≥ 8, the representation number of C_m □ C_n is at least four.
Boundary cases: the paper gives 3-uniform witnesses for 3×3 and 3×4, both below the cutoff.
Verification scope: this program checks the two supplied witnesses against every vertex pair.
It does not check the minimum, rule out 3-representations, or prove the general conjecture.
Separate result: a later paper reports that the 4-dimensional cube, isomorphic to 4×4, is not 3-representable.
That is a literature result, not a result reproduced by this program.""",
}


def adjacent(m, n, a, b):
    """Indices enumerate the first coordinate fastest."""
    ax, ay = a % m, a // m
    bx, by = b % m, b // m
    return ((ay == by and (ax - bx) % m in {1, m - 1})
            or (ax == bx and (ay - by) % n in {1, n - 1}))


def check_word(m, n, k, word):
    """Return (is_valid, tested_pair_count, first_failure); never search for a word."""
    if m < 3 or n < 3 or k < 1:
        raise ValueError("m,n ≥ 3; k ≥ 1")
    word = tuple(word)
    if Counter(word) != {v: k for v in range(m * n)}:
        return False, 0, "wrong symbol multiplicities"
    count = 0
    for a, b in combinations(range(m * n), 2):
        count += 1
        projected = [x for x in word if x in (a, b)]
        alternating = all(x != y for x, y in zip(projected, projected[1:]))
        if alternating != adjacent(m, n, a, b):
            return False, count, f"pair {a},{b}"
    return True, count, None


def main(argv=None):
    parser = argparse.ArgumentParser(description="Korean/English offline research note and finite witness test")
    parser.add_argument("--lang", choices=NOTES, default="ko")
    parser.add_argument("--check", action="store_true", help="run the two finite witness checks")
    args = parser.parse_args(argv)
    print(NOTES[args.lang], f"\nSource / 원문: {PAPER}\nFollow-up / 후속 논문: {SMALL_CASE}")
    if args.check:
        all_valid = True
        for (m, n), word in WITNESSES.items():
            valid, count, failure = check_word(m, n, 3, word)
            all_valid &= valid
            print(f"{m}×{n} k=3: {'PASS' if valid else 'FAIL'} ({count} vertex pairs)"
                  + (f": {failure}" if failure else ""))
        return 0 if all_valid else 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
