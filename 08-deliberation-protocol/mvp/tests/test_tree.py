import unittest

from delib.tree import MAX_TEXT, ClaimTree, Node, TreeError


def base():
    t = ClaimTree()
    t.add(Node("p", "proposal", "제안"))
    t.add(Node("pro1", "pro", "찬성 논거", parent_id="p"))
    t.add(Node("as1", "assumption", "전제", parent_id="pro1"))
    return t


class TreeTest(unittest.TestCase):
    def test_valid_tree(self):
        t = base()
        t.add(Node("con1", "con", "반박", parent_id="pro1", assumptions=["as1"],
                   evidence_url="https://example.org/x"))
        self.assertEqual(len(t), 4)
        self.assertEqual(t.depth("con1"), 2)
        self.assertEqual(t.linked_assumptions("pro1"), ["as1"])
        self.assertEqual(t.linked_assumptions("con1"), ["as1"])

    def test_text_limit(self):
        t = base()
        t.add(Node("ok", "pro", "가" * MAX_TEXT, parent_id="p"))
        with self.assertRaises(TreeError):
            t.add(Node("long", "pro", "가" * (MAX_TEXT + 1), parent_id="p"))
        with self.assertRaises(TreeError):
            t.add(Node("blank", "pro", "   ", parent_id="p"))

    def test_only_four_types(self):
        with self.assertRaises(TreeError):
            base().add(Node("c", "comment", "자유 댓글", parent_id="p"))

    def test_parent_rules(self):
        t = base()
        with self.assertRaises(TreeError):
            t.add(Node("p2", "proposal", "제안", parent_id="p"))
        with self.assertRaises(TreeError):
            t.add(Node("orphan", "pro", "부모 없음"))
        with self.assertRaises(TreeError):
            t.add(Node("x", "pro", "없는 부모", parent_id="nope"))
        with self.assertRaises(TreeError):
            t.add(Node("as2", "assumption", "전제 밑 전제", parent_id="as1"))
        t.add(Node("pro_as", "con", "전제 반박은 허용", parent_id="as1"))

    def test_duplicate_id(self):
        with self.assertRaises(TreeError):
            base().add(Node("p", "proposal", "다시"))

    def test_evidence_url(self):
        for bad in ("javascript:alert(1)", "ftp://x.org/a", "example.org", "https://"):
            with self.assertRaises(TreeError, msg=bad):
                base().add(Node("e", "pro", "근거", parent_id="p", evidence_url=bad))

    def test_assumption_refs(self):
        t = base()
        with self.assertRaises(TreeError):
            t.add(Node("r", "con", "x", parent_id="p", assumptions=["pro1"]))
        with self.assertRaises(TreeError):
            t.add(Node("r", "con", "x", parent_id="p", assumptions=["missing"]))
        with self.assertRaises(TreeError):
            t.add(Node("r", "con", "x", parent_id="p", assumptions=["as1", "as1"]))

    def test_from_list_any_order_and_roundtrip(self):
        items = [
            {"id": "c", "type": "con", "text": "c", "parent_id": "b", "assumptions": ["d"]},
            {"id": "d", "type": "assumption", "text": "d", "parent_id": "a"},
            {"id": "b", "type": "pro", "text": "b", "parent_id": "a"},
            {"id": "a", "type": "proposal", "text": "a"},
        ]
        t = ClaimTree.from_list(items)
        self.assertEqual(len(t), 4)
        again = ClaimTree.from_list(t.to_list())
        self.assertEqual(again.to_list(), t.to_list())

    def test_from_list_cycle_and_unknown_field(self):
        with self.assertRaises(TreeError):
            ClaimTree.from_list([
                {"id": "a", "type": "pro", "text": "a", "parent_id": "b"},
                {"id": "b", "type": "pro", "text": "b", "parent_id": "a"},
            ])
        with self.assertRaises(TreeError):
            ClaimTree.from_list([{"id": "a", "type": "proposal", "text": "a", "likes": 3}])
        with self.assertRaises(TreeError):
            ClaimTree.from_list([{"id": "a", "type": "proposal", "text": "a"}] * 2)


if __name__ == "__main__":
    unittest.main()
