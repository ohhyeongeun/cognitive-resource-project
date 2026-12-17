# 프로젝트 6: 검증 가능한 공공·과학 주장 DB

산문형 팩트체크 대신 주장을 전제·한정자·출처·반론으로 나누고, 수치는 다시 계산하며, 판정이 난 것만 ClaimReview로 내보내는 설계안과 그 시제품이다.

| 파일 | 내용 |
|---|---|
| [`proposal.md`](proposal.md) | 검증을 거친 리포트 본문과 시범 운영 결과 |
| [`VERIFICATION.md`](VERIFICATION.md) | 원본 초안에서 고친 곳, 확인하지 못한 곳, 대조한 출처 |
| [`claimdb/`](claimdb/) | 주장 DB 시제품: JSON 스키마, Python 재계산 러너, Lean 4 검사, ClaimReview 내보내기 |
| [`../.github/workflows/claim-db-06.yml`](../.github/workflows/claim-db-06.yml) | 이 폴더가 바뀔 때 도는 GitHub Actions |

## 시제품 써 보기

Python 3.10 이상, 표준 라이브러리만 쓴다. 이 폴더에서 실행한다.

```
python -m claimdb verify                 # 스키마·재계산·Lean 선언·상태 일관성
python -m claimdb verify --lean          # lean이 설치돼 있으면 Lean 파일까지 컴파일
python -m claimdb affected KFM-DEBT-2027 # 이 주장이 바뀌면 다시 볼 주장들
python -m claimdb export --out out/claimreview.jsonld
python -m claimdb hash --write           # 입력을 고친 뒤 해시를 새로 기록
python -m unittest discover -s claimdb/tests -t . -v
```

## 레코드 한 건의 구조

`claimdb/claims/*.json`의 레코드는 `claimdb/schema/claim.schema.json`을 따른다.

- **한정자** `qualifiers.time / scope / unit`은 비울 수 없다. 원자화로 잘린 맥락을 여기에 붙인다.
- **전제** `premises[].ref`가 다른 `claim_id`를 가리키면 의존 그래프가 생긴다. `affected`는 그 역방향을 따라 다시 볼 주장만 고른다.
- **출처** `sources[]`는 `source_uri` 또는 `doi`가 있어야 하고, 역할(`claimed_in` 주장이 나온 곳, `primary` 원자료, `secondary` 보도·요약)과 고정 판본을 적는다. 출처를 실제로 어디까지 확인했는지는 `source_check.status`에 따로 적는다.
- **검사** `checks[]`의 Python 검사는 등록된 함수(`claimdb/checks.py`), 숫자 문자열 입력, 입력의 SHA-256, 주장한 값, 절대 허용 오차를 가진다. 계산은 정확 유리수로 한다. 입력을 바꾸고 해시를 고치지 않으면 상태 판정을 막는다. Lean 검사는 `claimdb/lean/` 안의 정리 이름을 가리키며, `sorry`·`admit`·`axiom`이 있으면 실패다.
- **상태** `status`는 사람이 적지만, 러너가 허용 범위를 정한다. 수치가 재현되지 않으면 `supported`로 둘 수 없고, 출처를 확인하지 않았으면 계산이 맞아도 `arithmetic_only`다. 반론(`counter_refs`)이 붙어 있으면 `mixed`(쟁점 병기)도 허용한다. 맞지 않으면 CI가 실패한다.
- **내보내기**는 `supported`, `mixed`, `contradicted`만 ClaimReview로 낸다. 숫자는 Google 문서의 예시(5 = 재현됨, 3 = 쟁점 병기, 1 = 재현 안 됨)를 따르고 문구를 함께 둔다.

## 한계

- 산술 재현은 사실 확인과 다르다. 입력이 틀리면 계산이 맞아도 결론은 틀릴 수 있어서 `source_check`를 따로 둔다.
- 시범 데이터는 `ohhyeongeun/korea-fiscal-model`의 커밋 `2931e59`를 가리키는 고정 링크다. 원 저장소가 바뀌어도 이 레코드는 자동으로 따라가지 않는다.
- Lean 검사는 표의 반올림처럼 엄밀한 하위 명제에만 쓴다. 정책 판단이나 추계의 타당성은 형식화하지 않는다.
- 리뷰어 배정, 교차 관점 합의, 정정 48시간 지표는 아직 구현하지 않았다.

## 라이선스

저장소 루트의 Apache-2.0을 따른다.
