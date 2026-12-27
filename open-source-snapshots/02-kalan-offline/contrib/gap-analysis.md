# 빈 언어 분석: 밤바라어와 월로프어

조사일: 2026년 12월 17일

## 왜 이 두 언어인가

리포트가 인용한 GEM 정책보고서 24(2016)에 따르면 현지 언어로 가르칠 자신이 있다고 답한
훈련 교사는 말리 2%, 세네갈 8%였습니다. 두 나라는 모두 모국어 기반 이중언어 교육으로
옮겨 가는 중인데(말리의 RobotsMali 사업, 세네갈의 이중언어 읽기 사업), 오프라인 기초
읽기 자료가 Kiwix·Kolibri 같은 대규모 오프라인 배포 경로에는 거의 올라가 있지 않습니다.

## 근거

### 밤바라어 (ISO 639-1 `bm`, 639-3 `bam`, 말리)

- **자료 자체가 드물었음:** RobotsMali와 로체스터공대 연구진의 GAIfE 논문(NAACL 2025
  Findings)은 사업 전 Bloom Library 19,000권 가운데 밤바라어 책이 10권뿐이었고, 그중 6권은
  성경 이야기 번역, 4권은 보건 정보였다고 보고합니다.
- **새 자료는 생겼음:** 같은 논문에 따르면 RobotsMali가 그림책 174권(인쇄용 94권, 전자용
  80권, 16권은 다른 말리 국어)을 만들어 Bloom Library에 무료로 공개했습니다. 6개 읽기
  프로그램 파일럿(참가자 300명)에서 밤바라어를 읽지 못하는 아동 수가 67% 줄었다고
  보고합니다.
- **오프라인 배포 경로에는 없음:** Kiwix의 ZIM 요청 저장소(openzim/zim-requests)에서
  "bambara"로 찾으면 영어 학습 방송(VOA Let's Learn English) 밤바라어판 1건만 나오고, 밤바라어
  기초 읽기 자료 요청은 없습니다. "bloom"으로는 0건입니다.
- **African Storybook 미러에도 없음:** African Storybook 원문을 언어별로 모은
  global-asp/asp-source 저장소(2026년 1월 갱신)에 밤바라어 폴더가 없습니다. 스와힐리어는
  126편입니다.
- **교사 준비도:** 말리 교사의 2%만 현지 언어 수업에 자신 있다고 답했습니다.

### 월로프어 (ISO 639-1 `wo`, 639-3 `wol`, 세네갈)

- **African Storybook 미러에 없음:** global-asp/asp-source에 월로프어 폴더가 없습니다.
- **ZIM 요청 없음:** openzim/zim-requests에서 "wolof", "senegal"로 찾은 결과 0건입니다.
- **교사 준비도:** 세네갈 교사의 8%만 현지 언어 수업에 자신 있다고 답했습니다.
- **공개 자료 확인 필요:** 세네갈 이중언어 읽기 사업 자료의 라이선스는 이번 조사에서
  확인하지 못했습니다. 그래서 월로프어는 "기여 계획" 단계로 두고, 실제 묶음은 밤바라어부터
  만듭니다.

## 확인하지 못한 것

- Kolibri 콘텐츠 라이브러리(Kolibri Studio 공개 채널 목록)와 Kiwix 카탈로그
  (library.kiwix.org)를 이 작업 환경에서 직접 조회하지 못했습니다. 둘 다 접속이 막혀
  있었습니다. 그래서 "비어 있다"는 판단은 위의 간접 근거에 기대고 있으며, 기여 전에
  두 카탈로그를 언어 필터로 직접 확인해야 합니다.
- RobotsMali 책의 책별 라이선스: Bloom Library 페이지가 이 환경에서 열리지 않아 확인하지
  못했습니다. ZIM 요청에는 라이선스 표기가 필수이므로 요청 전에 반드시 확인합니다.

## 출처

- Tapo 외 (2025), GAIfE: Using GenAI to Improve Literacy in Low-resourced Settings, Findings of NAACL 2025 —
  https://preview.aclanthology.org/moar-dois/2025.findings-naacl.442.pdf
- openzim/zim-requests — https://github.com/openzim/zim-requests
- global-asp/asp-source — https://github.com/global-asp/asp-source
- UNESCO GEM 정책보고서 24 — https://reliefweb.int/report/world/if-you-don-t-understand-how-can-you-learn
- Learning Equality 커뮤니티: Sharing your own channels —
  https://community.learningequality.org/t/read-me-first-sharing-your-own-channels/2038
