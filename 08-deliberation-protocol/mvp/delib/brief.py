"""닫힌 숙의를 읽기 전용 브리프(마크다운, 정적 HTML)로 내보낸다.

HTML은 스크립트가 없고, 모든 사용자 입력을 이스케이프하며, 외부 자원을
불러오지 못하게 Content-Security-Policy를 둔다. 브리프는 투표 원자료나 참여자
이름을 담지 않는다. 군집별 집계와 결정 기록(이의 사유 포함)만 담는다.
"""

from __future__ import annotations

import html
from typing import Dict, List, Optional

from .bridging import BridgingResult, NodeStats
from .consent import Process
from .tree import ClaimTree

TYPE_KO = {"proposal": "제안", "pro": "찬성", "con": "반대", "assumption": "전제"}
STATUS_KO = {"open": "미해소", "withdrawn": "철회", "ruled_invalid": "무관 판정", "superseded": "개정으로 넘어감"}
STATE_KO = {"CLARIFY": "명확화", "REACT": "반응·개정", "CONSENT": "동의", "ADOPTED": "채택", "WITHDRAWN": "철회"}


def build(
    title: str,
    tree: ClaimTree,
    result: BridgingResult,
    processes: Optional[List[Process]] = None,
    threshold: float = 0.6,
    min_spread: float = 0.4,
    top_n: int = 5,
    generated: Optional[str] = None,
) -> Dict:
    def row(s: NodeStats) -> Dict:
        n = tree.get(s.node)
        return {
            "id": n.id, "type": n.type, "label": _label(tree, n.id), "text": n.text,
            "evidence_url": n.evidence_url,
            "consensus": round(s.consensus, 3), "spread": round(s.spread, 3),
            "groups": {g: round(v["p_agree"], 2) for g, v in s.by_group.items()},
            "seen": s.seen,
        }

    in_tree = [s for s in result.ranked() if s.node in tree]
    bridging = [s for s in result.bridging_nodes(threshold) if s.node in tree]
    divisive = [s for s in result.divisive_nodes(min_spread) if s.node in tree]
    return {
        "title": title,
        "generated": generated,
        "method": result.method,
        "k": result.k,
        "group_sizes": {g: len(m) for g, m in result.groups.items()},
        "unclustered": len(result.unclustered),
        "threshold": threshold,
        "top": [row(s) for s in bridging if tree.get(s.node).type != "assumption"][:top_n],
        "assumptions": [row(s) for s in bridging if tree.get(s.node).type == "assumption"],
        "unresolved": [row(s) for s in divisive][:top_n],
        "low_coverage": [s.node for s in in_tree if s.seen < 3],
        "decisions": [_decision(p) for p in (processes or [])],
    }


def _label(tree: ClaimTree, node_id: str) -> str:
    """제안에 직접 달린 노드는 찬성/반대, 논거에 달린 노드는 지지/반박으로 부른다."""
    n = tree.get(node_id)
    if n.parent_id is None or tree.get(n.parent_id).type == "proposal" or n.type not in ("pro", "con"):
        return TYPE_KO[n.type]
    return ("지지" if n.type == "pro" else "반박") + f" → {n.parent_id}"


def _decision(p: Process) -> Dict:
    return {
        "proposal_id": p.proposal_id,
        "state": p.state,
        "version": p.version,
        "text": p.text,
        "decision": p.decision,
        "objections": [
            {"id": o.id, "version": o.version, "harm_reason": o.harm_reason,
             "status": o.status, "resolution": o.resolution}
            for o in p.objections.values()
        ],
        "log_events": len(p.log),
        "log_intact": p.verify_log(),
    }


def _groups_str(groups: Dict[str, float]) -> str:
    return ", ".join(f"{g} {v:.2f}" for g, v in groups.items())


def to_markdown(b: Dict) -> str:
    out = [f"# {b['title']}", ""]
    meta = f"의견 군집 {b['k']}개 ({', '.join(f'{g} {n}명' for g, n in b['group_sizes'].items())})"
    if b["unclustered"]:
        meta += f", 투표가 적어 군집에서 뺀 참여자 {b['unclustered']}명"
    out += [meta, f"합의 점수: 군집별 평활 동의율의 {'곱' if b['method'] == 'product' else '최솟값'}", ""]
    if b["generated"]:
        out += [f"작성: {b['generated']}", ""]

    out += [f"## 군집을 넘어 지지받은 주장 (모든 군집 동의율 ≥ {b['threshold']})", ""]
    if not b["top"]:
        out.append("- 없음")
    for r in b["top"]:
        out.append(f"- [{r['label']}] {r['text']} — 합의 {r['consensus']} ({_groups_str(r['groups'])})")
    out.append("")

    out += ["## 군집이 함께 받아들인 전제", ""]
    if not b["assumptions"]:
        out.append("- 없음")
    for r in b["assumptions"]:
        ev = f" 근거: <{r['evidence_url']}>" if r["evidence_url"] else ""
        out.append(f"- {r['text']} ({_groups_str(r['groups'])}){ev}")
    out.append("")

    out += ["## 미해소 쟁점 (군집 간 동의율 차이가 큰 노드)", ""]
    if not b["unresolved"]:
        out.append("- 없음")
    for r in b["unresolved"]:
        out.append(f"- [{r['label']}] {r['text']} — 차이 {r['spread']} ({_groups_str(r['groups'])})")
    out.append("")

    if b["decisions"]:
        out += ["## 결정 기록", ""]
        for d in b["decisions"]:
            out.append(f"### {d['proposal_id']}: {STATE_KO.get(d['state'], d['state'])} (v{d['version']})")
            out.append("")
            out.append(f"> {d['text']}")
            out.append("")
            if d["decision"]:
                out.append(f"- 동의 {d['decision']['consents']}건, 재검토 일자 {d['decision']['review_date']}")
            for o in d["objections"]:
                res = f" → {o['resolution']}" if o["resolution"] else ""
                out.append(f"- 이의 {o['id']} (v{o['version']}, {STATUS_KO[o['status']]}): {o['harm_reason']}{res}")
            out.append(f"- 기록 {d['log_events']}건, 해시 사슬 {'온전' if d['log_intact'] else '손상'}")
            out.append("")

    if b["low_coverage"]:
        out += ["## 읽을 때 주의", "", f"- 투표가 3건 미만인 노드: {', '.join(b['low_coverage'])}", ""]
    out += ["이 브리프는 자동 집계이며, 군집은 투표 패턴일 뿐 실제 진영이나 인구 집단을 뜻하지 않습니다.", ""]
    return "\n".join(out)


