# 검증 기록: 프로젝트 8 집단 의사결정·숙의 프로토콜 도구

원본 리포트 초안의 수치와 서술을 출처 원문과 대조한 기록이다. 2026-12-17에 확인했다. 원문 페이지를 직접 읽은 경우에만 '확인'으로 적었고, 일부는 웹 페이지에서 본문을 추출해 주는 도구로 읽었다(아래 표에 따로 적음).

## 요약

| 구분 | 건수 |
|---|---|
| 그대로 확인 | 12 |
| 고침 | 9 |
| 확인 못 함 (표시만 남김) | 6 |

## 고친 곳

| # | 원본 초안 | 고친 내용 | 근거 |
|---|---|---|---|
| 1 | 브리징 산식 `score(s) = min_g((agree_g+1)/(seen_g+2))`를 "공개 구현 명세"로 소개 | Polis 공개 구현은 군집별 평활 동의율의 **곱**이다. 최솟값은 이 리포트가 제안하는 변형으로 표시했다. MVP는 곱을 기본값, 최솟값을 선택지로 둔다. | `compdemocracy/polis` `math/src/polismath/math/conversation.clj`의 `:group-aware-consensus` (커밋 768006e, 2026-12-16): 군집마다 `(/ (+ A 1.0) (+ S 2.0))`를 구해 `(reduce *)`로 곱함. 같은 저장소 `delphi/polismath/conversation/conversation.py`의 `_compute_group_aware_consensus`도 곱. compdemocracy.org 'Group informed consensus' 문서도 "각 군집의 추정 확률을 곱한다"고 설명. |
| 2 | 헤더 "4,000+ UberX 숙의 참여 시민" | 4,000명 이상은 **의제를 크라우드소싱한 참여자**다. Polis 투표 참여는 925명, 2시간 생중계 협의 온라인 참여는 1,875명. | Crowdlaw for Congress vTaiwan 사례 연구 |
| 3 | Milli 외(2025): 참여 기반 랭킹이 "사용자가 반추 후 선호하는 글과도 어긋났다" | 사용자는 알고리즘이 고른 **정치** 트윗을 덜 선호했다(-0.18 SD). 타임라인 전체로는 참여 기반 쪽을 약간 더 선호했다(+0.06 SD). | Milli 외, *PNAS Nexus* 4(3) pgaf062 (2025), PMC 본문 |
| 4 | Community Notes: "팩트체커 플래그 대비 높은 수용성" | 삭제. Wojcik 외(2022)는 노트를 '노트 없음'·다른 선별 방식과 비교했고 팩트체커 라벨과는 비교하지 않았다. 대신 노트 노출 시 리트윗·좋아요 25~34% 감소를 적었다. | arXiv 2210.15723 본문 |
| 5 | Community Notes 한계 "주석 작성자 간 극단화" | 그런 결과를 낸 출처를 찾지 못했다. 근거가 있는 '평가 패턴의 당파성, 분극 콘텐츠의 과소 처리'로 바꿨다. | Bouchaud & Ramaciotti, arXiv 2506.15168; Chuai·Lenzini·Pröllochs, arXiv 2601.14002 (둘 다 프리프린트) |
| 6 | 출처 "Understanding the strengths and limitations of community notes (2025). PNAS." | 이 제목의 PNAS 논문은 찾지 못했다. 서술(2차 확산, 미디어, 부착 지연)에 맞는 논문은 Slaughter·Peytavin·Ugander·Saveski, "Community notes reduce engagement with and diffusion of false information online", *PNAS* 122(38) e2503413122 (2025)이다. 출처를 바꾸고 수치(부착 후 재게시 46.1% 감소, 약 47시간 이후 효과 거의 없음)를 넣었다. 저자들이 2차 확산 효과에 대해 동질성 등 다른 설명 가능성을 언급한 점도 적었다. | PMC12478135 |
| 7 | OECD "48%가 첫 회의 전 12주 이상의 준비 기간" | 확인한 문장은 그림 4.6 설명 "준비에는 상당한 시간이 들며 대개 최소 10주"뿐이라 그 문장으로 바꾸고, 48%·12주는 미확인으로 표시했다. | OECD (2020) 그림 4.6 설명 |
| 8 | OECD "전문가 브리핑 79%" | 확인한 문장은 그림 4.7 설명 "대면 회의에 전문가가 함께하는 것과 첫 회의 전 읽을 자료 제공이 가장 흔한 학습 요소"다. 표현을 '전문가 참석'으로 바꾸고 79%는 미확인으로 표시했다. | OECD (2020) 그림 4.7 설명 |
| 9 | Polis 이슈 #1289 제목 | 정확한 제목은 "Restricting clustering to 2-5 groups impacts group aware/informed consensus and comment routing". | GitHub 이슈 페이지 |

