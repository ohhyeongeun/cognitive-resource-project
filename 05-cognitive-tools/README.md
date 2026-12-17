# 인지자원 도구 모음

네 가지 독립형 오픈소스 프로토타입입니다. 도구별 실행 방법과 검증 한계는 각 README를 참고하세요. 이 디렉터리를 추가하더라도 저장소의 기존 코드·문서 라이선스는 바뀌지 않습니다.

| 도구 | 하는 일 | 실행 |
|---|---|---|
| [고요한 탭](quiet-tab/) | YouTube·Reddit의 선택된 피드를 가리고 직접 시작한 시간만 저장합니다. 사이트에 대한 선택 권한을 받습니다. | Chrome 또는 Edge의 확장 프로그램 화면에서 개발자 모드를 켠 뒤 `quiet-tab` 폴더를 압축해제 확장으로 로드합니다. |
| [주장 검증 노트](claim-db/) | 주장, 출처, 전제, 가정, 반론을 구분하고 등록된 숫자를 재계산합니다. | `claim-db`에서 Python 3.10+로 `python app.py`를 실행하고 `http://127.0.0.1:8765`를 엽니다. |
| [연구·형식증명 브리지](research-bridge/) | 논문의 직관, 출처, 추측과 계산으로 확인된 경계 사례를 한국어·영어로 읽습니다. | `research-bridge`에서 Python 3.8+로 `python bridge.py --lang ko --check`를 실행합니다. 영어는 `--lang en`. |
| [열린 숙의 노트](deliberation/) | 의제의 찬반 근거·반박·가정·재검토 조건을 기록합니다. | `deliberation/index.html`을 브라우저에서 엽니다. |

고요한 탭의 기록은 실제 집중도나 방문 시간 측정치가 아닙니다. 주장 검증 노트의 자료는 합성이며 산술 검증은 사실·출처 검증과 다릅니다. 연구 브리지의 Python 검사는 일반 추측 증명이나 Lean 검증이 아닙니다. 숙의 노트는 협업 서버, 투표, 합의 판정을 제공하지 않으며 백업은 의제 내용을 포함합니다.

## 로컬 회귀 검사

아래 명령은 각 폴더에서 실행합니다. 브라우저 통합 테스트는 도구별 README에 따로 안내되어 있습니다.

- `quiet-tab`: `node --test test.mjs`
- `claim-db`: `python -m unittest -v`, `python app.py --verify`
- `research-bridge`: `python -m unittest -v`
- `deliberation`: `node --test model.test.cjs`

## 라이선스

각 도구의 코드와 테스트는 함께 제공되는 MIT 라이선스를 따릅니다. 연구 브리지의 설명 문구와 논문에서 변환한 검증 데이터는 해당 README의 출처 표기와 CC BY 4.0 조건을 따릅니다. 타사 웹사이트, 이름과 로고에는 그 권리자의 조건이 적용됩니다.
