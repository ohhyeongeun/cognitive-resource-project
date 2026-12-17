"""리포트의 MVP 검증용 KPI 네 가지를 계산한다."""

from __future__ import annotations

import datetime as _dt
from typing import Dict, Optional

from .bridging import BridgingResult, Votes
from .consent import Process
from .tree import ClaimTree

ARGUMENT_TYPES = ("proposal", "pro", "con")


def cross_group_consensus_share(tree: ClaimTree, result: BridgingResult, threshold: float = 0.6) -> float:
    """제안·찬반 노드 중 모든 군집에서 평활 동의율이 threshold 이상인 비율."""
    targets = [n.id for n in tree.nodes() if n.type in ARGUMENT_TYPES and n.id in result.nodes]
    if not targets:
        return 0.0
    bridging = {s.node for s in result.bridging_nodes(threshold)}
    return sum(1 for t in targets if t in bridging) / len(targets)


def assumption_link_rate(tree: ClaimTree) -> float:
    """제안에 직접 달린 찬반 노드 중 전제나 근거 URL이 하나 이상 연결된 비율."""
    core = [n for n in tree.nodes() if n.type in ("pro", "con") and n.parent_id
            and tree.get(n.parent_id).type == "proposal"]
    if not core:
        return 0.0
    linked = sum(1 for n in core if tree.linked_assumptions(n.id) or n.evidence_url)
    return linked / len(core)


def _group_rate(votes: Votes, members, node: str) -> float:
    A = S = 0
    for p in members:
        v = votes.get(p, {}).get(node)
        if v is None:
            continue
        S += 1
        A += v == 1
    return (A + 1) / (S + 2)


def gap_change(before: BridgingResult, after_votes: Votes, min_spread: float = 0.4) -> Dict[str, dict]:
    """라운드 1에서 고분산이던 노드의 군집 간 동의율 격차가 라운드 3에서 얼마나 바뀌었나.

    군집은 라운드 1 결과에 고정한다. 라운드 3에서 군집을 다시 나누면 '격차가
    줄었다'와 '군집이 바뀌었다'를 구분할 수 없기 때문이다. 음수면 격차가 줄었다.
    """
    out = {}
    for s in before.divisive_nodes(min_spread):
        rates = [_group_rate(after_votes, members, s.node) for members in before.groups.values()]
        after_spread = max(rates) - min(rates)
        out[s.node] = {"before": s.spread, "after": after_spread, "change": after_spread - s.spread}
    return out


def time_to_decision_days(process: Process) -> Optional[float]:
    if not process.decision:
        return None
    start = _dt.datetime.fromisoformat(process.log[0]["at"])
    end = _dt.datetime.fromisoformat(process.decision["decided_at"])
    return round((end - start).total_seconds() / 86400, 2)
