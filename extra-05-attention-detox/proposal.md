# 인지자원 확충 추가 프로젝트 5: 주목경제·알고리즘 디톡스 도구

주의 분산과 알고리즘 피드의 실증적 인지 비용, 오픈소스 도구의 빈자리, 로컬 우선 마찰 설계 기반 MVP 청사진을 정리한다.
수치는 2026-12-17에 원문과 대조했고, 원본 초안에서 고친 곳은 [`VERIFICATION.md`](VERIFICATION.md)에 모았다. MVP는 [`extension/`](extension/)에 있다.

- **98,299명** — 숏폼 비디오 이용과 인지·정신건강 메타분석 표본 (71개 연구, Nguyen 외 2025)
- **r = −0.41** — 숏폼 이용량과 억제 통제의 상관계수 (같은 연구, 상관이며 인과가 아님)
- **36%** — one sec 사용자가 앱을 열려던 시도 중 대기 화면 뒤 다시 닫은 비율 (Grüning 외 2023, 대조군 없는 현장 자료)
- **37%** — 같은 사용자들의 6주차 앱 열기 시도가 1주차보다 줄어든 비율 (같은 연구, 6주를 모두 쓴 280명)

## 주의 파편화와 알고리즘 피드의 인지 비용

중단된 업무는 표면상 더 빨리 끝나기도 하지만, 그 대가로 스트레스·좌절감·시간 압박·노력이 유의하게 올라간다. 48명이 이메일 과제를 한 실험에서 작업 품질에는 차이가 없었다 (Mark 외, 2008). 끝내지 못한 과업에서 다른 과업으로 넘어가면 주의 잔여물(attention residue)이 남아 다음 과업의 수행이 떨어진다. 앞 과업을 끝내는 것만으로는 부족했고, 시간 압박 속에 마무리했을 때 넘어가기가 쉬웠다 (Leroy, 2009).

방해는 직접 조작을 요구하지 않는다. 대학생 166명 실험에서 휴대폰 알림은 확인하거나 응답하지 않아도 지속적 주의 과제(SART)의 오류를 늘렸고, 저자들은 그 크기가 실제 통화·문자 사용 연구에서 보인 손실과 비슷하다고 해석했다 (Stothart 외, 2015). 자기 스마트폰이 책상 위에 있기만 해도 다른 방에 둘 때보다 가용 작업기억이 줄었고, 첫 실험에서는 유동지능 점수도 낮았다 (Ward 외, 2017). 다만 이 "브레인 드레인" 효과는 2022년 재현 연구에서 재현되지 않았다 (Ruiz Pardo & Minda, 2022).

### 숏폼 비디오 이용량과 인지·정신건강 지표의 부적 상관 (|r|)

값이 클수록 이용이 많을 때 해당 영역의 저하 또는 증상 악화 경향이 강하다.

| 영역 | r |
|---|---|
| 억제 통제 (Inhibitory control) | −0.41 |
| 주의력 (Attention) | −0.38 |
| 전반적 인지 (Cognition) | −0.34 |
| 스트레스 (Stress) | −0.34 |
| 불안 (Anxiety) | −0.33 |
| 전반적 정신건강 (Mental health) | −0.21 |

출처: Nguyen 외 (2025), *Psychological Bulletin* 151(9), 71개 연구·98,299명 메타분석. 신체상·자존감과는 관련이 없었다.

### 해석 시 유의점: 상관과 인과

숏폼 메타분석에 포함된 연구는 대부분 한 시점의 횡단 상관 연구이고 이용량은 자기보고가 많다. 따라서 숏폼이 인지를 떨어뜨린다고 단정할 수 없고, 주의 문제가 있는 사람이 숏폼을 더 많이 볼 가능성(역인과)도 남는다. 그래도 청소년과 성인, 플랫폼 전반에서 같은 방향의 상관이 나왔다는 점은 주의 자원을 보호하는 저위험 개입을 시험해 볼 근거로는 충분하다.

흔히 인용되는 "중단 후 복귀까지 23분 15초"는 Mark 외(2008) 논문에 없는 값이다. 같은 해 Gloria Mark의 언론 인터뷰에서 퍼졌다. 원 논문은 작업 속도 보상과 스트레스 상승으로 해석하는 편이 정확하다.

## 기존 오픈소스 도구 비교와 남은 공백

현재 생태계는 추적, 도메인 차단, 피드 숨김이 각각 나뉘어 있다. 로컬 기록을 바탕으로 알고리즘 피드에만 선택적 마찰을 거는 통합 도구가 비어 있다.

