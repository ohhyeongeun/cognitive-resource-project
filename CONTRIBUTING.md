# 개발자 빠른 시작 / Developer quick start

이 저장소는 독립 프로젝트 모음입니다. 전체 앱을 설치할 필요 없이 저장소를 내려받아 수정하는 폴더의 검사만 돌릴 수 있습니다.

These tools are independent. Clone the repository and test the project you change; no root package install is needed.

```sh
git clone https://github.com/ohhyeongeun/cognitive-resource-project.git
cd cognitive-resource-project
python scripts/check.py --list
python scripts/check.py market12
python scripts/check.py
```

Python 3.10+가 필요합니다. 전체 검사에는 Node.js 22+도 권장합니다. Windows에서 `python` 대신 `py -3`를, macOS/Linux에서는 `python3`를 사용할 수 있습니다. 이름을 여러 개 넘길 수 있고, 하나라도 실패하거나 실행할 수 없으면 종료 상태는 1입니다.

Use Python 3.10+ and Node.js 22+ for the full run. On Windows use `py -3` if necessary; on macOS/Linux use `python3`. The runner reports every suite, including ones it could not run, and exits nonzero if any suite fails or cannot start.

| 바꿀 부분 / Project | 빠른 검사 이름 / Suite |
|---|---|
| [인지자원 도구 / Cognitive tools](05-cognitive-tools/README.md) | `quiet-tab`, `claim-notes`, `research-bridge`, `deliberation-notes` |
| [검증 가능한 주장 DB / Verifiable claim DB](06-verifiable-claim-db/README.md) | `claim-db` |
| [숙의 프로토콜 CLI / Deliberation CLI](08-deliberation-protocol/mvp/README.md) | `deliberation-protocol` |
| [확률의 감각 / Calibration](09-calibration/README.md) | `calibration` |
| [연구 재현성 키트 / Reproducibility kit](10-reproducibility-kit/README.md) | `reprokit` |
| [Market 12](14-market12/README.md) | `market12` |
| [주목경제 디톡스 / Attention detox](extra-05-attention-detox/extension/README.md) | `attention-detox` |

## 별도 확인 / Additional checks

- [재난 카드 / Emergency kit](12-offline-emergency-kit/README.md): Playwright 오프라인 검사 및 체크섬 확인 / run the Playwright offline test and check asset checksums.
- [주장 DB / Claim DB](06-verifiable-claim-db/README.md): 이 명령은 Python만 검사합니다. Lean은 프로젝트 안내 참조 / this runner tests Python only; use the project instructions to run Lean.
- 빠른 검사는 실제 브라우저, 선택 의존성 `jsdom`, Android 빌드, 논문 주장 자체의 타당성을 확인하지 않습니다. 각 프로젝트 README에서 필요한 추가 검증을 실행하세요. / Browser, optional `jsdom`, Android builds, and validation of the research claims themselves are not covered. Follow the individual project READMEs for extra checks.
- PR에는 바꾼 프로젝트, 실행한 명령, 실행하지 못한 검사를 적어 주세요. 샘플은 공개·합성 데이터만 쓰고 개인 설정과 API 키는 제외하세요. / List the project, commands and omitted checks in the PR. Use public or synthetic fixtures; omit local settings and API keys.
