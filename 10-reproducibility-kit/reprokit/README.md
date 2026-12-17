# reprokit (MVP)

연구 저장소를 한 명령으로 점검한다. 명세를 읽고, 깨끗한 환경에서 다시 돌리고, 나온 숫자를 참조 결과와 허용 오차 안에서 비교한 뒤 `scorecard.json`과 `diff-report.html`을 남긴다.

```
python3 -m reprokit audit ./paper-repo --spec repro.yaml --tolerance 1e-4 --out ./audit-report/
python3 -m reprokit init ./paper-repo      # repro.yaml 틀 만들기
```

`pip install .`으로 설치하면 `reprokit` 명령으로 쓸 수 있다. 외부 패키지 없이 동작하며, PyYAML이 있으면 YAML을 그것으로 읽고 Pillow·NumPy가 있으면 이미지 SSIM을 계산한다.

## 하는 일

| 단계 | 내용 |
|---|---|
| 명세 점검 | entrypoint·seed·outputs·tolerance 형식, 참조 파일 존재, 저장소 밖 경로 금지 |
| 잠금파일 | uv.lock, poetry.lock, Pipfile.lock, renv.lock, Manifest.toml, Cargo.lock, lake-manifest.json 등. requirements.txt는 모든 항목이 `==`일 때만 잠금으로 인정. lean-toolchain·Dockerfile·devcontainer.json 같은 도구 고정 파일도 기록 |
| 시드 | 난수를 쓰는 코드와 시드를 고정하는 코드를 찾아 명세의 seed와 맞춰 봄 |
| 데이터 | `data` 항목의 SHA-256 대조 |
| 하드코딩 경로 | `/home/…`, `/Users/…`, `C:\…`, `~/…` 같은 문자열 리터럴 |
| 도구 | 명세의 toolchain이 PATH에 있는지 |
| 격리 실행 | Docker 데몬과 이미지·Dockerfile이 있으면 `--network none` 컨테이너, 아니면 임시 폴더 복사본에서 빈 HOME·최소 PATH로 실행하고 `unshare -rn`으로 네트워크를 끊음 |
| 환경 고정 | `PYTHONHASHSEED`, `REPROKIT_SEED`(random·NumPy·PyTorch 자동 시드), 스레드 수 1, `TZ=UTC`, `SOURCE_DATE_EPOCH=0`, 시간·메모리 상한 |
| 결과 비교 | JSON·CSV·텍스트의 숫자는 `|a−b| ≤ ε` 또는 `|a−b| ≤ ε_rel·|b|`, 행 수·열 이름·문자열은 그대로, 이미지는 해시와 SSIM, 그 밖은 SHA-256. `runs ≥ 2`이면 실행 사이 산출물도 비교 |

## 판정

| 등급 | 수준 | 뜻 |
|---|---|---|
| Pass | `results_matched` | 실행 성공, 모든 산출물이 허용 오차 안에서 일치, 정적 실패 없음 |
| Partial | `results_matched` | 결과는 맞지만 정적 점검에 실패가 있음 (예: 하드코딩 경로) |
| Partial | `functional_pass` | 실행은 되지만 수치가 어긋나거나 비교할 참조 결과가 없음 |
| Fail | `fail` | 설치·실행 실패, 시간 초과, 산출물 없음, 도구 없음 |
| Fail | `not_evaluated` | 명세가 없어 정적 점검만 함 |

종료 코드는 Pass 0, Partial 1, Fail 2다(`--no-fail`이면 항상 0). CI에서 그대로 쓸 수 있다.

`acm_alignment`는 ACM Artifact Review and Badging v1.1의 "Artifacts Evaluated – Functional"·"Results Reproduced" 심사에 낼 만한 후보인지만 표시한다. 배지는 심사위원이 부여한다.

### 원인 코드

`E_MANIFEST_MISSING` `E_MANIFEST_INVALID` `E_REFERENCE_MISSING` `E_LOCKFILE_MISSING` `E_DATA_CHECKSUM` `E_HARDCODED_PATH` `E_TOOLCHAIN_MISSING` `E_SETUP_FAILED` `E_RUN_EXIT` `E_TIMEOUT` `E_OUTPUT_MISSING` `E_NUMERIC_DRIFT` 과 경고 `W_NO_REFERENCE` `W_LOCK_PARTIAL` `W_SEED_UNPINNED` `W_SEED_UNDECLARED` `W_SEED_NOT_READ` `W_CHECKSUM_UNDECLARED` `W_NONDETERMINISTIC` `W_NETWORK_OPEN`. 각 코드의 권고 문장은 `reprokit/report.py`의 `ADVICE`에 있다.

## repro.yaml

```yaml
version: "0.1"
entrypoint: python3 run.py
setup: []                 # 네트워크가 열린 상태에서 먼저 돌릴 설치 명령
seed: 42
timeout_sec: 600
memory_mb: 4096
network: false
tolerance: 1.0e-6         # 절대 허용 오차 (rel_tolerance를 따로 줄 수 있음)
runs: 2                   # 2 이상이면 실행 간 비교
toolchain: [python3]
container:                # 선택: image 또는 dockerfile
  image: python:3.12-slim
data:
  - path: data/input.csv
    sha256: 4e3c…
outputs:
  - path: results/metrics.json
    reference: reference/metrics.json
    tolerance: 1.0e-4     # 산출물별로 덮어쓰기
smoke:                    # --smoke일 때 위 값을 덮어씀
  entrypoint: python3 run.py --sample
  timeout_sec: 300
archive:
  doi: 10.5281/zenodo.XXXX
  swhid: swh:1:rev:…
```

예시는 [`examples/demo-paper/`](examples/demo-paper/)에 있다.

## 한계

- 로컬 모드의 격리는 임시 폴더·환경변수·네트워크 이름공간·메모리 상한까지다. 신뢰할 수 없는 코드를 돌리는 보안 샌드박스가 아니므로, 남의 코드는 컨테이너 모드나 일회용 VM에서 돌린다.
- Docker 모드는 `setup`도 네트워크 없이 실행한다. 의존성은 이미지에 넣어 둔다.
- 텍스트 비교는 숫자 토큰 단위라 표 서식이 바뀌면 숫자 개수가 달라져 불일치로 나온다.
- GPU 결정성 설정은 환경변수(`CUBLAS_WORKSPACE_CONFIG`, PyTorch 결정적 알고리즘)까지만 건드린다.
- 아카이빙(Zenodo·Software Heritage 업로드)은 하지 않고 식별자만 기록한다.

## 테스트

```
python3 -m pytest tests
```

22개 테스트: 명세 파서, 허용 오차, 데모 통과, 수치 이탈, 체크섬 불일치, 하드코딩 경로, 명세 없음, 비정상 종료, 시간 초과, 도구 없음, 비결정적 산출물, 호스트 환경변수 차단, 네트워크 차단, HTML 이스케이프, Lean 버전 고정 파일, 고정되지 않은 requirements.