| 도구 | 라이선스 · 플랫폼 | 핵심 강점 | 주요 공백 |
|---|---|---|---|
| ActivityWatch | MPL-2.0 · Windows·macOS·Linux·Android | 로컬 우선 자동 추적(웹 UI `localhost:5600`), 확장형 워처 생태계 | 관찰·시각화 전용. 피드 제어나 진입 마찰 기능 없음 |
| LeechBlock NG | MPL-2.0 · Firefox·Chromium | 최대 30개 차단 세트, 시간 한도·스케줄·지연 카운트다운·잠금 | 브라우저 한정. 피드 단위보다 URL 차단 위주, 전환·몰입 같은 감사 지표는 설명에 없음 |
| News Feed Eradicator | AGPL-3.0 · Chrome·Firefox | 소셜 피드를 인용문으로 바꿔 검색 등 목적형 이용은 유지 | 통계·시간 한도·점진적 마찰 없음(저장소 설명 기준). 사이트 개편 시 규칙 유지보수 부담 |
| ublock-hide-yt-shorts | MIT · uBlock Origin 필터 목록 | 추가 확장 없이 YouTube Shorts 흔적을 숨기는 경량 필터 | 설정 진입장벽이 있고 플랫폼별 수동 관리 필요. 시간 기록과 연동되지 않음 |
| DetoxDroid | GPL-3.0 · Android | 기본 방해금지, 앱 색 제거, 둠스크롤링 감지·쿨다운, 앱 열기 지연 | Android 전용. 진짜 시스템 흑백은 Shizuku·루트·ADB 권한 필요. 데스크톱과 단절 |

같은 저장소의 [`05-cognitive-tools/quiet-tab`](../05-cognitive-tools/quiet-tab/)(고요한 탭)도 YouTube·Reddit 홈 피드를 숨기고 직접 시작한 집중 시간을 기록한다. 이번 MVP는 숨기기 대신 진입 시점의 마찰, 점진적 대기, 전환·몰입 지표를 다룬다는 점이 다르다. 같은 사이트에서 둘을 함께 켜면 둘 다 동작하므로 하나만 쓰기를 권한다.

## 경량 오픈소스 MVP 청사진

one sec 연구의 통제 실험(500명, 5개 조건)에서 가장 강하게 소비를 줄인 요소는 **명시적인 닫기 선택지**였다. 10초 지연도 효과가 있었지만 닫기 선택지에 더해지는 효과는 없었고, 경고 메시지만 띄운 조건은 효과가 없었다 (Grüning 외, 2023). 그래서 MVP는 강제 차단 대신 큰 "닫고 돌아가기" 버튼을 중심에 두고, 지연은 그 선택을 할 짧은 틈으로만 쓴다.

1. **로컬 우선 기록기** — 피드 진입 시도·결과, 탭·창 전환 횟수, 유휴 여부를 브라우저 안 `storage.local`에만 저장한다. URL·제목·페이지 내용은 저장하지 않고, 네트워크 요청과 외부 전송이 없다. ActivityWatch 연동은 다음 단계로 둔다.
2. **목적형·수동형 표면 분리** — YouTube 홈·Shorts·인기, Instagram 홈·릴스 탭·탐색, X 홈·탐색만 피드로 본다. 검색·구독·영상 시청·DM·개별 게시물은 건드리지 않는다. YouTube 검색·시청 화면의 Shorts 선반과 영상 옆 추천은 선택적으로 숨긴다.
3. **3~10초 마찰 화면과 점진적 대기** — 피드에 들어가는 순간 페이지를 가리고 영상을 멈춘 뒤, 바로 누를 수 있는 큰 "닫고 돌아가기" 버튼과 대기 뒤에 열리는 "계속 보기"를 보여 준다. 최근 한 시간 안의 시도마다 대기가 3·5·7·9·10초로 늘어난다. 계속 보면 화면이 흑백이 된다(끌 수 있음).
4. **주간 집중 감사 리포트** — 화면 시간 총량 대신 마찰 방어율, 최장 몰입 블록, 시간당 탭·창 전환을 날짜별로 보여 주고, 외부 자원 없이 열리는 HTML 파일로 저장한다.

### 설계 제약: 왜 강제 차단을 기본값으로 두지 않는가

업무용 영상·커뮤니티를 통째로 막으면 사용자가 예외를 만들거나 확장을 아예 끄는 역효과가 잦다. 표면 분리와 선택적 마찰은 필요한 정보 접근과 알고리즘 체류 억제를 함께 노리고, 사용자가 통제감을 유지하게 한다. one sec 실험에서 닫기 선택지가 지연보다 강했다는 결과도 "막기"보다 "고를 기회 주기"를 지지한다. (이 문단은 설계 판단이며, 역효과 빈도는 측정된 수치가 아니다.)

