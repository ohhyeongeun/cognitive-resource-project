# 인류 인지자원 확충 프로젝트 4: 인간-AI 인지 분업

인지적 외주화 실증 연구와 Lean 4 형식 검증 사례를 토대로 건강한 분업 원칙, 영역별 재설계 모델, 오픈소스 실행안을 정리한다.
수치는 2026-12-17에 원문과 대조했고, 원본 초안에서 고친 곳은 `VERIFICATION.md`에 모았다.

- **−40%** — ChatGPT 사용 시 글쓰기 과제 작성 시간, 품질은 +18% (Noy & Zhang, *Science* 2023, n=453)
- **−17%** — 제약 없는 GPT-4 사용 후 AI 없는 수학 시험 성적, 대조군 대비 (Bastani et al., *PNAS* 2025)
- **83%** — LLM으로 에세이를 쓴 직후 자기 글 인용에 어려움을 겪은 비율, 정확히 인용한 사람은 없음 (Kosmyna et al., MIT 2025, 프리프린트)
- **1%** — 형식 검증 뒤 AI 에이전트가 사람의 재검토가 필요하다고 표시한 코드 비율 (Google DeepMind, AlphaProof Code, 2026)

## 인지 확충 기회와 인지 부채의 역설

생성형 AI는 불필요한 절차·형식 처리인 외재적 인지부하를 줄여 작업 속도를 높이지만, 개념 통합과 장기 기억에 필요한 본유적 부하까지 생략시키면 장기 역량을 해칠 수 있다.

### 인지자원 확충

- 반복 계산·요약·구문 정리를 위임해 사람이 문제 정의·설계에 집중한다.
- AI 에이전트가 Signal 프로토콜의 컴파일된 코드를 4주 만에 Lean으로 형식 검증했다. 증명 규모는 블로그 본문 기준 600만 줄 이상이다(같은 페이지 요약문은 300만 줄 이상으로 적어 두 수치가 다르다) (Google DeepMind 2026).
- 개념을 먼저 묻는 방식(Conceptual Inquiry)으로 AI를 쓴 참가자는 이해 퀴즈 65%로 고득점 집단에 들었고, 고득점 패턴 중 가장 빨랐다. 다만 패턴별 인원은 몇 명 수준이다 (Anthropic 2026).

### 인지 부채·위험

- AI에 대한 신뢰가 높을수록 비판적 사고를 덜 쓴다고 응답했다. 자기 확신이 높을수록 비판적 사고를 더 썼다 (지식노동자 319명 자기보고 설문, Lee et al., CHI 2025).
- 유창한 문장이 역량 착각을 낳아 얕은 검증과 자동화 편향이 굳을 수 있다. (원본 초안에 출처 없음 — 가설로 둔다.)
- 디버깅·오류 해석 같은 기초 멘탈 모델이 쓰지 않아 약해질 수 있다. Anthropic 실험에서 AI 디버깅을 반복한 집단의 이해 퀴즈는 24%였다.

## 사용 방식이 가르는 기억·이해 보존율

AI 개입 수준별 직후 인용·이해 평가 점수(%). 서로 다른 실험의 지표를 나란히 둔 것이라 직접 비교할 수 없다.

| 조건 | 점수 | 출처 |
|---|---|---|
| 직접 에세이 작성 직후 인용 성공 | 88.9% (미확인) | MIT 2025 |
| 비보조 코딩 후 이해·디버깅 퀴즈 | 67% | Anthropic 2026 |
| AI 보조 코딩 후 이해·디버깅 퀴즈 | 50% | Anthropic 2026 |
| 전면 위임·반복 AI 디버깅 집단 | 39%·24% | Anthropic 2026 |
| LLM 작성 직후 정확한 인용 | 0% | MIT 2025 |

