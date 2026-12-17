# 추가 프로젝트 5: 주목경제·알고리즘 디톡스 도구

알고리즘 피드와 주의 분산의 인지 비용을 실증 연구로 정리하고, 추천 피드에만 짧은 마찰을 거는 로컬 우선 브라우저 확장 시제품을 함께 둔다.

| 파일 | 내용 |
|---|---|
| [`proposal.md`](proposal.md) | 검증을 거친 리포트 본문 |
| [`VERIFICATION.md`](VERIFICATION.md) | 원본 초안에서 고친 곳, 조건을 덧붙인 곳, 대조한 출처 |
| [`extension/`](extension/) | "주의 마찰" WebExtension 시제품 (Manifest V3, Chrome·Firefox). 피드 진입 시 3~10초 대기 화면, 기록은 브라우저 안에만, 주간 HTML 리포트 |

## 확장 바로 써 보기

스토어에 올린 버전은 아니다. 개발자 모드로 직접 불러온다.

- **Chrome·Edge (121 이상)**: `chrome://extensions` → 개발자 모드 → "압축해제된 확장 프로그램을 로드" → `extension` 폴더 선택
- **Firefox (121 이상)**: `about:debugging#/runtime/this-firefox` → "임시 부가 기능 로드" → `extension/manifest.json` 선택. Firefox 버전에 따라 MV3 사이트 권한이 꺼진 채로 설치될 수 있으므로, 확장 관리 화면의 권한 탭에서 YouTube·Instagram·X 접근이 켜져 있는지 확인한다.

```
cd extension
node --test test/*.test.js
```

자세한 동작과 한계는 [`extension/README.md`](extension/README.md)에 있다.

## 같은 저장소의 고요한 탭과의 관계

[`05-cognitive-tools/quiet-tab`](../05-cognitive-tools/quiet-tab/)은 YouTube·Reddit 홈 피드를 숨기고 직접 시작한 집중 시간을 기록한다. 이 확장은 숨기는 대신 진입 순간의 마찰, 점진적 대기, 전환·몰입 지표를 다룬다. 같은 사이트에서 함께 켜면 둘 다 동작하므로 하나만 쓰기를 권한다. 두 코드는 서로 가져다 쓰지 않았다.

## 라이선스

저장소 루트의 Apache-2.0을 따른다. 비교한 다른 오픈소스 도구(MPL-2.0, AGPL-3.0, GPL-3.0, MIT)의 코드는 가져오지 않았다. YouTube·Instagram·X의 이름과 상표는 각 권리자의 것이다.
