import copy
import json
import unittest
from fractions import Fraction
from pathlib import Path

from claimdb import checks, core, export

CLAIMS = core.load_claims()


def by_id(claims, cid):
    return next(c for c in claims if c["claim_id"] == cid)


class PilotTest(unittest.TestCase):
    def test_pilot_is_consistent(self):
        core.validate(CLAIMS)
        report = core.evaluate(CLAIMS)
        self.assertEqual([r["claim_id"] for r in report if not r["consistent"]], [])

    def test_pb_star_matches_fiscal_model_table(self):
        # korea-fiscal-model proposal.md 본문의 검산 값: −0.516, 0.000, +0.703, +0.874
        cases = [("2.89", "4.00", "48.3", -0.516), ("3.50", "3.50", "48.3", 0.0),
                 ("4.50", "3.00", "48.3", 0.703), ("4.50", "3.00", "60", 0.874)]
        for r, g, b, want in cases:
            got = checks.pb_star_pct(Fraction(r), Fraction(g), Fraction(b))
            self.assertAlmostEqual(float(got), want, places=3)

    def test_stationary_residual_is_exactly_zero(self):
        for r, g, b in [("1", "7", "120"), ("9.75", "-2.5", "33.3")]:
            self.assertEqual(checks.stationary_residual(Fraction(r), Fraction(g), Fraction(b)), 0)


class GuardTest(unittest.TestCase):
    def setUp(self):
        self.claims = copy.deepcopy(CLAIMS)

    def test_changed_input_without_new_hash_blocks_status(self):
        c = by_id(self.claims, "KFM-PB-STRESS")
        c["checks"][0]["inputs"]["r_pct"] = "5.00"
        row = next(r for r in core.evaluate(self.claims) if r["claim_id"] == "KFM-PB-STRESS")
        self.assertEqual(row["checks"][0]["result"], "input_changed")
        self.assertFalse(row["consistent"])

    def test_wrong_number_cannot_stay_supported(self):
        c = by_id(self.claims, "KFM-SPEND-2027")
        c["checks"][0]["expected"] = "13.8"
        row = next(r for r in core.evaluate(self.claims) if r["claim_id"] == "KFM-SPEND-2027")
        self.assertEqual(row["checks"][0]["result"], "fail")
        self.assertFalse(row["consistent"])
        c["status"] = "contradicted"
        row = next(r for r in core.evaluate(self.claims) if r["claim_id"] == "KFM-SPEND-2027")
        self.assertTrue(row["consistent"])

    def test_unchecked_source_cannot_be_supported(self):
        c = by_id(self.claims, "KFM-PB-BASE")
        c["status"] = "supported"
        row = next(r for r in core.evaluate(self.claims) if r["claim_id"] == "KFM-PB-BASE")
        self.assertFalse(row["consistent"])

    def test_missing_qualifier_is_rejected(self):
        by_id(self.claims, "KFM-DEBT-2027")["qualifiers"]["unit"] = ""
        with self.assertRaises(core.ClaimError):
            core.validate(self.claims)

    def test_dangling_reference_is_rejected(self):
        by_id(self.claims, "KFM-PB-BASE")["premises"][0]["ref"] = "KFM-NOPE"
        with self.assertRaises(core.ClaimError):
            core.validate(self.claims)

    def test_lean_sorry_is_rejected(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            Path(d, "x.lean").write_text("theorem t : 1 = 1 := by sorry\n", encoding="utf-8")
            res = core.run_lean_check({"file": "x.lean", "theorem": "t"}, d, False)
            self.assertEqual(res["result"], "fail")


class GraphTest(unittest.TestCase):
    def test_debt_change_reaches_dependent_claims(self):
        got = core.affected(CLAIMS, ["KFM-DEBT-2027"])
        self.assertIn("KFM-BALANCE-2027", got)  # 2단계 의존: 채무 → GDP → 관리재정수지
        self.assertIn("KFM-PB-BASE", got)
        self.assertNotIn("KFM-NPS-RATE-PATH", got)


class ExportTest(unittest.TestCase):
    def test_only_adjudicated_claims_are_exported(self):
        reviews, skipped = export.export(CLAIMS, "2026-12-17")
        exported = {r["identifier"] for r in reviews}
        self.assertNotIn("KFM-PB-BASE", exported)
        self.assertIn("KFM-PB-BASE", skipped)
        for r in reviews:
            self.assertEqual(r["@type"], "ClaimReview")
            rating = r["reviewRating"]
            self.assertTrue(rating["worstRating"] <= rating["ratingValue"] <= rating["bestRating"])
            self.assertTrue(rating["alternateName"])
        json.dumps(reviews, ensure_ascii=False)


if __name__ == "__main__":
    unittest.main()
