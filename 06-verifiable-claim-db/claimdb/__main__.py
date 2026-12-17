"""명령줄: python -m claimdb {verify,affected,export,hash}"""
import argparse
import datetime
import json
import os
import sys
from pathlib import Path

from . import core, export


def _print_table(report):
    marks = {"pass": "통과", "fail": "실패", "static_ok": "선언 확인", "input_changed": "입력 변경"}
    for row in report:
        flag = "OK " if row["consistent"] else "XX "
        checks = ", ".join(f"{r['check']}={marks.get(r['result'], r['result'])}" for r in row["checks"]) or "검사 없음"
        print(f"{flag}{row['claim_id']:<22} 상태 {row['declared_status']:<16} 허용 {'/'.join(row['allowed_statuses']) or '-':<28} {checks}")
        for r in row["checks"]:
            if r["result"] in ("fail", "input_changed"):
                print(f"     ↳ {r['check']}: {r.get('detail') or ('계산 ' + r.get('computed', '?') + ' / 주장 ' + r.get('expected', '?'))}")


def _summary_markdown(report):
    lines = ["| 주장 | 상태 | 일관성 | 검사 |", "|---|---|---|---|"]
    for row in report:
        checks = ", ".join(f"{r['check']}: {r['result']}" for r in row["checks"]) or "없음"
        lines.append(f"| `{row['claim_id']}` | {row['declared_status']} | {'✅' if row['consistent'] else '❌'} | {checks} |")
    return "\n".join(lines) + "\n"


def cmd_verify(args):
    claims = core.load_claims(args.claims)
    core.validate(claims)
    if args.only:
        wanted = set(core.affected(claims, args.only))
        claims = [c for c in claims if c["claim_id"] in wanted]
    report = core.evaluate(claims, compile_lean=args.lean)
    _print_table(report)
    if args.json:
        Path(args.json).parent.mkdir(parents=True, exist_ok=True)
        Path(args.json).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as fh:
            fh.write(_summary_markdown(report))
    bad = [r["claim_id"] for r in report if not r["consistent"]]
    print(f"\n주장 {len(report)}건, 상태 불일치 {len(bad)}건")
    return 1 if bad else 0


def cmd_affected(args):
    claims = core.load_claims(args.claims)
    core.validate(claims)
    for cid in core.affected(claims, args.ids):
        print(cid)
    return 0


def cmd_export(args):
    claims = core.load_claims(args.claims)
    core.validate(claims)
    report = {r["claim_id"]: r for r in core.evaluate(claims)}
    inconsistent = [cid for cid, r in report.items() if not r["consistent"]]
    if inconsistent:
        print("상태가 검사 결과와 맞지 않아 내보내지 않음: " + ", ".join(inconsistent), file=sys.stderr)
        return 1
    reviews, skipped = export.export(claims, args.date)
    text = json.dumps(reviews, ensure_ascii=False, indent=2) + "\n"
    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(text, encoding="utf-8")
    else:
        sys.stdout.write(text)
    print(f"ClaimReview {len(reviews)}건 내보냄, 판정 전이라 뺀 주장 {len(skipped)}건: {', '.join(skipped)}", file=sys.stderr)
    return 0


def cmd_hash(args):
    """python 검사의 inputs_sha256을 계산한다. --write면 파일에 기록한다."""
    for path in core.claim_files(args.claims):
        data = json.loads(path.read_text(encoding="utf-8"))
        records = data if isinstance(data, list) else [data]
        changed = False
        for c in records:
            for chk in c.get("checks", []):
                if chk.get("kind") != "python":
                    continue
                digest = core.inputs_digest(chk["inputs"])
                if chk.get("inputs_sha256") != digest:
                    print(f"{c['claim_id']}/{chk.get('id')}: {digest}")
                    if args.write:
                        chk["inputs_sha256"] = digest
                        changed = True
        if changed:
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(prog="claimdb", description="검증 가능한 주장 DB 시제품")
    parser.add_argument("--claims", default=str(core.CLAIMS_DIR), help="주장 JSON 폴더")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("verify", help="스키마·재계산·Lean 선언·상태 일관성 검사")
    p.add_argument("--lean", action="store_true", help="lean 실행 파일로 Lean 파일을 실제로 컴파일")
    p.add_argument("--json", help="검사 결과를 JSON으로 저장할 경로")
    p.add_argument("--only", nargs="+", help="이 주장과 그에 기대는 주장만 다시 검사")
    p.set_defaults(func=cmd_verify)

    p = sub.add_parser("affected", help="바뀐 주장에 기대는 주장 목록")
    p.add_argument("ids", nargs="+")
    p.set_defaults(func=cmd_affected)

    p = sub.add_parser("export", help="ClaimReview JSON-LD 내보내기")
    p.add_argument("--out")
    p.add_argument("--date", default=datetime.date.today().isoformat())
    p.set_defaults(func=cmd_export)

    p = sub.add_parser("hash", help="입력 해시 계산(--write로 기록)")
    p.add_argument("--write", action="store_true")
    p.set_defaults(func=cmd_hash)

    args = parser.parse_args(argv)
    try:
        return args.func(args)
    except core.ClaimError as e:
        print(f"오류: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
