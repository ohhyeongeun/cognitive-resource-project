# 인류 인지자원 확충 추가 프로젝트 10: 연구 재현성 자동 점검 키트

학술 코드의 재현 실패 실태와 기존 오픈소스 도구의 빈틈을 짚고, 단일 명령으로 실행·검증·리포팅하는 경량 오픈소스 시제품(reprokit)의 설계와 핵심 지표를 정리한다.
수치는 2026-12-17에 원문과 대조했고, 원본 초안에서 고친 곳은 `VERIFICATION.md`에 모았다.

- **70% 이상** — 다른 연구자의 실험 재현에 실패해 본 연구자 비율 (Baker, *Nature* 2016, 응답자 1,576명)
- **74%** — Harvard Dataverse의 R 코드 파일 중 깨끗한 환경의 첫 실행에서 오류로 멈춘 비율 (Trisovic et al., *Scientific Data* 2022, 9,078개 파일)
- **4.03%** — 실행을 시도한 Jupyter 노트북 중 원본과 같은 결과를 낸 비율 (Pimentel et al., MSR 2019)
- **약 280억 달러/년** — 미국 전임상 연구 중 재현되지 않는 연구에 쓰이는 비용 추정치 (Freedman et al., *PLOS Biology* 2015)

## 아카이브 공개만으로 재현은 보장되지 않는다

### 대규모 실증 연구의 재현성 지표

| 지표 | 값 | 출처 |
|---|---|---|
| 다른 연구자의 실험 재현에 실패해 본 경험 | 70% 이상 | Baker 2016, 응답자 1,576명 (자발적 온라인 설문) |
| 소속 기관에 재현성 향상 절차가 "있다"고 답한 비율 | 16% ("없다" 42%, "모른다" 41%) | Cobey et al. 2024, 응답자 1,630명 (해당 문항 1,546명) |
| Dataverse R 파일, 첫 실행에서 오류로 중단 | 74% | Trisovic et al. 2022, 2,109개 복제 패키지 9,078개 R 파일 |
| Dataverse R 파일, 자동 코드 정제 후 실행 성공 | 40% (정제 전후 중 나은 쪽을 합치면 56%) | 같은 논문 본문 표. 초록의 "정제 후 56% 중단"과 본문이 다르다 (`VERIFICATION.md`) |
| Jupyter 노트북, 오류 없이 실행 완료 | 24.11% | Pimentel et al. 2019, 실행 시도 863,878건 |
| Jupyter 노트북, 원본과 같은 결과 | 4.03% | 같은 논문 |

비율의 분모가 서로 다르므로(설문 응답자, R 파일, 노트북 실행) 한 그래프에서 크기를 직접 비교하지 않는다.

### 실패의 네 가지 원인

1. **의존성 누락과 버전 미고정** — 라이브러리 버전을 고정하지 않은 스크립트와 노트북이 환경이 바뀐 뒤 import 단계에서 멈춘다. AI 논문 400편(IJCAI·AAAI)을 조사한 연구에서는 방법·데이터·실험 요인별로 재현에 필요한 변수의 20~30%만 문서화되어 있었고, 모든 변수를 문서화한 논문은 없었다 (Gundersen & Kjensmo, AAAI 2018).
2. **깨진 스크립트와 하드코딩 경로** — 로컬 절대 경로, 만료된 링크, 코드 오류가 외부 재실행을 막는다. Trisovic et al.은 자동 정제(경로·라이브러리 호출 수정)만으로 성공률이 오른다는 것을 보였다. Jupyter에서는 셀의 비순차 실행과 숨은 상태가 문제로 지적되었다 (Pimentel et al. 2019).
3. **문서화되지 않은 전처리와 난수 시드** — 결측치 처리, 데이터 분할, 시드, LLM의 temperature·top-p 같은 설정이 기록되지 않으면 재실행마다 지표가 흔들린다 (AIMultiple 2026, 업계 분석 글).
4. **수치 편차와 하드웨어 비결정성** — 부동소수점 연산은 결합법칙이 정확히 성립하지 않고, LLM 서빙의 동적 배칭은 같은 시드에서도 로짓을 조금씩 바꿀 수 있다 (AIMultiple 2026. 원 연구를 따로 확인하기를 권한다).

## 기존 도구와 표준은 역할별로 나뉘어 있다

