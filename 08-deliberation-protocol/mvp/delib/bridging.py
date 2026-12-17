"""경량 브리징 점수 엔진 (표준 라이브러리만 사용).

흐름은 Polis의 공개 구현을 단순화한 것이다.

1. 참여자 x 노드 투표 행렬을 만든다 (동의 +1, 비동의 -1, 보류 0, 미열람은 빈칸).
2. 빈칸을 열 평균으로 채우고 열 중심화 후 PCA로 2차원에 투영한다.
3. k = 2..max_k(기본 5)에 대해 k-means를 돌리고 실루엣 점수가 가장 높은 k를 고른다.
4. 군집 g마다 노드 s의 평활 동의율 p_g(s) = (A_g + 1) / (S_g + 2) 를 구한다.
   A_g는 군집 g의 동의 수, S_g는 군집 g에서 그 노드에 투표한(보류 포함) 수다.
5. 집단 인지 합의(group-aware consensus)는 Polis 구현처럼 p_g(s)의 **곱**이다.
   ``method="min"``을 주면 리포트가 제안한 최솟값 변형을 쓴다.

참고: compdemocracy/polis math/src/polismath/math/conversation.clj 의
``:group-aware-consensus`` (군집별 (A+1)/(S+2)를 ``reduce *``로 곱함).
Polis 원본은 기본 군집(100개) 위에 집단 군집을 만들고 참여자 최소 투표 수 등
더 많은 규칙을 쓰므로, 이 모듈의 군집은 같은 데이터에서도 Polis와 다를 수 있다.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Dict, List, Mapping, Optional, Sequence, Tuple

Votes = Mapping[str, Mapping[str, int]]  # participant -> node -> {-1, 0, 1}
VALID_VOTES = (-1, 0, 1)


class BridgingError(ValueError):
    pass


# ---------------------------------------------------------------- 선형대수
def _dot(a: Sequence[float], b: Sequence[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


def _norm(a: Sequence[float]) -> float:
    return math.sqrt(_dot(a, a))


def _matvec(m: List[List[float]], v: Sequence[float]) -> List[float]:
    return [_dot(row, v) for row in m]


def _top_eigvecs(cov: List[List[float]], k: int, iters: int = 500) -> List[List[float]]:
    """대칭 행렬의 상위 고유벡터 k개 (거듭제곱법 + 수축). 결정적."""
    n = len(cov)
    m = [row[:] for row in cov]
    vecs: List[List[float]] = []
    for c in range(min(k, n)):
        # 결정적 초기값: 대각 성분이 큰 축에 가중
        v = [1.0 + 0.01 * ((i * 7 + c * 3) % 11) for i in range(n)]
        nv = _norm(v)
        v = [x / nv for x in v]
        lam = 0.0
        for _ in range(iters):
            w = _matvec(m, v)
            nw = _norm(w)
            if nw < 1e-12:
                break
            w = [x / nw for x in w]
            if _norm([a - b for a, b in zip(w, v)]) < 1e-10:
                v = w
                break
            v = w
        lam = _dot(v, _matvec(m, v))
        if lam < 1e-12:
            break
        # 부호를 고정해 실행마다 같은 방향이 나오게 한다
        pivot = max(range(n), key=lambda i: abs(v[i]))
        if v[pivot] < 0:
            v = [-x for x in v]
        vecs.append(v)
        m = [[m[i][j] - lam * v[i] * v[j] for j in range(n)] for i in range(n)]
    return vecs


# ---------------------------------------------------------------- 행렬
@dataclass
class VoteMatrix:
    participants: List[str]
    nodes: List[str]
    rows: List[List[Optional[int]]]  # None = 미열람

    @classmethod
    def from_votes(cls, votes: Votes, nodes: Optional[Sequence[str]] = None) -> "VoteMatrix":
        participants = sorted(votes)
        if nodes is None:
            nodes = sorted({n for pv in votes.values() for n in pv})
        nodes = list(nodes)
        rows = []
        for p in participants:
            pv = votes[p]
            row = []
            for n in nodes:
                v = pv.get(n)
                if v is not None and v not in VALID_VOTES:
                    raise BridgingError(f"{p}의 {n} 투표 {v!r}: -1, 0, 1만 허용")
                row.append(v)
            rows.append(row)
        return cls(participants, nodes, rows)

    def vote_count(self, i: int) -> int:
        return sum(1 for v in self.rows[i] if v is not None)


def pca_project(matrix: VoteMatrix, dims: int = 2) -> List[Tuple[float, ...]]:
    """빈칸을 열 평균으로 채우고 열 중심화한 뒤 상위 주성분에 투영."""
    n_rows, n_cols = len(matrix.rows), len(matrix.nodes)
    if n_rows == 0 or n_cols == 0:
        return []
    means = []
    for j in range(n_cols):
        col = [r[j] for r in matrix.rows if r[j] is not None]
        means.append(sum(col) / len(col) if col else 0.0)
    filled = [[(r[j] if r[j] is not None else means[j]) - means[j] for j in range(n_cols)] for r in matrix.rows]
    cov = [[0.0] * n_cols for _ in range(n_cols)]
    for r in filled:
        for a in range(n_cols):
            if r[a] == 0.0:
                continue
            ra = r[a]
            row = cov[a]
            for b in range(n_cols):
                row[b] += ra * r[b]
    denom = max(n_rows - 1, 1)
    cov = [[x / denom for x in row] for row in cov]
    vecs = _top_eigvecs(cov, dims)
    proj = []
    for r in filled:
        coords = [_dot(r, v) for v in vecs]
        coords += [0.0] * (dims - len(coords))
        proj.append(tuple(coords))
    return proj


# ---------------------------------------------------------------- 군집
def _dist(a: Sequence[float], b: Sequence[float]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def kmeans(points: List[Tuple[float, ...]], k: int, iters: int = 100) -> List[int]:
    """결정적 최원점(farthest-first) 초기화를 쓰는 k-means. 군집 번호 리스트를 돌려준다."""
    n = len(points)
    if k <= 0 or k > n:
        raise BridgingError(f"k={k}는 점 {n}개에 쓸 수 없습니다")
    dim = len(points[0])
    center = tuple(sum(p[d] for p in points) / n for d in range(dim))
    first = max(range(n), key=lambda i: (_dist(points[i], center), -i))
    centers = [points[first]]
    while len(centers) < k:
        nxt = max(range(n), key=lambda i: (min(_dist(points[i], c) for c in centers), -i))
        centers.append(points[nxt])
    labels = [0] * n
    for _ in range(iters):
        new = [min(range(k), key=lambda c: (_dist(p, centers[c]), c)) for p in points]
        if new == labels and _ > 0:
            break
        labels = new
        for c in range(k):
            members = [points[i] for i in range(n) if labels[i] == c]
            if members:
                centers[c] = tuple(sum(m[d] for m in members) / len(members) for d in range(dim))
    return labels


def silhouette(points: List[Tuple[float, ...]], labels: List[int]) -> float:
    n = len(points)
    groups = sorted(set(labels))
    if len(groups) < 2:
        return -1.0
    total = 0.0
    for i in range(n):
        own = [j for j in range(n) if labels[j] == labels[i] and j != i]
        if not own:
            continue  # 단독 군집의 실루엣은 0으로 본다
        a = sum(_dist(points[i], points[j]) for j in own) / len(own)
        b = min(
            sum(_dist(points[i], points[j]) for j in range(n) if labels[j] == g)
            / max(1, sum(1 for j in range(n) if labels[j] == g))
            for g in groups
            if g != labels[i]
        )
        denom = max(a, b)
        total += (b - a) / denom if denom > 0 else 0.0
    return total / n


# ---------------------------------------------------------------- 결과
@dataclass
class NodeStats:
    node: str
    by_group: Dict[str, Dict[str, float]]  # gid -> {A, D, P, S, p_agree}
    consensus: float
    spread: float  # 군집 간 평활 동의율의 최댓값-최솟값
    seen: int
    agree: int
    disagree: int


@dataclass
class BridgingResult:
    method: str
    k: int
    silhouette: float
    groups: Dict[str, List[str]]
    projection: Dict[str, Tuple[float, ...]]
    unclustered: List[str]
    nodes: Dict[str, NodeStats] = field(default_factory=dict)

    def ranked(self) -> List[NodeStats]:
        return sorted(self.nodes.values(), key=lambda s: (-s.consensus, s.node))

    def bridging_nodes(self, threshold: float = 0.6) -> List[NodeStats]:
        """모든 군집에서 평활 동의율이 threshold 이상인 노드."""
        return [
            s for s in self.ranked()
            if s.by_group and all(g["p_agree"] >= threshold for g in s.by_group.values())
        ]

    def divisive_nodes(self, min_spread: float = 0.4) -> List[NodeStats]:
        return sorted(
            (s for s in self.nodes.values() if s.spread >= min_spread),
            key=lambda s: (-s.spread, s.node),
        )


def group_aware_consensus(probs: Sequence[float], method: str = "product") -> float:
    if not probs:
        return 0.0
    if method == "product":
        out = 1.0
        for p in probs:
            out *= p
        return out
    if method == "min":
        return min(probs)
    raise BridgingError(f"알 수 없는 방식 {method!r} (product 또는 min)")


def analyze(
    votes: Votes,
    nodes: Optional[Sequence[str]] = None,
    method: str = "product",
    max_k: int = 5,
    min_votes: int = 3,
    fixed_k: Optional[int] = None,
) -> BridgingResult:
    """투표에서 의견 군집과 노드별 브리징 점수를 계산한다.

    min_votes보다 적게 투표한 참여자는 군집에 넣지 않는다(Polis도 최소 투표 수
    기준을 둔다). 이들의 투표는 전체 집계(seen/agree/disagree)에는 들어간다.
    """
    matrix = VoteMatrix.from_votes(votes, nodes)
    eligible = [i for i in range(len(matrix.participants)) if matrix.vote_count(i) >= min_votes]
    unclustered = [matrix.participants[i] for i in range(len(matrix.participants)) if i not in eligible]
    sub = VoteMatrix(
        [matrix.participants[i] for i in eligible], matrix.nodes, [matrix.rows[i] for i in eligible]
    )
    proj = pca_project(sub)
    projection = dict(zip(sub.participants, proj))

    labels: List[int]
    best_k, best_s = 1, -1.0
    if len(proj) >= 3:
        candidates = [fixed_k] if fixed_k else list(range(2, min(max_k, len(proj) - 1) + 1))
        best_labels = None
        for k in candidates:
            lab = kmeans(proj, k)
            s = silhouette(proj, lab)
            if best_labels is None or s > best_s + 1e-12:
                best_k, best_s, best_labels = k, s, lab
        labels = best_labels if best_labels is not None else [0] * len(proj)
    else:
        labels = [0] * len(proj)

    # 군집 번호를 크기 순 이름(g1, g2, ...)으로 바꾼다
    order = sorted(set(labels), key=lambda c: (-labels.count(c), c))
    rename = {c: f"g{i + 1}" for i, c in enumerate(order)}
    groups: Dict[str, List[str]] = {rename[c]: [] for c in order}
    member_of: Dict[str, str] = {}
    for p, c in zip(sub.participants, labels):
        groups[rename[c]].append(p)
        member_of[p] = rename[c]

    result = BridgingResult(method, len(groups), best_s, groups, projection, unclustered)
    for j, node in enumerate(matrix.nodes):
        by_group: Dict[str, Dict[str, float]] = {}
        for gid, members in groups.items():
            A = D = P = 0
            for p in members:
                v = votes[p].get(node)
                if v == 1:
                    A += 1
                elif v == -1:
                    D += 1
                elif v == 0:
                    P += 1
            S = A + D + P
            by_group[gid] = {"A": A, "D": D, "P": P, "S": S, "p_agree": (A + 1) / (S + 2)}
        probs = [g["p_agree"] for g in by_group.values()]
        col = [r[j] for r in matrix.rows if r[j] is not None]
        result.nodes[node] = NodeStats(
            node=node,
            by_group=by_group,
            consensus=group_aware_consensus(probs, method),
            spread=(max(probs) - min(probs)) if probs else 0.0,
            seen=len(col),
            agree=sum(1 for v in col if v == 1),
            disagree=sum(1 for v in col if v == -1),
        )
    return result
