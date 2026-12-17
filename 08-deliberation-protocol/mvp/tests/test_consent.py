import unittest

from delib.consent import ADOPTED, CONSENT, REACT, Process, ProtocolError, replay

F = "fac"


def to_consent(min_consents=1):
    p = Process.open("p1", "토요일 오후에 공용 공간을 연다.", F, min_consents, at="2026-01-01T09:00:00+09:00")
    q = p.ask("u1", "몇 시까지 여나요?")
    p.answer(F, q.id, "오후 6시까지입니다.")
    p.advance(F)
    p.react("u2", "청소 당번이 정해져야 합니다.")
    p.revise(F, "토요일 오후 6시까지 공용 공간을 열고, 청소 당번을 돌아가며 맡는다.", "청소 당번 반영")
    p.advance(F)
    return p


class ConsentTest(unittest.TestCase):
    def test_happy_path(self):
        p = to_consent(min_consents=2)
        self.assertEqual(p.state, CONSENT)
        self.assertEqual(p.version, 2)
        p.consent("u1")
        p.consent("u2")
        d = p.decide(F, "2026-04-01", at="2026-01-05T10:00:00+09:00")
        self.assertEqual(p.state, ADOPTED)
        self.assertEqual(d["version"], 2)
        self.assertEqual(d["consents"], 2)
        self.assertTrue(p.verify_log())

    def test_round1_questions_only(self):
        p = Process.open("p1", "제안", F)
        with self.assertRaises(ProtocolError):
            p.ask("u1", "이 제안은 좋습니다.")
        with self.assertRaises(ProtocolError):
            p.react("u1", "반응은 라운드 2에서")
        q = p.ask("u1", "반대하는 사람은 안전을 무시하는 건가요?")
        with self.assertRaises(ProtocolError):
            p.advance(F)  # 열린 질문
        with self.assertRaises(ProtocolError):
            p.rule_out_of_scope("u2", q.id, "진행자 아님")
        p.rule_out_of_scope(F, q.id, "질문 형식의 주장")
        self.assertEqual(p.advance(F), REACT)

    def test_objection_needs_harm_reason(self):
        p = to_consent()
        for weak in ("", "싫어요", "   반대   "):
            with self.assertRaises(ProtocolError):
                p.object("u3", weak)
        o = p.object("u3", "청소 당번이 없는 주에는 다음 이용자가 쓰레기를 떠안게 됩니다.")
        self.assertEqual(o.status, "open")

    def test_open_objection_blocks_decision(self):
        p = to_consent()
        p.consent("u1")
        o = p.object("u3", "청소 당번이 없는 주에는 다음 이용자가 쓰레기를 떠안게 됩니다.")
        with self.assertRaises(ProtocolError):
            p.decide(F, "2099-01-01")
        with self.assertRaises(ProtocolError):
            p.withdraw_objection("u1", o.id, "남이 철회 불가")
        with self.assertRaises(ProtocolError):
            p.consent("u3")  # 자기 이의를 두고 동의 불가
        p.withdraw_objection("u3", o.id, "당번표가 공지되어 괜찮습니다.")
        p.decide(F, "2099-01-01")
        self.assertEqual(p.objections[o.id].status, "withdrawn")
        self.assertEqual(p.objections[o.id].resolution, "당번표가 공지되어 괜찮습니다.")

    def test_revision_resets_consent(self):
        p = to_consent()
        p.consent("u1")
        p.object("u3", "청소 당번이 없는 주에는 다음 이용자가 쓰레기를 떠안게 됩니다.")
        p.return_to_react(F, "이의 반영")
        p.revise(F, "토요일 오후 6시까지 열고, 당번표를 매주 공지한다.", "당번표 공지")
        p.advance(F)
        self.assertEqual(p.version, 3)
        self.assertEqual(p.consents.get(3, []), [])
        self.assertEqual(p.objections["o1"].status, "superseded")
        with self.assertRaises(ProtocolError):
            p.decide(F, "2099-01-01")  # v3 동의 0건
        p.consent("u1")
        p.decide(F, "2099-01-01")

    def test_objecting_withdraws_own_consent(self):
        p = to_consent()
        p.consent("u1")
        p.object("u1", "생각해 보니 이웃 소음 문제가 남아 있어 피해가 생깁니다.")
        self.assertEqual(p.consents[p.version], [])

    def test_review_date_rules_and_facilitator(self):
        p = to_consent()
        p.consent("u1")
        with self.assertRaises(ProtocolError):
            p.decide("u1", "2099-01-01")
        with self.assertRaises(ProtocolError):
            p.decide(F, "")
        with self.assertRaises(ProtocolError):
            p.decide(F, "2026-01-01", at="2026-01-05T10:00:00+09:00")
        with self.assertRaises(ProtocolError):
            p.decide(F, "내년 봄")

    def test_hash_chain_detects_edit(self):
        p = to_consent()
        p.consent("u1")
        self.assertTrue(p.verify_log())
        p.log[2]["payload"]["text"] = "고쳐 쓴 질문?"
        self.assertFalse(p.verify_log())

    def test_wrong_stage_actions(self):
        p = Process.open("p1", "제안", F)
        with self.assertRaises(ProtocolError):
            p.consent("u1")
        with self.assertRaises(ProtocolError):
            p.decide(F, "2099-01-01")
        p.withdraw(F, "주제가 사라짐")
        with self.assertRaises(ProtocolError):
            p.advance(F)

    def test_replay_script(self):
        p = replay({
            "open": {"proposal_id": "p", "text": "제안", "facilitator": F},
            "steps": [
                {"op": "advance", "actor": F},
                {"op": "react", "actor": "u", "text": "좋아요", "assumptions": ["s1"]},
                {"op": "advance", "actor": F},
                {"op": "consent", "actor": "u"},
                {"op": "decide", "actor": F, "review_date": "2099-12-31"},
            ],
        })
        self.assertEqual(p.state, ADOPTED)
        self.assertEqual(p.reactions[0]["assumptions"], ["s1"])
        with self.assertRaises(ProtocolError):
            replay({"open": {"proposal_id": "p", "text": "x", "facilitator": F},
                    "steps": [{"op": "delete_log"}]})


if __name__ == "__main__":
    unittest.main()