| 도구·표준 | 핵심 역할 | 보장 범위 | 주요 한계 |
|---|---|---|---|
| Binder (mybinder.org) | Git 저장소를 클라우드 노트북으로 실행 | 의존성 파일로 이미지 자동 빌드 | 메모리 1~2GB, 10분 무활동 시 종료, 세션 최대 약 6시간. 결과 검증 기능 없음 |
| ReproZip | 시스템 호출 추적으로 실행 환경 패키징 | 바이너리·파일·의존성을 .rpz 묶음으로. directory·chroot·Docker·Vagrant로 풀기 | 패키징은 Linux에서만. 대용량·GPU 이식성 제약은 이 리포트의 추론 |
| Docker · Dev Containers | 컨테이너 기반 환경 표준화 | devcontainer.json으로 같은 런타임 재현 | 설계 비용, 스크립트 논리·결과 검증은 별도 |
| Snakemake | DAG 워크플로우 실행 | Conda·컨테이너 배포, 클러스터 확장 | 기존 스크립트를 규칙으로 다시 써야 함 |
| Zenodo · Software Heritage | DOI 발급과 소스코드 영구 보관 | 2024년 10월부터 Zenodo에 공개 예치한 소프트웨어를 Software Heritage로 자동 보관하고 SWHID를 표시 | 정적 보관만 하며 실행 성공 여부는 확인하지 않음 |
| Papers with Code | 논문–코드 연결 색인 | — | 2025년 7월 Meta가 서비스를 종료했고, 이용자는 Hugging Face Papers로 안내된다 |

### 평가 기준 정렬: ACM Artifact Review and Badging v1.1

ACM은 반복 가능성(같은 팀, 같은 설정), 재현성(다른 팀, 저자 산출물 사용), 복제 가능성(다른 팀, 독자적으로 만든 산출물)을 구분한다. v1.1(2020년 8월 개정)에서 "Results Reproduced"와 "Results Replicated"의 정의가 NISO 용어에 맞게 서로 바뀌었다. 배지(Artifacts Available, Artifacts Evaluated – Functional·Reusable, Results Reproduced, Results Replicated)는 심사위원이 부여한다.

reprokit은 배지를 주지 않는다. "Artifacts Evaluated – Functional"과 "Results Reproduced" 심사 전에 기계가 확인할 수 있는 부분(실행되는가, 수치가 허용 오차 안에서 맞는가)을 미리 점검해 심사 증거로 내놓는다.

## 단일 명령 감사 러너 reprokit

기존 도구가 환경 패키징과 영구 보관에 집중한다면, reprokit은 그 위에서 "실제로 돌려서 같은 숫자가 나오는가"를 한 명령으로 확인하는 감사 레이어다. 시제품은 [`reprokit/`](reprokit/)에 있다.

```
reprokit audit ./paper-repo --spec repro.yaml --tolerance 1e-4 --out ./audit-report/
```

1. **명세 정적 점검** — repro.yaml(엔트리포인트, 시드, 기대 산출물, 허용 오차 ε), 의존성 잠금파일과 도구 버전 고정 파일, 데이터 SHA-256, 로컬 절대 경로 하드코딩, 필요한 도구가 있는지 검사한다.
2. **격리 실행** — 명세에 컨테이너 이미지나 Dockerfile이 있고 Docker 데몬이 있으면 `--network none` 컨테이너에서 실행한다. 아니면 저장소를 임시 폴더로 복사하고 빈 HOME·최소 PATH로 실행하며, 가능하면 `unshare -rn`으로 네트워크를 끊는다.
3. **시드·환경 고정** — `PYTHONHASHSEED`, `REPROKIT_SEED`(random·NumPy·PyTorch 자동 시드), 스레드 수 1, `TZ=UTC`, `SOURCE_DATE_EPOCH`, 시간·메모리 상한을 고정한다. `runs: 2` 이상이면 실행 사이의 산출물도 비교한다.
4. **산출물 비교** — JSON·CSV·텍스트의 숫자를 `|a−b| ≤ ε` 또는 `|a−b| ≤ ε_rel·|b|`로, 행 수·열 이름은 그대로, 이미지는 해시와 SSIM으로, 그 밖의 파일은 SHA-256으로 비교한다.
5. **스코어카드와 리포트** — 등급(Pass·Partial·Fail), 수준(`not_evaluated`·`fail`·`functional_pass`·`results_matched`), 실패 원인 코드와 권고를 담은 `scorecard.json`과 외부 요청이 없는 정적 `diff-report.html`을 만든다.

## 시범 점검 결과

| 대상 | 등급 | 수준 | 원인 |
|---|---|---|---|
| `reprokit/examples/demo-paper` (회귀·부트스트랩 데모) | Pass | results_matched | 없음. 수치 12/12 일치, 네트워크 차단, 두 번 실행한 산출물 동일 |
| `ohhyeongeun/korea-fiscal-model` @ `2931e59` | Fail | fail | E_LOCKFILE_MISSING, E_TOOLCHAIN_MISSING, W_NO_REFERENCE |

korea-fiscal-model은 README의 검증 명령(`lake env lean KoreaFiscalModel.lean`)을 그대로 명세에 넣고 저장소 밖에서 `--spec`으로 넘겨 점검했다. 대상 저장소는 고치지 않았다.

