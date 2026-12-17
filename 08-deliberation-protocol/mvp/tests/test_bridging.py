import unittest

from delib.bridging import (BridgingError, VoteMatrix, analyze, group_aware_consensus, kmeans,
                            pca_project, silhouette)


def two_camps(n=8):
    """두 진영: s1, s2는 갈리고 bridge는 모두 동의, wedge는 한쪽만 압도적 동의."""
    votes = {}
    for i in range(n):
        votes[f"a{i}"] = {"s1": 1, "s2": -1, "bridge": 1, "wedge": 1}
        votes[f"b{i}"] = {"s1": -1, "s2": 1, "bridge": 1, "wedge": -1}
    return votes


class BridgingTest(unittest.TestCase):
    def test_finds_two_camps(self):
        r = analyze(two_camps())
        self.assertEqual(r.k, 2)
        members = sorted(sorted(m) for m in r.groups.values())
        self.assertEqual(members[0], [f"a{i}" for i in range(8)])
        self.assertEqual(members[1], [f"b{i}" for i in range(8)])
        self.assertGreater(r.silhouette, 0.9)

    def test_polis_formula_product(self):
        """Polis conversation.clj: 군집별 (A+1)/(S+2)를 곱한다. S에는 보류가 들어간다."""
        votes = two_camps(4)
        votes["a0"]["bridge"] = 0  # 보류
        r = analyze(votes)
        s = r.nodes["bridge"]
        expected = 1.0
        for g in s.by_group.values():
            self.assertEqual(g["S"], g["A"] + g["D"] + g["P"])
            expected *= (g["A"] + 1) / (g["S"] + 2)
        self.assertAlmostEqual(s.consensus, expected)
        a_group = next(g for g in s.by_group.values() if g["P"] == 1)
        self.assertEqual((a_group["A"], a_group["S"]), (3, 4))
        self.assertAlmostEqual(a_group["p_agree"], 4 / 6)

    def test_bridge_beats_wedge(self):
        r = analyze(two_camps())
        ranked = [s.node for s in r.ranked()]
        self.assertEqual(ranked[0], "bridge")
        self.assertIn("bridge", [s.node for s in r.bridging_nodes()])
        self.assertNotIn("wedge", [s.node for s in r.bridging_nodes()])
        self.assertIn("wedge", [s.node for s in r.divisive_nodes()])

    def test_majority_only_node_is_not_consensus(self):
        """다수 군집이 압도적으로 찬성해도 소수 군집이 반대하면 합의가 아니다."""
        votes = {}
        for i in range(12):
            votes[f"m{i}"] = {"x": 1, "y": 1, "z": -1, "maj": 1}
        for i in range(4):
            votes[f"n{i}"] = {"x": -1, "y": -1, "z": 1, "maj": -1}
        r = analyze(votes, fixed_k=2)
        raw_agree = r.nodes["maj"].agree / r.nodes["maj"].seen
        self.assertEqual(raw_agree, 0.75)
        self.assertLess(r.nodes["maj"].consensus, 0.2)
        self.assertNotIn("maj", [s.node for s in r.bridging_nodes()])

    def test_min_variant(self):
        r_prod = analyze(two_camps(), method="product")
        r_min = analyze(two_camps(), method="min")
        for node in r_prod.nodes:
            self.assertLessEqual(r_prod.nodes[node].consensus, r_min.nodes[node].consensus + 1e-12)
        with self.assertRaises(BridgingError):
            group_aware_consensus([0.5], "mean")
        self.assertEqual(group_aware_consensus([0.5, 0.8], "min"), 0.5)
        self.assertAlmostEqual(group_aware_consensus([0.5, 0.8]), 0.4)

    def test_invalid_vote_rejected(self):
        with self.assertRaises(BridgingError):
            VoteMatrix.from_votes({"u": {"s": 2}})

    def test_low_vote_participants_unclustered_but_counted(self):
        votes = two_camps(4)
        votes["lurker"] = {"bridge": 1}
        r = analyze(votes, min_votes=3)
        self.assertEqual(r.unclustered, ["lurker"])
        self.assertEqual(r.nodes["bridge"].seen, 9)
        self.assertNotIn("lurker", sum(r.groups.values(), []))

    def test_tiny_input_single_group(self):
        r = analyze({"u1": {"s": 1, "t": 1, "v": 1}, "u2": {"s": -1, "t": 1, "v": 0}})
        self.assertEqual(r.k, 1)

    def test_deterministic(self):
        a = analyze(two_camps())
        b = analyze(two_camps())
        self.assertEqual(a.groups, b.groups)
        self.assertEqual(a.projection, b.projection)

    def test_pca_and_kmeans_helpers(self):
        m = VoteMatrix.from_votes(two_camps(3))
        proj = pca_project(m)
        self.assertEqual(len(proj), 6)
        labels = kmeans(proj, 2)
        self.assertEqual(len(set(labels)), 2)
        self.assertGreater(silhouette(proj, labels), 0.9)
        with self.assertRaises(BridgingError):
            kmeans(proj, 7)


if __name__ == "__main__":
    unittest.main()