- MIT: 세션 1의 LLM 집단 83%가 인용에 어려움을 겪었고 정확히 인용한 사람은 없었다. 원본 초안은 실패율 83.3%를 뒤집어 '인용 성공 16.7%'로 적었으나, 정확한 인용은 0명이었으므로 고쳤다. 집단당 18명, 동료 심사 전 프리프린트(arXiv 2506.08872 v2)다. 88.9%(직접 작성 집단)는 원문 표에서 직접 확인하지 못했다.
- Anthropic: 비동기 Python 라이브러리 Trio를 처음 배우는 개발자 52명의 무작위 실험. AI 집단은 퀴즈 50%, 직접 코딩 집단은 67%였고, Anthropic은 이를 "17% 낮다"고 표현했다(퍼센트포인트로는 17점). AI 집단이 약 2분 빨랐지만 통계적으로 유의하지 않았다.
- Wharton/PNAS: 터키 고교생 약 1,000명. 제약 없는 GPT Base는 연습 성적을 48% 올렸지만 AI를 뺀 시험에서 17% 낮았다. 힌트 위주로 설계한 GPT Tutor는 연습 성적을 127% 올렸고 시험은 대조군과 비슷했다.

## 건강한 인간-AI 인지 분업 4원칙

1. **선(先)사고 후(後)검토 (Brain-to-LLM)** — MIT 실험 세션 4에서 먼저 스스로 쓰다가 AI로 넘어간 집단은 기억 회상과 후두-두정·전전두 영역 활성이 더 높았고, 반대 순서 집단은 알파·베타 연결성이 낮았다. 세션 4 참가자는 18명이다. 핵심 골격과 가설은 사람이 먼저 세운다.
2. **정답 차단·스캐폴딩 우선** — 답 대신 힌트를 주도록 설계한 GPT Tutor는 AI를 뺀 시험에서 손실이 없었다 (Bastani et al. 2025). UTS·UQ 보고서도 AI 도구가 "답만 생성하지 않고" 인지적 참여와 기초 지식 형성을 돕도록 설계하라고 권한다 (Loble & Lodge 2026).
3. **검증 우선(Verification-First) 전환** — 코드·증명 생성은 기계에 맡기되, 명세 승인·테스트·Lean 커널 같은 기계적 검증 게이트를 통과해야 산출물로 인정한다.
4. **인식론적 위생(Epistemic Hygiene) 유지** — AI의 확신에 찬 어조를 신뢰 지표로 삼지 않고, 출처 교차 확인과 반례 탐색을 표준 절차로 둔다. 이 리포트의 수치 검증도 같은 절차를 따랐다.

## 영역별 인지 분업 워크플로우 재설계

| 영역 | AI 위임 (외재적 부하) | 사람 고유 (본유적 판단) | 검증 게이트 |
|---|---|---|---|
| 교육·학습 | 개념 비유, 연습 문제 변형, 메타인지 질문 생성 | 초안 구성, 오류 원인 추론, 교사·동료 토론 | AI 없는 구두 설명·시험 (제안. 근거: AI 사용 중 성과가 AI 없는 시험에서 사라지거나 뒤집힐 수 있음, OECD 2026) |
| 소프트웨어 | 보일러플레이트, 리팩토링 초안, 정적 분석 보조 | 아키텍처 트레이드오프, 상태·경계 조건 설계 | 코드 리뷰에서 작성자 설명 의무화, 보안 스캔 |
| 학술·연구 | 문헌 클러스터링, 코드 변환, 형식화 초안 작성 | 연구 질문 설정, 인과 해석, 반증 실험 설계 | 원문 1차 대조, 데이터 재현 실행 |
| 보안·형식 검증 | 코드의 Lean 정리 변환, 증명 탐색·감사 | 보안 목표 설정, 명세 검토, 표시된 예외 구간 심사 | Lean 커널 통과, 과거 버그 재도입 시 반증 |

AlphaProof Code에서는 연구진이 여러 모델과 함께 Signal의 보안 목표를 형식 명세로 옮기고 사람 전문가가 모든 명세를 검토했다. 증명 작성과 감사는 AI 에이전트가 맡았고, 고쳐졌던 실제 버그 두 개를 다시 넣었을 때 시스템이 그 버전이 안전하지 않다는 증명을 만들어 냈다.

참고: OECD TALIS 2024에서 중학교 교사의 37%가 업무에 AI를 썼고, 57%가 AI가 수업 계획 작성·개선에 도움이 된다고 했으며, 72%가 학생이 AI로 만든 결과물을 자기 것처럼 낼 수 있다고 우려했다 (OECD Digital Education Outlook 2026에 실린 수치).

## 오픈소스 실행 청사진

