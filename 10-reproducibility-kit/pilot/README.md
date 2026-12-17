# 시범 점검

| 폴더 | 대상 | 결과 |
|---|---|---|
| `report/` | `ohhyeongeun/korea-fiscal-model` @ `2931e598`, 명세 `korea-fiscal-model.repro.yaml` | Fail (E_LOCKFILE_MISSING, E_TOOLCHAIN_MISSING, W_NO_REFERENCE) |
| `report-static/` | 같은 커밋, 명세 없이 정적 점검만 | Fail (E_MANIFEST_MISSING, E_LOCKFILE_MISSING) |
| `demo-report/` | `reprokit/examples/demo-paper` | Pass (results_matched) |

명세는 대상 저장소에 넣지 않고 `--spec`으로 밖에서 넘겼다. 다시 돌리려면:

```
git clone https://github.com/ohhyeongeun/korea-fiscal-model
cd korea-fiscal-model && git checkout 2931e598bae52e379d77d6c60da5c7b2d72b1855 && cd ..
python3 -m reprokit audit korea-fiscal-model \
  --spec pilot/korea-fiscal-model.repro.yaml --out pilot/report
```

(`reprokit/` 폴더에서 실행하거나 `pip install ./reprokit` 후 `reprokit audit ...`)

## korea-fiscal-model에 제안할 것

1. `lean-toolchain`에 README가 밝힌 Lean 버전(v4.35.0-rc2)을 적고, `lakefile.lean`과 `lake-manifest.json`으로 Mathlib 커밋을 고정한다. 그러면 `lake exe cache get` 뒤 `lake env lean KoreaFiscalModel.lean`이 깨끗한 환경에서도 같은 결과를 낸다.
2. 첫 줄 `import Mathlib.Basic.Real.Basic`을 확인한다. Mathlib 공식 문서의 실수 모듈은 `Mathlib.Data.Real.Basic`이다. 실제 빌드로 확인하지 못한 수동 관찰이다.
3. README의 주요 수치(소진 연도, 채무비율 등)를 `reference/*.json`으로 남기면, 계산 스크립트가 생겼을 때 reprokit이 수치까지 비교할 수 있다.
