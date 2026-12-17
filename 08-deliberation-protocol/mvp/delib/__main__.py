"""명령줄 진입점.

    python -m delib demo [--out DIR]          합성 데모를 돌려 KPI를 출력하고 브리프를 쓴다
    python -m delib brief FILE [--out DIR]    같은 형식의 JSON 파일에서 브리프를 만든다

입력 JSON 형식은 data/demo.json을 따른다: title, nodes, votes_round1,
(선택) votes_round3, (선택) process.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from . import brief, kpi
from .bridging import analyze
from .consent import replay
from .tree import ClaimTree

DEMO = Path(__file__).resolve().parent.parent / "data" / "demo.json"


def run(data: dict, out_dir: Path, method: str, threshold: float) -> dict:
    tree = ClaimTree.from_list(data["nodes"])
    r1 = analyze(data["votes_round1"], nodes=[n.id for n in tree.nodes()], method=method)
    processes = [replay(data["process"])] if data.get("process") else []
    b = brief.build(data["title"], tree, r1, processes, threshold=threshold)
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "brief.md").write_text(brief.to_markdown(b), encoding="utf-8")
    (out_dir / "brief.html").write_text(brief.to_html(b), encoding="utf-8")

    report = {
        "groups": b["group_sizes"],
        "silhouette": round(r1.silhouette, 3),
        "kpi": {
            "cross_group_consensus_share": round(kpi.cross_group_consensus_share(tree, r1, threshold), 3),
            "assumption_link_rate": round(kpi.assumption_link_rate(tree), 3),
        },
    }
    if data.get("votes_round3"):
        report["kpi"]["gap_change"] = {
            k: {kk: round(vv, 3) for kk, vv in v.items()}
            for k, v in kpi.gap_change(r1, data["votes_round3"]).items()
        }
    if processes:
        report["kpi"]["time_to_decision_days"] = kpi.time_to_decision_days(processes[0])
    return report


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="delib")
    sub = ap.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("demo")
    f = sub.add_parser("brief")
    f.add_argument("file")
    for p in (d, f):
        p.add_argument("--out", default="out")
        p.add_argument("--method", choices=["product", "min"], default="product")
        p.add_argument("--threshold", type=float, default=0.6)
    args = ap.parse_args(argv)
    path = DEMO if args.cmd == "demo" else Path(args.file)
    data = json.loads(path.read_text(encoding="utf-8"))
    report = run(data, Path(args.out), args.method, args.threshold)
    json.dump(report, sys.stdout, ensure_ascii=False, indent=1)
    print(f"\n브리프: {Path(args.out) / 'brief.md'}, {Path(args.out) / 'brief.html'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
