# 추가 프로젝트 10: 연구 재현성 자동 점검 키트

학술 코드가 왜 다른 사람의 컴퓨터에서 다시 돌지 않는지 실증 연구로 정리하고, 한 명령으로 격리 재실행·결과 대조·리포트까지 끝내는 점검기 시제품을 함께 둔다.

| 파일 | 내용 |
|---|---|
| [`proposal.md`](proposal.md) | 검증을 거친 리포트 본문 |
| [`VERIFICATION.md`](VERIFICATION.md) | 원본 초안에서 고친 곳, 확인하지 못한 곳, 대조한 출처 |
| [`reprokit/`](reprokit/) | 재현성 점검기 시제품 (Python 표준 라이브러리만으로 동작) |
| [`pilot/`](pilot/) | 시범 점검 명세와 스코어카드 (`korea-fiscal-model`, 데모 논문) |

## 바로 써 보기

```
cd reprokit
python3 -m reprokit audit examples/demo-paper --out /tmp/audit
python3 -m pytest tests        # 또는 python3 -m unittest discover tests
```

## 시범 점검 요약

- 데모 논문: **Pass** (수치 12/12 일치, 네트워크 차단, 두 번 실행한 산출물 동일)
- `ohhyeongeun/korea-fiscal-model` @ `2931e59`: **Fail** — Lean·Mathlib 버전 고정 파일(`lean-toolchain`, `lakefile`, `lake-manifest.json`)이 없고, 점검 환경에 Lean이 없어 증명 검사를 실행하지 못했다. 대상 저장소는 고치지 않았다.

## 라이선스

저장소 루트의 Apache-2.0을 따른다.
