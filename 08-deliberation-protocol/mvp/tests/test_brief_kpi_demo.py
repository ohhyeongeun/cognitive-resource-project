import json
import tempfile
import unittest
from pathlib import Path

from delib import brief, kpi
from delib.__main__ import DEMO, main, run
from delib.bridging import analyze
from delib.consent import replay
from delib.tree import ClaimTree, Node

DATA = json.loads(DEMO.read_text(encoding="utf-8"))


class BriefTest(unittest.TestCase):
    def setUp(self):
        t = ClaimTree()
        t.add(Node("p", "proposal", "<script>alert('x')</script> & 제안"))
        t.add(Node("s", "assumption", "전제 \"인용\"", parent_id="p",
                   evidence_url="https://example.org/a?b=1&c=\"2\""))
        t.add(Node("w", "pro", "갈리는 논거", parent_id="p"))
        votes = {}
        for i in range(6):
            votes[f"a{i}"] = {"p": 1, "s": 1, "w": 1}
            votes[f"b{i}"] = {"p": 1, "s": 1, "w": -1}
        self.tree, self.result = t, analyze(votes, fixed_k=2)

    def test_html_is_escaped_and_scriptless(self):
        b = brief.build("제목 <b>", self.tree, self.result)
        h = brief.to_html(b)
        self.assertNotIn("<script>", h)
        self.assertIn("&lt;script&gt;", h)
        self.assertIn("Content-Security-Policy", h)
        self.assertIn("default-src 'none'", h)
        self.assertIn("&quot;2&quot;", h)
        self.assertIn("제목 &lt;b&gt;", h)

    def test_sections_and_no_participant_ids(self):
        b = brief.build("t", self.tree, self.result)
        md = brief.to_markdown(b)
        self.assertIn("p", [r["id"] for r in b["top"]])
        self.assertEqual([r["id"] for r in b["assumptions"]], ["s"])
        self.assertEqual([r["id"] for r in b["unresolved"]], ["w"])
        for pid in ("a0", "b5"):
            self.assertNotIn(pid, md)
            self.assertNotIn(pid, brief.to_html(b))


class DemoTest(unittest.TestCase):
    def test_demo_kpis(self):
        with tempfile.TemporaryDirectory() as d:
            report = run(DATA, Path(d), "product", 0.6)
            md = (Path(d) / "brief.md").read_text(encoding="utf-8")
            self.assertTrue((Path(d) / "brief.html").exists())
        k = report["kpi"]
        self.assertGreater(k["cross_group_consensus_share"], 0)
        self.assertLess(k["cross_group_consensus_share"], 1)
        self.assertEqual(k["assumption_link_rate"], 1.0)
        self.assertTrue(k["gap_change"])
        self.assertTrue(all(v["change"] < 0 for v in k["gap_change"].values()))
        self.assertEqual(k["time_to_decision_days"], 7.0)
        self.assertIn("채택", md)
        self.assertIn("해시 사슬 온전", md)
        self.assertGreaterEqual(len(report["groups"]), 2)

    def test_demo_process_and_tree(self):
        tree = ClaimTree.from_list(DATA["nodes"])
        p = replay(DATA["process"])
        self.assertEqual(p.state, "ADOPTED")
        self.assertEqual(p.version, 3)
        for n in tree.nodes():
            self.assertLessEqual(len(n.text), 240)

    def test_assumption_link_rate_counts_evidence(self):
        t = ClaimTree()
        t.add(Node("p", "proposal", "x"))
        t.add(Node("a", "pro", "근거 있음", parent_id="p", evidence_url="https://example.org"))
        t.add(Node("b", "con", "아무것도 없음", parent_id="p"))
        self.assertEqual(kpi.assumption_link_rate(t), 0.5)

    def test_cli(self):
        with tempfile.TemporaryDirectory() as d:
            import contextlib
            import io
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                self.assertEqual(main(["demo", "--out", d, "--method", "min"]), 0)
            self.assertIn("cross_group_consensus_share", buf.getvalue())


if __name__ == "__main__":
    unittest.main()
