# 필지: 경계를 긋다

광고·결제·추적 없이 실행하는 웹 퍼즐 게임의 소스입니다. [기존 웹 체험판](https://ohhyeongeun.github.io/apps/pilji/)과 별도로, 이 폴더는 재빌드가 가능한 공개 소스만 담습니다.

## 실행과 테스트

Node.js 22 이상에서 외부 패키지 설치 없이 실행합니다.

```sh
npm test
npm run build
```

생성된 `index.html`을 브라우저에서 여세요. 진행 기록은 브라우저 내에만 저장됩니다. 이 묶음에는 Android 프로젝트, Play Console 자료, 광고 식별자, 서명 키, 사용 기록이 없습니다.

## 구성

- `index.src.html`: 화면과 입력 처리
- `core.js`: 퍼즐 규칙
- `levels*.json`: 기본 스테이지 데이터
- `build.js` 및 `test.cjs`: 단일 HTML 생성 및 회귀 테스트
- `genlib.js`: 지형·필지 퍼즐 생성 기능

지적 노트는 제도를 소개하는 요약이며 법적 판단에 사용하지 마세요.

## 라이선스

이 공개본에 포함된 원본 코드와 퍼즐 데이터는 [Apache License 2.0](./LICENSE)로 제공됩니다. [NOTICE](./NOTICE)를 참고하세요.