### 학습 도구 — 소크라테스형 검증 우선 학습기 (시제품: `learner/`)

핵심 구조: 정답은 화면 쪽에서 잠그고, 가설을 제출한 뒤에만 힌트를 한 단계씩 연다.

학습자가 자기 풀이나 오류 추정을 내기 전에는 힌트와 해설을 숨기고, 개념 질문과 힌트·정답 요청을 다른 기록에 쌓아 메타인지 참여도를 본다. 기록은 기기 안에만 남는다. 언어 모델에 붙일 때 쓸 지시문은 `learner/prompts/`에 있다.

### 개발 템플릿 — Lean 4 명세 우선(Spec-First) PR 템플릿 (`templates/spec-first/`)

핵심 구조: 자연어 의도 → 형식 명세(사람 승인) → AI 구현·증명 → 커널 검증.

AlphaProof Code의 분업 구조를 가볍게 줄여, 정리의 서술부·정의가 바뀌면 사람 승인 라벨이 있어야 CI가 통과하고, 증명만 바뀐 곳은 Lean 커널에 맡긴다. 사람 재검토 몫은 원문에서 1%였고, 소규모 저장소에서는 이보다 넓게(예: 5%까지) 잡는 것을 제안한다. 첫 적용: `ohhyeongeun/korea-fiscal-model` PR #1.

### 권장 오픈소스 KPI

| 지표 | 정의 |
|---|---|
| 비보조 이해 보존율 | AI 차단 퀴즈·코드 설명 점수 ≥ 비보조 대조군 |
| 재도입 결함 탐지율 | 의도적 버그·취약점 삽입 시 검증 파이프라인이 막은 비율 |
| 인간-선행 비율 | AI 질의 전 사람의 초안·가설 제출을 마친 작업 비중 |
| 재검토 집중도 | 형식 검증 자동화 이후 사람이 정밀 심사한 코드 비율 |

## 솔직한 한계와 주의점

- **생산성 측정의 선택 편향** — METR의 2025년 초 실험은 숙련 개발자가 AI를 쓸 때 작업이 19% 더 걸린다고 보고했다. 2026년 2월 후속 글에서 METR은 개발자의 30~50%가 AI 없이 하기 싫은 과제를 제출하지 않았다고 답해, 새 실험의 가속 추정은 하한일 가능성이 크고 현재 설계로는 가속 폭을 믿기 어렵다고 밝혔다.
- **형식 명세의 맹점** — Lean 4 커널은 증명이 명세를 만족하는지만 보장한다. 사람이 쓴 명세 자체의 누락이나 부채널 공격(side-channel)처럼 명세 범위 밖의 위협은 막지 못한다.
- **연구 규모** — MIT 실험은 동료 심사 전이고 세션 4는 18명, Anthropic 실험은 52명, 패턴별 분석은 집단당 2~7명이다. 방향을 가리키는 근거로 쓰고 크기를 일반화하지 않는다.

## Sources

- Noy & Zhang (2023), *Science* — Experimental evidence on the productivity effects of generative artificial intelligence (MIT News 2023-07-14 요약으로 확인)
- Lee et al. (2025), Microsoft Research / CHI '25 — The Impact of Generative AI on Critical Thinking
- Kosmyna et al. (2025), MIT Media Lab — Your Brain on ChatGPT: Accumulation of Cognitive Debt when Using an AI Assistant for Essay Writing Task (arXiv 2506.08872 v2)
- Bastani et al. (2025), *PNAS* 122, e2422633122 — Generative AI without guardrails can harm learning: Evidence from high school mathematics (Wharton Knowledge 요약으로 수치 확인)
- Shen & Tamkin (2026), Anthropic — How AI assistance impacts the formation of coding skills (2026-01-29, arXiv 2601.20245)
- METR (2026-02-24) — We are Changing our Developer Productivity Experiment Design
- Google DeepMind (2026-11-10) — Introducing AlphaProof Code: a breakthrough in verifying complex software at depth
- OECD (2026-01-19) — OECD Digital Education Outlook 2026 (TALIS 2024 수치는 EU Digital Skills and Jobs Platform 요약으로 확인)
- Loble & Lodge (2026-03-09), UTS / UQ — Artificial intelligence, cognitive offloading and implications for education
