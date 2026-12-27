# 제3자 자료와 코드

| 무엇 | 출처 | 라이선스 | 이 저장소의 위치 |
|---|---|---|---|
| SGP4 위성 궤도 계산 | [satellite.js](https://github.com/shashwatak/satellite-js) 7.2.0 (WASM 부분 제외한 일부) | MIT | `vendor/satellite/` (원문 `LICENSE.md` 포함) |
| 나라 경계 1:110m | [Natural Earth](https://www.naturalearthdata.com/) | 퍼블릭 도메인 | `data/countries.json` (좌표 소수 1자리로 줄임) |

실행 중에 브라우저가 직접 받아 오는 자료(저장소에 없음):

- 지진: [USGS Earthquake Hazards Program](https://earthquake.usgs.gov/earthquakes/feed/) GeoJSON 피드 — 미국 정부 공공 저작물
- 위성 궤도요소: [CelesTrak](https://celestrak.org/) GP 자료(JSON). CelesTrak 안내에 따라 같은 묶음은 2시간에 한 번만 받는다.
- 지금 우주에 있는 사람: [corquaid/international-space-station-APIs](https://github.com/corquaid/international-space-station-APIs)
- (보조) ISS 위치: [wheretheiss.at](https://wheretheiss.at/) — CelesTrak에 닿지 못할 때만 쓴다

공개본에는 원본에 들어 있던 국가별 지표 스냅샷과 미리보기 PNG를 포함하지 않았습니다. `data/indicators.json`은 비어 있는 입력 양식입니다. `data/space.json`은 공개 우주비행 기록을 요약한 교육용 자료이며, 일부 탐사선 위치는 추정치입니다.