- `lean-toolchain`·`lakefile`·`lake-manifest.json`이 없어 Lean과 Mathlib 버전이 파일로 고정되어 있지 않다. README에 Lean v4.35.0-rc2라고 적혀 있지만, 깨끗한 환경은 이 정보를 읽을 수 없다.
- 점검 환경에 Lean이 없어 증명 검사는 실행되지 않았다. 도구를 담은 컨테이너나 버전 고정 파일이 있으면 같은 명령으로 다시 점검할 수 있다.
- 데이터 체크섬(본문 파일 SHA-256) 일치, 로컬 절대 경로 없음, 난수 사용 없음.
- 수동 관찰: 첫 줄이 `import Mathlib.Basic.Real.Basic`인데, Mathlib 공식 문서의 실수 모듈은 `Mathlib.Data.Real.Basic`이다. 실제 빌드로 확인해야 하지만 이대로는 import에서 멈출 수 있다.

스코어카드 원본은 [`pilot/report/scorecard.json`](pilot/report/scorecard.json)에 있다.

## 현실적 한계와 완화 설계

| 구조적 한계 | 완화 설계 |
|---|---|
| 대형 AI 학습·HPC 시뮬레이션은 일반 CI에서 전체 재실행이 불가능하다 | `smoke` 블록으로 소형 데이터·짧은 시간 상한(5~10분)의 경로를 따로 두고 기본값으로 쓴다 |
| 임상·상업 데이터는 외부 배포가 막혀 원시 데이터 검증을 할 수 없다 | 스키마가 같은 합성 데이터로 실행하고, 원본은 SHA-256 매니페스트로만 대조한다 |
| 구형 CUDA 드라이버와 커널 차이는 컨테이너만으로 없어지지 않는다 | 하드웨어 의존 결과는 허용 오차를 산출물별로 따로 두고, 실행 간 비교로 비결정성을 표시한다 |
| 자동 판정은 배지가 아니다 | 스코어카드를 ACM 심사 증거로만 쓰고, 최종 판단은 사람 심사에 맡긴다 |

CI 연동 아카이빙(점검 통과 뒤 Zenodo 릴리스와 Software Heritage 자동 보관)은 제안이며 시제품에는 아직 없다. 스코어카드는 명세의 `archive`나 `.zenodo.json`·`CITATION.cff`에서 DOI·SWHID를 읽어 적기만 한다.

## 파일럿 검증용 핵심 성과 지표(KPI)

아래 목표치는 이 리포트의 제안이다.

| KPI | 측정 | 목표 |
|---|---|---|
| 깨끗한 환경 첫 실행 통과율 | 키트를 적용한 저장소와 기준선 비교. 기준선은 Trisovic et al.의 정제 전 성공률 25%(본문 표, 시간 초과 제외) | 80% 이상 |
| 허용 오차 내 수치 일치율 | 논문 핵심 표·지표 항목 중 자동 비교 통과 비율 | 90% 이상 |
| 스모크 점검 1회 중앙 소요 시간 | 컨테이너 캐시 기준 | 10분 이하 |
| 영구 식별자(DOI·SWHID) 연계율 | 점검 통과 저장소 중 아카이브 식별자가 기록된 비율 | 100% |

## 출처

- Baker, M. (2016). 1,500 scientists lift the lid on reproducibility. *Nature*, 533(7604), 452–454.
- Cobey, K. D. et al. (2024). Biomedical researchers' perspectives on the reproducibility of research. *PLOS Biology*, 22(11), e3002870.
- Trisovic, A., Lau, M. K., Pasquier, T., & Crosas, M. (2022). A large-scale study on research code quality and execution. *Scientific Data*, 9, 60. (arXiv:2103.12793)
- Pimentel, J. F., Murta, L., Braganholo, V., & Freire, J. (2019). A Large-scale Study about Quality and Reproducibility of Jupyter Notebooks. *MSR 2019*.
- Gundersen, O. E., & Kjensmo, S. (2018). State of the Art: Reproducibility in Artificial Intelligence. *AAAI-18*, 32(1).
- Freedman, L. P., Cockburn, I. M., & Simcoe, T. S. (2015). The Economics of Reproducibility in Preclinical Research. *PLOS Biology*, 13(6), e1002165.
- Dilmegani, C. (2026). Reproducible AI: Why it Matters & How to Improve it. AIMultiple (2026-06-23 갱신).
- ACM. Artifact Review and Badging – Current (v1.1, 2020-08-24 개정) 및 "New Changes to Badging Terminology".
- mybinder.org User Guide, Usage guidelines.
- ReproZip (NYU VIDA), GitHub 저장소 문서.
- Development Container Specification (containers.dev).
- Snakemake Documentation.
- Zenodo Blog (2024-10-21). Zenodo launches integration with Software Heritage.
- Papers with Code 종료 기록 (2025년 7월, Meta).
