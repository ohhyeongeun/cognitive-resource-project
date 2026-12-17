# 인류 인지자원 확충 추가 프로젝트 6: 검증 가능한 공공·과학 주장 DB

산문형 팩트체크의 확장 한계를 짚고, 구조화 주장 분해·자동 검증·편향 통제 거버넌스를 결합한 MVP 설계안을 정리한다.
수치는 2026-12-17에 원문과 대조했고, 원본 초안에서 고친 곳은 [`VERIFICATION.md`](VERIFICATION.md)에 모았다. 설계안을 그대로 구현한 시제품은 [`claimdb/`](claimdb/)에 있다.

- **3.36억** — Wikidata의 참조(reference) 레코드 수, 2022년 9월 기준 335,960,448건 (Schuster, Anjomshoaa & Polleres 2024)
- **1~5** — Google 문서가 ClaimReview 숫자 척도의 **예시**로 든 범위(1 = 거짓, 5 = 사실). 표준 척도는 아니며 발행처가 숫자와 문구의 대응을 정한다
- **2021년 1월** — Birdwatch(현 Community Notes) 출범. 지금은 채점 코드(Apache-2.0)와 노트·평가 데이터가 매일 공개된다

## 산문형 검증은 확장과 재현에 한계가 있다

사람이 쓰는 기사형 팩트체크는 오정보 확산 속도를 따라잡기 어렵고, 근거와 계산 과정이 문단 속에 묻혀 재검증 비용이 크다. 자동화 연구도 주장 탐지 → 근거 검색 → 판정이 차례로 이어지며 앞 단계의 오류가 뒤로 쌓인다고 정리한다 (Zeng, Abumansour & Zubiaga 2021; Guo, Schlichtkrull & Vlachos, *TACL* 2022).

| 기존 산문형 팩트체크 | 구조화 분해 + 자동 검증 |
|---|---|
| 결론·전제·수치가 긴 문장에 섞여 일부만 고쳐도 전체를 다시 써야 한다 | 전제·수치·출처·반론을 원자 단위로 나눠 쟁점별로 정정·재사용한다 |
| 수치 계산과 통계 전제를 독자가 따로 돌려 보기 어렵다 | 수치는 Python 스크립트로, 엄밀한 하위 명제는 Lean 4로 결정적으로 다시 검사한다 |
| 표현만 바뀐 같은 주장을 매번 새로 검증한다 | 새 데이터나 반론이 들어오면 의존 그래프로 연결된 결론만 다시 평가한다 |

### 설계 유의점: 분해는 근거와 맞출 수 있는 만큼만

- Hu, Long & Wang(*NAACL* 2025, "Decomposition Dilemmas")은 주장 분해가 정확도를 올리는 만큼 분해 과정에서 잡음도 들어온다는 **트레이드오프**를 보였다.
- Akhter 외(*IJCAI* 2026, "The Alignment Bottleneck")는 분해가 **하위 주장마다 정렬된 세밀한 근거가 있을 때만** 유의하게 도움이 되고, 원 주장 수준의 근거를 반복해 붙이면 오히려 성능이 떨어질 수 있으며, 확신 없는 하위 판정은 보류하는 편이 오류 전파를 줄인다고 보고했다.
- 따라서 원자화는 근거와 1:1로 맞출 수 있는 최소 수준까지만 하고, 잘라 내며 잃는 맥락은 한정자(시점·범위·단위)로 붙인다.

## 기존 검증 생태계 선례와 핵심 교훈

| 시스템 | 검증 방식 | 강점 | 한계 |
|---|---|---|---|
| Community Notes | 상반된 평가자 집단이 함께 유용하다고 본 노트를 고르는 가교(bridging) 랭킹 | 노트를 본 사용자는 재공유가 유의하게 줄었다 (Wojcik 외 2022). 코드·데이터 공개 | 제안된 노트 중 '유용함'에 이른 것은 8.3%이고, 그런 노트도 표시까지 평균 26시간이 걸렸다. 2024년 미국 대선 관련 정확한 노트의 74%가 표시되지 않았다는 보고가 있다 (Mohammadi 외 2026이 정리) |
| ClaimReview | schema.org 마크업. 판정은 숫자(`ratingValue`)와 문구(`alternateName`) | Google Fact Check Explorer 등 도구가 읽어 재배포·탐색이 쉽다 | 결론 요약 위주라 검증 과정을 구조화하지 못한다. Google 단일 팩트체크 결과에 오르려면 페이지에 ClaimReview가 하나만 있어야 했고, Google 검색은 2025년부터 표시를 단계적으로 중단했다 |
| Wikidata | Q/P 식별자 + 진술·한정자·참조, 서로 다른 값의 병존 허용 | 참조 속성 5,267개 이상, DOI 기반 학술 참조가 널리 쓰인다 (Schuster 외 2024) | 참조가 빠지거나 부적절하면 재사용이 어렵다. 고아 항목·중복 항목 관리 부담은 운영상 알려진 과제지만 이 논문의 분석 대상은 아니다 |
| FEVER / SciFact | 근거 문서 검색 + 문장 단위 판정 | 일반·과학 주장 자동 검증의 표준 벤치마크와 재현 코드 | 정적 말뭉치에 의존하고, 복합 수치·인과 추론에 약하다 |
| Mathlib · AFP | Lean 4 / Isabelle 기계 검증 | 리뷰와 CI(Mathlib), 심사와 최신 Isabelle 대비 지속 검사(AFP)로 **증명 단계의 오류**를 기계적으로 걸러 낸다 | 정의·명세가 틀리면 잡지 못하고, 형식화 비용이 커서 경험적·사회적 주장에는 직접 쓰기 어렵다 |

