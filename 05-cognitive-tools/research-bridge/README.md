# 연구·형식증명 브리지 / Research-to-proof bridge

논문별로 직관, 원문 명제, 경계 사례, 검증 범위, 출처를 한국어·영어로 함께 읽는 오프라인 작은 도구입니다. 첫 카드는 토로이달 격자의 단어 표현수입니다. Python 3.8+만 필요하며 인터넷, 계정, 외부 라이브러리는 필요하지 않습니다.

```sh
python bridge.py --lang ko --check
python bridge.py --lang en --check
python -m unittest -v
```

3×3, 3×4의 논문 제시 단어를 각각 정점쌍 36개, 66개에 대조합니다. 후보 단어의 검증이지 최소 표현수 계산이나 일반 추측 증명이 아닙니다. 4×4는 후속 논문을 인용만 하며 자체 검증하지 않습니다. 이 패키지는 Lean을 실행하지 않습니다.

The first bilingual card separates the original conjecture, small explicit witnesses, a later special-case result, and what the local check actually verifies. `--check` checks fixed witnesses, not the open conjecture. It does not run Lean.

## 출처 및 재사용 / Attribution and reuse

- Alshammari, Kitaev and Pyatkin, *On the representation number of grid graphs and cylindric grid graphs*, [arXiv:2507.16469v1, §4](https://arxiv.org/html/2507.16469v1#S4). Original preprint: CC BY 4.0. The two letter words are transcribed as zero-based integers without changing their order. The explanations are newly written.
- Pyatkin and Safarova, *The four-dimensional Boolean cube is not 3-representable*, [DOI:10.33048/daio.2026.33.858](https://doi.org/10.33048/daio.2026.33.858). Linked and summarized; no article text included.
- Checker and tests: MIT (see [LICENSE](LICENSE)). The bilingual notes, README text, and adapted witness data: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with original attribution above preserved. No article or third-party PDF is distributed.