## 성공 지표(KPI)와 설계 트레이드오프

MVP 검증용 핵심 KPI. 모두 이 브라우저에 남은 기록으로 자가 측정한다.

| KPI | 구분 | 정의 (MVP 구현) |
|---|---|---|
| 마찰 방어율 | 주요 지표 | 피드 진입 시도 중 "계속 보기"를 누르지 않은 비율. "닫고 돌아가기"와 대기 중 탭을 닫거나 다른 곳으로 간 경우를 모두 방어로 센다 |
| 최장 무중단 몰입 블록 | 인지 지표 | 브라우저가 포커스를 가진 채 활동이 이어지고 피드 진입 시도가 없던 가장 긴 구간(일별, 주간 중앙값). 방어에 성공한 시도도 구간을 끊는다 |
| 시간당 탭·창 전환 | 행동 지표 | 활동 시간 1시간당 탭 전환과 창 포커스 이동 횟수 |
| 의도적 대 수동적 체류 비율 | 행동 지표 | MVP에서는 측정하지 않는다. 페이지별 체류 시간을 재려면 URL 수준 기록이 필요해 개인정보 원칙과 부딪치므로 다음 단계에서 설계한다 |
| 규칙 유지율 (4주차) | 이탈 방지 | 설치 4주 뒤에도 확장을 지우거나 모든 사이트를 끄지 않은 비율. 원격 집계가 없으므로 참여자 자가 보고로만 잰다 |

**얻는 것**
- 외부 서버로 나가는 기록이 없는 완전한 로컬 데이터 주권
- 업무 검색·학습 기능을 남겨 확장 삭제 저항감 감소
- 시간 총량보다 전환·잔여물 중심의 감사 지표

**감수할 한계**
- 강제 잠금이 아니므로 의지가 약할 때 끄거나 우회할 수 있다
- 플랫폼 경로·화면 개편 시 표면 분류와 선반 숨김 규칙이 자주 깨질 수 있다
- 로컬 우선 원칙상 데스크톱·모바일 통합 집계가 어렵다
- 브라우저 밖(다른 앱, 휴대폰)의 전환과 몰입은 보지 못한다

## Sources

- Mark, G., Gudith, D., & Klocke, U. (2008). The Cost of Interrupted Work: More Speed and Stress. *CHI '08*, 107–110.
- Leroy, S. (2009). Why is it so hard to do my work? The challenge of attention residue when switching between work tasks. *Organizational Behavior and Human Decision Processes*, 109(2), 168–181.
- Stothart, C., Mitchum, A., & Yehnert, C. (2015). The attentional cost of receiving a cell phone notification. *Journal of Experimental Psychology: Human Perception and Performance*, 41(4), 893–897. doi:10.1037/xhp0000100
- Ward, A. F., Duke, K., Gneezy, A., & Bos, M. W. (2017). Brain Drain: The Mere Presence of One's Own Smartphone Reduces Available Cognitive Capacity. *Journal of the Association for Consumer Research*, 2(2), 140–154. doi:10.1086/691462
- Ruiz Pardo & Minda (2022). Reexamining the "brain drain" effect: A replication of Ward et al. (2017). *Acta Psychologica*, 230, 103717. doi:10.1016/j.actpsy.2022.103717
- Nguyen, L., Walters, J., Paul, S., Monreal Ijurco, S., Rainey, G. E., Parekh, N., Blair, G., & Darrah, M. (2025). Feeds, feelings, and focus — 숏폼 비디오 이용의 인지·정신건강 상관 체계적 문헌고찰·메타분석. *Psychological Bulletin*, 151(9), 1125–1146. doi:10.1037/bul0000498
- Grüning, D. J., Riedel, F., & Lorenz-Spreen, P. (2023). Directing smartphone use through the self-nudge app one sec. *PNAS*, 120(8), e2213114120. doi:10.1073/pnas.2213114120
- Mark, G. (2008-07-28). 인터뷰, "Worker, Interrupted: The Cost of Task Switching", *Fast Company*.
- ActivityWatch — github.com/ActivityWatch/activitywatch (MPL-2.0)
- LeechBlock NG — github.com/proginosko/LeechBlockNG (MPL-2.0)
- News Feed Eradicator — github.com/jordwest/news-feed-eradicator (AGPL-3.0)
- ublock-hide-yt-shorts — github.com/gijsdev/ublock-hide-yt-shorts (MIT)
- DetoxDroid — github.com/flxapps/DetoxDroid (GPL-3.0)
