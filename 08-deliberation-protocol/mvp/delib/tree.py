"""주장 트리와 명시적 가정 스키마.

노드는 네 가지 타입만 허용한다.

- proposal: 결정할 제안. 트리의 뿌리이며 부모가 없다.
- pro / con: 부모 노드(제안 또는 다른 찬반 논거)를 지지하거나 반박한다.
- assumption: 부모 노드가 참이려면 필요한 전제. 다른 노드의
  ``assumptions`` 목록으로도 연결할 수 있다.

댓글식 자유 답글은 없다. 모든 간선은 지지, 반박, 전제 중 하나의 논리
관계다.
"""

from __future__ import annotations

from dataclasses import dataclass, field, asdict
from typing import Dict, Iterable, List, Optional
from urllib.parse import urlparse

NODE_TYPES = ("proposal", "pro", "con", "assumption")
MAX_TEXT = 240

# 부모 타입별로 붙을 수 있는 자식 타입
ALLOWED_CHILDREN = {
    "proposal": {"pro", "con", "assumption"},
    "pro": {"pro", "con", "assumption"},
    "con": {"pro", "con", "assumption"},
    # 전제 자체를 지지하거나 반박할 수는 있지만, 전제 밑에 전제를 무한히
    # 쌓지는 않는다.
    "assumption": {"pro", "con"},
}


class TreeError(ValueError):
    """스키마 규칙을 어긴 노드나 트리."""


@dataclass
class Node:
    id: str
    type: str
    text: str
    parent_id: Optional[str] = None
    assumptions: List[str] = field(default_factory=list)
    evidence_url: Optional[str] = None
    author: Optional[str] = None

    def to_dict(self) -> dict:
        d = asdict(self)
        return {k: v for k, v in d.items() if v not in (None, [])}

    @classmethod
    def from_dict(cls, d: dict) -> "Node":
        known = {"id", "type", "text", "parent_id", "assumptions", "evidence_url", "author"}
        extra = set(d) - known
        if extra:
            raise TreeError(f"알 수 없는 필드: {sorted(extra)}")
        return cls(
            id=d["id"],
            type=d["type"],
            text=d["text"],
            parent_id=d.get("parent_id"),
            assumptions=list(d.get("assumptions", [])),
            evidence_url=d.get("evidence_url"),
            author=d.get("author"),
        )


def _check_node_fields(node: Node) -> None:
    if not isinstance(node.id, str) or not node.id.strip():
        raise TreeError("노드 id가 비어 있습니다")
    if node.type not in NODE_TYPES:
        raise TreeError(f"{node.id}: 허용되지 않는 타입 {node.type!r}")
    text = node.text.strip() if isinstance(node.text, str) else ""
    if not text:
        raise TreeError(f"{node.id}: 본문이 비어 있습니다")
    if len(node.text) > MAX_TEXT:
        raise TreeError(f"{node.id}: 본문이 {MAX_TEXT}자를 넘습니다 ({len(node.text)}자)")
    if node.type == "proposal" and node.parent_id is not None:
        raise TreeError(f"{node.id}: 제안은 부모를 가질 수 없습니다")
    if node.type != "proposal" and node.parent_id is None:
        raise TreeError(f"{node.id}: {node.type} 노드에는 부모가 필요합니다")
    if node.evidence_url is not None:
        parsed = urlparse(node.evidence_url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise TreeError(f"{node.id}: 근거 URL은 http(s) 주소여야 합니다")
    if len(set(node.assumptions)) != len(node.assumptions):
        raise TreeError(f"{node.id}: 같은 전제가 두 번 연결되었습니다")


class ClaimTree:
    """하나의 숙의 주제(제안 하나 이상)를 담는 주장 트리."""

    def __init__(self, nodes: Iterable[Node] = ()):  # noqa: D401
        self._nodes: Dict[str, Node] = {}
        for n in nodes:
            self.add(n)

    # ---- 읽기 ----
    def __len__(self) -> int:
        return len(self._nodes)

    def __contains__(self, node_id: str) -> bool:
        return node_id in self._nodes

    def get(self, node_id: str) -> Node:
        return self._nodes[node_id]

    def nodes(self) -> List[Node]:
        return list(self._nodes.values())

    def children(self, node_id: str) -> List[Node]:
        return [n for n in self._nodes.values() if n.parent_id == node_id]

    def roots(self) -> List[Node]:
        return [n for n in self._nodes.values() if n.parent_id is None]

    def ancestors(self, node_id: str) -> List[str]:
        out = []
        cur = self._nodes[node_id].parent_id
        while cur is not None:
            out.append(cur)
            cur = self._nodes[cur].parent_id
        return out

    def depth(self, node_id: str) -> int:
        return len(self.ancestors(node_id))

    def linked_assumptions(self, node_id: str) -> List[str]:
        """노드에 연결된 전제: 직접 자식 전제 + ``assumptions`` 참조."""
        direct = [c.id for c in self.children(node_id) if c.type == "assumption"]
        refs = [a for a in self._nodes[node_id].assumptions if a not in direct]
        return direct + refs

    # ---- 쓰기 ----
    def add(self, node: Node) -> Node:
        _check_node_fields(node)
        if node.id in self._nodes:
            raise TreeError(f"{node.id}: 이미 있는 id입니다")
        if node.parent_id is not None:
            parent = self._nodes.get(node.parent_id)
            if parent is None:
                raise TreeError(f"{node.id}: 부모 {node.parent_id}가 없습니다 (부모를 먼저 추가)")
            if node.type not in ALLOWED_CHILDREN[parent.type]:
                raise TreeError(
                    f"{node.id}: {parent.type} 아래에는 {node.type}을(를) 둘 수 없습니다"
                )
        for a in node.assumptions:
            target = self._nodes.get(a)
            if target is None:
                raise TreeError(f"{node.id}: 전제 {a}가 없습니다")
            if target.type != "assumption":
                raise TreeError(f"{node.id}: {a}는 assumption 타입이 아닙니다")
        self._nodes[node.id] = node
        return node

    # ---- 직렬화 ----
    def to_list(self) -> List[dict]:
        return [n.to_dict() for n in self._nodes.values()]

    @classmethod
    def from_list(cls, items: Iterable[dict]) -> "ClaimTree":
        """부모가 뒤에 나와도 읽을 수 있게 위상 순서로 추가한다."""
        pending = [Node.from_dict(d) for d in items]
        ids = [n.id for n in pending]
        if len(ids) != len(set(ids)):
            raise TreeError("중복된 노드 id가 있습니다")
        tree = cls()
        while pending:
            progressed = False
            rest = []
            for n in pending:
                deps = ([n.parent_id] if n.parent_id else []) + list(n.assumptions)
                if all(d in tree for d in deps):
                    tree.add(n)
                    progressed = True
                else:
                    rest.append(n)
            if not progressed:
                missing = sorted({n.id for n in rest})
                raise TreeError(f"부모나 전제를 찾을 수 없거나 순환이 있습니다: {missing}")
            pending = rest
        return tree