_CSS = (
    "body{font-family:system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;line-height:1.55;color:#1d1d1f}"
    "h1{font-size:1.5rem}h2{font-size:1.15rem;margin-top:2rem;border-bottom:1px solid #ddd}"
    ".t{font-size:.8rem;padding:.05rem .4rem;border-radius:.3rem;background:#eef;margin-right:.3rem}"
    ".m{color:#555;font-size:.9rem}blockquote{border-left:3px solid #ccc;margin:0;padding-left:1rem}"
    "@media(prefers-color-scheme:dark){body{background:#111;color:#eee}.t{background:#334}.m{color:#aaa}}"
)


def to_html(b: Dict) -> str:
    e = html.escape

    def li(r: Dict, extra: str) -> str:
        return f"<li><span class=t>{e(r['label'])}</span>{e(r['text'])} <span class=m>{e(extra)}</span></li>"

    parts = [
        "<!DOCTYPE html>",
        "<html lang=ko><head><meta charset=utf-8>",
        "<meta http-equiv=Content-Security-Policy content=\"default-src 'none'; style-src 'unsafe-inline'\">",
        "<meta name=viewport content='width=device-width,initial-scale=1'>",
        f"<title>{e(b['title'])}</title><style>{_CSS}</style></head><body>",
        f"<h1>{e(b['title'])}</h1>",
        f"<p class=m>의견 군집 {b['k']}개 · "
        + e(", ".join(f"{g} {n}명" for g, n in b["group_sizes"].items()))
        + (f" · 군집 제외 {b['unclustered']}명" if b["unclustered"] else "")
        + f" · 합의 점수: 군집별 평활 동의율의 {'곱' if b['method'] == 'product' else '최솟값'}</p>",
    ]
    if b["generated"]:
        parts.append(f"<p class=m>작성: {e(b['generated'])}</p>")

    parts.append("<h2>군집을 넘어 지지받은 주장</h2><ul>")
    parts += [li(r, f"합의 {r['consensus']} · {_groups_str(r['groups'])}") for r in b["top"]] or ["<li>없음</li>"]
    parts.append("</ul><h2>군집이 함께 받아들인 전제</h2><ul>")
    for r in b["assumptions"]:
        ev = ""
        if r["evidence_url"]:
            ev = f" <a href=\"{e(r['evidence_url'], quote=True)}\" rel=\"noopener noreferrer nofollow\">근거</a>"
        parts.append(f"<li>{e(r['text'])} <span class=m>{e(_groups_str(r['groups']))}</span>{ev}</li>")
    if not b["assumptions"]:
        parts.append("<li>없음</li>")
    parts.append("</ul><h2>미해소 쟁점</h2><ul>")
    parts += [li(r, f"차이 {r['spread']} · {_groups_str(r['groups'])}") for r in b["unresolved"]] or ["<li>없음</li>"]
    parts.append("</ul>")

    if b["decisions"]:
        parts.append("<h2>결정 기록</h2>")
        for d in b["decisions"]:
            parts.append(f"<h3>{e(d['proposal_id'])}: {e(STATE_KO.get(d['state'], d['state']))} (v{d['version']})</h3>")
            parts.append(f"<blockquote>{e(d['text'])}</blockquote><ul>")
            if d["decision"]:
                parts.append(f"<li>동의 {d['decision']['consents']}건, 재검토 일자 {e(d['decision']['review_date'])}</li>")
            for o in d["objections"]:
                res = f" → {e(o['resolution'])}" if o["resolution"] else ""
                parts.append(f"<li>이의 {e(o['id'])} (v{o['version']}, {e(STATUS_KO[o['status']])}): {e(o['harm_reason'])}{res}</li>")
            parts.append(f"<li>기록 {d['log_events']}건, 해시 사슬 {'온전' if d['log_intact'] else '손상'}</li></ul>")

    if b["low_coverage"]:
        parts.append(f"<h2>읽을 때 주의</h2><p>투표가 3건 미만인 노드: {e(', '.join(b['low_coverage']))}</p>")
    parts.append("<p class=m>자동 집계 브리프입니다. 군집은 투표 패턴일 뿐 실제 진영이나 인구 집단을 뜻하지 않습니다.</p>")
    parts.append("</body></html>")
    return "\n".join(parts)