## 구조화 스키마 기반 MVP 아키텍처

1. **원자 주장 추출·한정:** 검증 가능한 핵심 명제를 뽑고 시점·범위·단위를 필수 한정자로 고정한다.
2. **스키마 등록·상호 연결:** 주장, 전제(다른 주장을 가리킬 수 있음), 출처, 반론을 한 레코드에 나누어 적고, 판정이 난 레코드는 ClaimReview JSON-LD로 내보낸다.
3. **계층별 자동 검증:** 수치는 고정 입력 해시와 허용 오차를 둔 Python 재계산으로, 엄밀한 하위 명제는 Lean 4 파일로 검사하고 CI 결과를 남긴다.
4. **반론 병기·공개 개정:** 반론과 대안 해석을 지우지 않고 연결하며, 변경 이력은 레코드 안의 `history`와 Git 커밋으로 남긴다.

| 계층 | 내용 | 시제품 구현 |
|---|---|---|
| 주장 스키마 | `claim_id`, 전제 목록, 한정자(시점·범위·단위), `source_uri`/`doi`, `status`, `counter_refs` | `claimdb/schema/claim.schema.json` |
| 수치 재현 러너 | 정확 유리수 계산, 입력 SHA-256 고정, 절대 허용 오차 판정 | `python -m claimdb verify` |
| 형식 검증 | 엄밀한 하위 명제만 선택 적용, `sorry`·`admit`·`axiom` 금지 | `claimdb/lean/FiscalClaims.lean`, CI의 `lean` 작업 |
| 외부 내보내기 | 판정이 난 레코드만 ClaimReview JSON-LD로 | `python -m claimdb export` |

## 편향 통제 거버넌스와 운영 지표

알고리즘 단독 판정은 양극화 이슈에서 교착되거나 한쪽 관점에 치우칠 수 있다. IFCN 원칙 강령의 다섯 약속(① 비당파성·공정성, ② 출처 기준·투명성, ③ 재원·조직 투명성, ④ 방법론 기준·투명성, ⑤ 공개적이고 정직한 정정)을 절차 체크리스트로 옮긴다.

- **비당파성·동일 기준 (①):** 모든 진영의 주장에 같은 스키마·허용 오차·재현 기준을 쓰고, 검증 대상 쟁점에 정책 입장을 내지 않는다.
- **출처·방법론 공개 (②④):** 1차 출처 링크, 고정 판본(커밋·스냅숏), 검증 코드를 공개해 제3자가 같은 결과를 재현하게 한다.
- **재원·조직 공개 (③):** IFCN은 전년도 수입의 5% 이상을 차지한 재원을 공개하도록 요구한다. 핵심 리뷰어의 이해관계가 겹치는 주장에서 최종 승인을 빼는 규칙은 이 리포트가 덧붙이는 제안이다.
- **공개 정정 (⑤):** 반례가 들어와도 원문을 덮어쓰지 않고 정정 이력과 재검증 상태를 공개한다.

### MVP 단계 성과지표(KPI) 목표치

파일럿 3개월 기준의 **제안 목표**이며 실측 통계가 아니다.

| 지표 | 목표 | 시범 운영 결과(2026-12-17, 재정 주장 13건) |
|---|---|---|
| 1차 출처·DOI 링크 완결률 | 100% | 출처 링크 13/13. 다만 1차 원문까지 확인한 것은 1건, 보도·요약·국가지표로 확인한 것은 6건 |
| CI 재현 통과율(Python / Lean 4) | 95% | Python 검사 13/13(주장 11건), Lean 정리 5개(CI에서 컴파일) |
| 48시간 내 오류 정정 반영률 | 90% | 아직 측정 전 |
| 교차 관점 리뷰 합의 도달률 | 60% | 아직 측정 전. 반론이 붙은 2건은 '쟁점 병기(mixed)'로 공개 |

