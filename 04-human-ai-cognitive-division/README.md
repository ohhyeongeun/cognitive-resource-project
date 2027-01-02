# 프로젝트 4: 인간-AI 인지 분업

AI에 무엇을 맡기고 무엇을 사람이 붙잡아야 인지 역량이 늘어나는지를 실증 연구로 정리하고, 바로 써 볼 수 있는 도구 두 가지를 함께 둔다.

| 파일 | 내용 |
|---|---|
| [`proposal.md`](proposal.md) | 검증을 거친 리포트 본문 |
| [`VERIFICATION.md`](VERIFICATION.md) | 원본 초안에서 고친 곳, 확인하지 못한 곳, 대조한 출처 |
| [`learner/`](learner/) | 소크라테스형 검증 우선 학습기 시제품 (정답 잠금, 시도 후 힌트, 기록은 기기 안에만) |
| [`templates/spec-first/`](templates/spec-first/) | Lean 4 명세 우선 PR 템플릿과 명세 게이트 CI |

## 학습기 바로 써 보기

`learner/index.html`을 브라우저로 열면 된다. 서버나 네트워크가 필요 없고, 페이지는 외부로 요청을 보내지 못하도록 막혀 있다.

```
node learner/test/learner.test.js
```

## 명세 우선 템플릿 적용하기

`templates/spec-first/`의 `.github/`, `scripts/`, `docs/`를 Lean 저장소 루트에 복사하고, 저장소에 `spec-approved` 라벨을 만든다. 첫 적용 사례는 `ohhyeongeun/korea-fiscal-model`의 PR #1이다.

## 라이선스

저장소 루트의 Apache-2.0을 따른다.
