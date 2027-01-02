"""proposal 세 언어판의 수치가 근거 대장·원문 산술과 맞는지 검사한다. 표준 라이브러리만 사용."""
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VERDICTS = {"corrected", "confirmed", "qualified", "added", "carried", "unverified"}
READS = {"fulltext", "fulltext-summary", "abstract", "excerpt", "not-opened"}
DOCS = ["proposal.md", "proposal.en.md", "proposal.zh.md"]
# 모든 언어판에 있어야 하는 값
REQUIRED = ["0.27", "0.68", "I² > 88%", "12.45", "8.7", "0.77", "0.10", "0.11 SD", "evidence/claims.csv"]


def check(root=ROOT):
    errors = []
    rows = list(csv.DictReader((root / "evidence/claims.csv").open(encoding="utf-8")))
    ids = [r["id"] for r in rows]
    if len(ids) != len(set(ids)):
        errors.append("claims.csv: id 중복")
    for r in rows:
        if r["verdict"] not in VERDICTS or r["read"] not in READS:
            errors.append(f"{r['id']}: 허용되지 않은 verdict/read")
        opened = r["read"] != "not-opened"
        if opened != bool(r["source"]):
            errors.append(f"{r['id']}: 읽은 깊이와 출처가 맞지 않음")
        if opened == (r["verdict"] in {"carried", "unverified"}):
            errors.append(f"{r['id']}: 열지 않은 출처를 확인으로 표시했거나 그 반대")

    for name in DOCS:
        text = (root / name).read_text(encoding="utf-8")
        errors += [f"{name}: '{v}' 없음" for v in REQUIRED if v not in text]
        # 옛 오류는 정정 기록 한 곳에만 남아야 한다
        if text.count("0.40") != 1:
            errors.append(f"{name}: 잘못된 PM2.5 계수(0.40)가 정정 기록 밖에 있음")

    # 원문 수치의 산술 (학교 급식: 백만 달러)
    health, education, cost = 23_561, 156_161, 10_549
    if round((health + education) / 1000) != 180 or round((health + education) / cost) != 17:
        errors.append("학교 급식 합계/BCR 불일치")
    if abs(-0.27 * 2.5 - -0.675) > 1e-9:
        errors.append("PM2.5 환산 불일치")
    return errors


if __name__ == "__main__":
    problems = check()
    print("\n".join(problems) or "OK")
    sys.exit(bool(problems))