합의 도달률 60%는 양극화 주제에서 합의가 늦는 Community Notes의 한계를 반영한 현실적 하한이고, 합의되지 않은 항목은 '쟁점 병기' 상태로 공개한다.

## 시범 운영: korea-fiscal-model 재정 주장

첫 데이터는 [`ohhyeongeun/korea-fiscal-model`](https://github.com/ohhyeongeun/korea-fiscal-model)의 `proposal.md`(커밋 `2931e59`)에서 뽑은 재정·연금·인구 주장 13건이다. 원 저장소는 고치지 않고 커밋 고정 링크로만 참조했다.

- **재현됨(supported) 7건:** 안정화 기초재정수지 식, 2027년안 국가채무 48.3%(본예산 51.6% − 3.3%p), 이로부터 되계산한 명목 GDP 약 3,146.6조원, 관리재정수지 −3.1조원 = GDP 대비 −0.1%, 총지출 820.9조원 +12.8%, 보험료율 9% → 13%(매년 0.5%p, 8년), 2025년 출생아 25만 4,300명(+6.7%). 출생아 수는 e-나라지표의 확정치 254,341명(+16,024명)을 백 명 단위로 반올림한 값이며, 2026년 2월 잠정치 25만 4,500명(+6.8%)과의 차이는 잠정→확정 수정이다.
- **계산만 재현(arithmetic_only) 4건:** 민감도 표 네 줄(−0.52, 0.00, +0.70, +0.87%p)은 산술과 반올림이 모두 맞지만, 금리·성장률 입력의 원자료는 확인하지 않았다.
- **쟁점 병기(mixed) 2건:** NABO의 2026년 국가채무 43.3%는 같은 해 정부 본예산의 51.6%와 비율 기준이 다르고, 두 비율이 함의하는 명목 GDP도 서로 맞지 않는다. 연금 소진 2071년(공단, 수익률 5.5%)에는 NABO의 2065년 추계를 반론으로 붙였다.

## 출처

- Schuster, H., Anjomshoaa, A. & Polleres, A. (2024). Assessing the Reliability and Scientific Rigor of References in Wikidata. CEUR-WS Vol-3780. https://ceur-ws.org/Vol-3780/paper7.pdf
- Google Search Central — Fact check (ClaimReview) structured data. https://developers.google.com/search/docs/data-types/factcheck
- Poynter (2025-07-21) — Google ClaimReview fact-check snippets removed. https://www.poynter.org/ifcn/2025/google-claimreview-fact-checks-snippets-removed/
- Wojcik, S. 외 (2022). Birdwatch: Crowd Wisdom and Bridging Algorithms can Inform Understanding and Reduce the Spread of Misinformation. arXiv:2210.15723
- X Community Notes — 채점 알고리즘과 문서. https://github.com/twitter/communitynotes
- Mohammadi, S. 외 (2026). From Birdwatch to Community Notes, from Twitter to X: four years of community-based content moderation. arXiv:2510.09585
- Thorne, J. 외 (2018). FEVER: a large-scale dataset for Fact Extraction and VERification. arXiv:1803.05355
- Wadden, D. 외 (2020). Fact or Fiction: Verifying Scientific Claims. *EMNLP* 2020. arXiv:2004.14974
- Zeng, X., Abumansour, A. S. & Zubiaga, A. (2021). Automated fact-checking: A survey. *Language and Linguistics Compass* 15(10)
- Guo, Z., Schlichtkrull, M. & Vlachos, A. (2022). A Survey on Automated Fact-Checking. *TACL* 10
- Hu, Q., Long, Q. & Wang, W. (2025). Decomposition Dilemmas: Does Claim Decomposition Boost or Burden Fact-Checking Performance? *NAACL* 2025. https://aclanthology.org/2025.naacl-long.320
- Akhter, M. E. 외 (2026). The Alignment Bottleneck in Decomposition-Based Claim Verification. *IJCAI* 2026. https://www.ijcai.org/proceedings/2026/608
- Baanen, A. 외 (2025). Growing Mathlib: maintenance of a large scale mathematical library. arXiv:2508.21593
- Archive of Formal Proofs — About. https://isa-afp.org/about/
- IFCN — The commitments of the Code of Principles. https://ifcncodeofprinciples.poynter.org/the-commitments
