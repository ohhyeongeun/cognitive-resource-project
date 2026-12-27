# TOEIC Orbit

정적 HTML/CSS/JavaScript 기반 TOEIC 학습 웹 앱입니다.

## 구성

- dist/index.html: 메인 애플리케이션 진입점
- dist/app.js: 학습 인터랙션 및 UI 로직
- dist/bank.js: 문제 은행 데이터
- dist/style.css: 스타일시트

## 로컬 실행

`ash
npx serve dist
`

또는 dist/index.html을 브라우저에서 직접 열어 실행할 수 있습니다.
## 공개 범위

이 앱은 독립적인 영어 학습 도구입니다. 공식 TOEIC® 문제나 성적 예측은 제공하지 않습니다.
동작 확인용 자체 문장과 문제 템플릿이 포함되어 있습니다. 학습 기록은 브라우저에 남고 저장소에 포함되지 않습니다.
소스와 내장 예제는 MIT 라이선스로 배포합니다. `node tests/questions.cjs`로 문제 생성기를 검사할 수 있습니다.