## 그대로 확인한 곳

| 항목 | 확인 내용 | 출처 |
|---|---|---|
| OECD 289건 | "289 case studies (282 from OECD countries)", 1986년~2019년 10월. 그래프는 n=282 | OECD (2020) 서문 (agora-parl.org 미러 PDF), Chwalisz 발표 자료 |
| OECD 최소 대면 숙의 | 우수 실천 원칙: 대면으로 최소 4일 | OECD (2020) 요약 |
| vTaiwan 26건 | "26 pieces of legislation relating to the digital economy" | Crowdlaw for Congress |
| vTaiwan 4단계 | 제안·의견·성찰·입법 | Crowdlaw for Congress, Participedia |
| 2024년 12월 AI 규제 워크숍 | Polis 투표 2024-12-17 마감, 12-20 타이베이 워크숍(온라인 104명, 현장 44명), 의견 군집 5개, 분열 진술로 의사결정 트리 작성, 토론 전후 5점 척도 재투표. 결과는 진술별로 엇갈림(한 진술은 투표의 53.1%가 바뀌고 분산이 줄었으나 다른 진술은 이견 지속) | Yang & Bachmann, arXiv 2502.05017 v2 |
| Milli 외 2025 | 사전등록된 트위터 알고리즘 감사, 참여 기반 랭킹이 역시간순보다 감정적·외집단 적대 콘텐츠 증폭 | PNAS Nexus, PMC11894805 |
| Brady 외 2021 | 분노 표현에 대한 긍정적 사회적 피드백이 이후 분노 표현을 늘림 | *Science Advances* 7(33) eabe5641 |
| Wojcik 외 2022 | 행렬분해 기반 브리징 랭킹 | arXiv 2210.15723 |
| Slaughter 외 2025 | 미디어 포함 게시물, 특히 조작 미디어에서 감소 폭이 큼. 늦게 붙은 노트는 효과가 작음 | PNAS 122(38) |
| Polis 분석 시간 | 대화마다 "수십 시간의 (사람) 분석" 필요 | Small 외, arXiv 2306.11932 (프리프린트) |
| Polis 군집 | PCA 후 k-means, k는 2~5에서 실루엣으로 선택(기본 군집 100개 위에서) | Polis `conversation.clj`(`:max-k 5`, 실루엣), Small 외 2023 |
| Loomio 동의 | 동의 투표 선택지는 Consent와 Objection, "시도해도 될 만큼 안전한가"를 묻고 이의가 남지 않으면 결과 공표 | Loomio 사용자 설명서, 동의 절차 가이드 |

Kialo의 계층형 찬반 트리는 위키백과(2차 출처)로 확인했고, Kialo Edu 연구 소개 페이지가 있는 것은 검색으로만 확인했다.

## 확인하지 못한 곳

| 항목 | 상태 |
|---|---|
| OECD 평균 3.7일 대면 숙의, 평균 6.6주 | 확인 못 함. 읽은 범위에서는 모델별 평균만 확인: 시민의회 평균 47주에 걸쳐 18.8일, 시민배심원·패널 평균 5주에 걸쳐 4.1일. 전체 평균은 4장(주요 추세)에 있을 것으로 보이나 읽지 못했다. |
| OECD 2단계 추첨 59% | 확인 못 함. "가장 흔한 무작위 선발 방식은 2단계 추첨"(그림 4.2 설명)만 확인. |
| OECD 전문가 79% | 확인 못 함 (위 고친 곳 8). |
| OECD 사전 자료 48% | 확인 못 함. |
| OECD 준비 12주 이상 48% | 확인 못 함 (위 고친 곳 7). |
| pocket-polis 문서 | 검색으로 찾지 못했다. 출처 목록에 '미확인'으로 남겼다. |

OECD 수치가 막힌 이유: 이 작업 환경에서는 oecd.org 접속이 차단되어, 미러 PDF(앞 12만 자까지만 읽힘), OECD 요약 페이지, 하이라이트 자료, Chwalisz 발표 자료 세 건, OIDP 자료를 차례로 봤지만 4장 그림의 수치는 나오지 않았다. 원문 PDF 4장 그림 4.2, 4.6, 4.7을 직접 열어 보면 바로 확인할 수 있다.

## 함께 적어 둘 점

- '선형 시간순 댓글이 작업기억 부하를 키운다', '트리 구조가 중복 소모를 줄인다'는 리포트의 설계 가설이며 이 리포트가 인용한 실증 출처는 없다. 본문에 그렇게 표시했다.
- Polis 곱 방식은 군집 수가 늘수록 점수가 작아진다. 다른 대화끼리, 또는 k가 다른 분석끼리 점수를 직접 비교하면 안 된다. MVP 브리프는 점수 옆에 군집별 동의율과 군집 수를 함께 보여 준다.
