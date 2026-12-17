# 프로젝트 8: 집단 의사결정·숙의 프로토콜 도구

댓글창이 왜 합의보다 분극화에 유리한지, 구조화 숙의 도구와 브리징 알고리즘이 무엇을 바꾸는지를 실증 연구로 정리하고, 그 설계를 작게 구현한 시제품을 함께 둔다.

| 파일 | 내용 |
|---|---|
| [`proposal.md`](proposal.md) | 검증을 거친 리포트 본문 |
| [`VERIFICATION.md`](VERIFICATION.md) | 원본 초안에서 고친 곳, 확인하지 못한 곳, 대조한 출처 |
| [`mvp/`](mvp/) | 주장 트리, 브리징 점수 엔진, 3단계 동의 상태 머신, 읽기 전용 브리프 내보내기 (Python 표준 라이브러리만 사용) |

## 시제품 바로 돌려 보기

Python 3.11~3.13에서 테스트했고, 설치할 것이 없다.

```
cd 08-deliberation-protocol/mvp
python -m delib demo --out out
python -m unittest discover -s tests -t .
```

`out/brief.md`와 `out/brief.html`에 합성 데모(가상 캠퍼스 순환버스 야간 노선)의 브리프가 생긴다.

## 이 저장소의 다른 숙의 도구와의 관계

[`05-cognitive-tools/deliberation`](../05-cognitive-tools/deliberation/)의 '열린 숙의 노트'는 진행자 한 명이 브라우저에서 찬반 근거와 가정을 기록하는 오프라인 보드로, 투표와 합의 판정을 하지 않는다. 이 폴더의 시제품은 그 빈자리인 여러 참여자의 투표 집계, 군집 간 합의 점수, 동의·이의 절차를 다룬다. 두 도구의 자료 형식은 아직 연결되어 있지 않다.

## 라이선스

저장소 루트의 Apache-2.0을 따른다.
