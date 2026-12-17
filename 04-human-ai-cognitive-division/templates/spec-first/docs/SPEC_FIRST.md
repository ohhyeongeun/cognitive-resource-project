# 명세 우선(Spec-First) 작업 방식

이 저장소는 사람과 AI가 일을 나눌 때 **사람은 무엇을 보장할지 정하고, 기계가 그것을 확인**하는 방식으로 PR을 받습니다.
「인류 인지자원 확충 프로젝트 4: 인간-AI 인지 분업」의 검증 우선 원칙을 이 저장소에 맞게 줄인 것입니다.

## 흐름

1. **자연어 의도** — 사람이 먼저 적습니다. 어떤 재정·연금·인구 동학을 보장하고 싶은지.
2. **형식 명세** — 정리의 서술부(가정과 결론)와 `def` 정의. 사람이 읽고 승인합니다.
3. **구현·증명** — AI가 써도 됩니다. 증명이 틀리면 Lean이 받아 주지 않으므로, 사람의 검토는 명세에 집중합니다.
4. **커널 검증** — CI가 Lean으로 빌드합니다.

## CI가 하는 일 (`.github/workflows/spec-first.yml`)

| 단계 | 내용 | 실패 조건 |
|---|---|---|
| spec-gate | `scripts/spec_gate.py`가 기준 커밋과 비교해 명세 변경과 증명만의 변경을 나눠 요약 | 명세가 바뀌었는데 `spec-approved` 라벨이 없음, `sorry`/`admit`, 새 `axiom` |
| kernel-check | `lakefile.toml`/`lakefile.lean`이 있으면 `leanprover/lean-action`으로 빌드 | 빌드 실패 |

- 빌드 설정(`lakefile.toml`, `lean-toolchain`)은 별도 PR에서 들어옵니다. 그전까지 kernel-check는 경고를 남기고 건너뜁니다.
- `spec-approved` 라벨은 저장소 Labels에서 한 번 만들어 두면 됩니다. 라벨을 붙이거나 떼면 CI가 다시 돕니다.

로컬에서 게이트만 돌려 보기:

```bash
python3 scripts/spec_gate.py --base origin/main
python3 scripts/spec_gate.py --base origin/main --labels spec-approved
```

## 명세를 승인할 때 볼 것

- **가정이 결론을 미리 담고 있지 않은가.** 예: 기금 소진 정리에서 "낮은 시나리오 기금이 늘 0 이상"을 가정하면 결론이 약해집니다.
- **결론이 공허하지 않은가.** 가정이 모순이면 무엇이든 증명됩니다.
- **명세 밖 위험.** Lean은 증명과 명세의 일치만 보장합니다. 수치가 맞는지, 모형이 현실을 잘 나타내는지, 데이터 출처가 맞는지는 보장하지 않습니다.

## 지표 (선택)

- 명세 변경 PR 중 사람 승인 비율
- 증명만 바뀐 PR 비율 (사람이 증명을 일일이 읽지 않아도 되는 몫)
- 일부러 넣은 반례를 CI가 막은 비율
