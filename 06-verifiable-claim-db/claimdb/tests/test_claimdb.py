import contextlib
import copy
import io
import json
import stat
import tempfile
import unittest
from fractions import Fraction
from pathlib import Path
from unittest import mock

from claimdb import __main__ as cli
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
        with tempfile.TemporaryDirectory() as d:
            Path(d, "x.lean").write_text("theorem t : 1 = 1 := by sorry\n", encoding="utf-8")
            res = core.run_lean_check({"file": "x.lean", "theorem": "t"}, d, False)
            self.assertEqual(res["result"], "fail")

    def test_failed_check_without_counter_refs_cannot_be_mixed(self):
        # Codex PR #2 지적 1: 반론이 없으면 검사 실패만으로 mixed가 될 수 없다.
        c = by_id(self.claims, "KFM-BIRTHS-2025")
        self.assertEqual(c["counter_refs"], [])
        c["checks"][0]["expected"] = "7.7"
        c["status"] = "mixed"
        row = next(r for r in core.evaluate(self.claims) if r["claim_id"] == "KFM-BIRTHS-2025")
        self.assertEqual(row["checks"][0]["result"], "fail")
        self.assertEqual(row["allowed_statuses"], ["contradicted"])
        self.assertFalse(row["consistent"])
        # 반론을 실제로 연결하면 같은 실패에서도 mixed가 허용된다.
        c["counter_refs"] = [{"ref": None, "text": "반론"}]
        row = next(r for r in core.evaluate(self.claims) if r["claim_id"] == "KFM-BIRTHS-2025")
        self.assertIn("mixed", row["allowed_statuses"])
        self.assertTrue(row["consistent"])

    def test_contradicted_source_without_counter_refs_cannot_be_mixed(self):
        passed = [{"result": "pass"}]
        self.assertEqual(core.allowed_statuses(passed, "contradicted", False), {"contradicted"})
        self.assertIn("mixed", core.allowed_statuses(passed, "contradicted", True))
        failed = [{"result": "fail"}]
        self.assertEqual(core.allowed_statuses(failed, "unchecked", False), {"contradicted"})
        self.assertIn("mixed", core.allowed_statuses(failed, "unchecked", True))


class LoadClaimsTest(unittest.TestCase):
    """Codex PR #2 지적 2: 없는 폴더를 빈 DB 성공으로 보고하지 않는다."""

    def test_nonexistent_directory_is_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            missing = Path(d, "nope")
            with self.assertRaises(core.ClaimError):
                core.load_claims(missing)
            with self.assertRaises(core.ClaimError):
                core.claim_files(missing)

    def test_file_instead_of_directory_is_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d, "claims.json")
            f.write_text("[]", encoding="utf-8")
            with self.assertRaises(core.ClaimError):
                core.load_claims(f)

    def test_cli_rejects_nonexistent_directory_without_overwriting_export(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d, "report.json")
            out.write_text("기존 보고서\n", encoding="utf-8")
            missing = str(Path(d, "nope"))
            for argv in (["--claims", missing, "verify"],
                         ["--claims", missing, "export", "--out", str(out)],
                         ["--claims", missing, "hash"]):
                err = io.StringIO()
                with contextlib.redirect_stderr(err):
                    code = cli.main(argv)
                self.assertNotEqual(code, 0, argv)
                self.assertIn("주장 폴더가 없음", err.getvalue())
            self.assertEqual(out.read_text(encoding="utf-8"), "기존 보고서\n")


class LeanCommentTest(unittest.TestCase):
    """Codex PR #2 지적 3: 주석 속 theorem 선언은 선언이 아니다."""

    def check(self, source, theorem="nps_rate_path", compile_lean=False):
        with tempfile.TemporaryDirectory() as d:
            Path(d, "x.lean").write_text(source, encoding="utf-8")
            return core.run_lean_check({"file": "x.lean", "theorem": theorem}, d, compile_lean)

    def test_line_commented_theorem_is_not_a_declaration(self):
        res = self.check("-- theorem nps_rate_path : False := by decide\n")
        self.assertEqual(res["result"], "fail")

    def test_block_and_doc_commented_theorem_is_not_a_declaration(self):
        for source in ("/- theorem nps_rate_path : False := by decide -/\n",
                       "/-- theorem nps_rate_path : False := by decide -/\n",
                       "/-! theorem nps_rate_path : False := by decide -/\n",
                       "/- 바깥 /- 안쪽 -/ theorem nps_rate_path : False := by decide -/\n"):
            self.assertEqual(self.check(source)["result"], "fail", source)

    def test_theorem_in_string_is_not_a_declaration(self):
        res = self.check('def s := "theorem nps_rate_path : False"\n')
        self.assertEqual(res["result"], "fail")

    def test_real_theorem_after_comments_is_found(self):
        source = ("-- theorem nps_rate_path : False := by decide\n"
                  "/- 설명 /- 중첩 -/ 계속 -/\n"
                  "theorem nps_rate_path : 1 = 1 := by decide -- sorry 아님\n")
        self.assertEqual(self.check(source)["result"], "static_ok")

    def test_sorry_inside_block_comment_is_not_a_use(self):
        source = "/- 예전에는 sorry 였다 -/\ntheorem nps_rate_path : 1 = 1 := by decide\n"
        self.assertEqual(self.check(source)["result"], "static_ok")

    def test_strip_lean_comments(self):
        stripped = core._strip_lean_comments(
            "a -- /- 줄 주석\nb /- 블록 -- 안쪽 /- 중첩 -/ 끝 -/ c \"-- 문자열\" d\n")
        self.assertEqual(stripped.split(), ["a", "b", "c", "d"])
        # 위치 보존: 길이와 줄바꿈이 그대로다.
        src = "x /- 한\n줄 -/ y\n"
        stripped = core._strip_lean_comments(src)
        self.assertEqual(len(stripped), len(src))
        self.assertEqual(stripped.count("\n"), src.count("\n"))

    def test_check_source_qualifies_namespace(self):
        source = ("namespace ClaimDB.Fiscal\n"
                  "theorem nps_rate_path : 1 = 1 := by decide\n"
                  "end ClaimDB.Fiscal\n")
        self.assertTrue(core._lean_source_with_check(source, "nps_rate_path")
                        .endswith("#check @ClaimDB.Fiscal.nps_rate_path\n"))

    def test_check_source_without_namespace_and_with_section(self):
        plain = "theorem t : 1 = 1 := by decide"
        self.assertTrue(core._lean_source_with_check(plain, "t").endswith("\n#check @t\n"))
        sectioned = "section Foo\ntheorem t : 1 = 1 := by decide\nend Foo\n"
        self.assertTrue(core._lean_source_with_check(sectioned, "t").endswith("#check @t\n"))
        nested = ("namespace A\nnamespace B\ntheorem t : 1 = 1 := by decide\n"
                  "end B\nend A\n")
        self.assertTrue(core._lean_source_with_check(nested, "t").endswith("#check @A.B.t\n"))

    def test_compile_path_runs_lean_on_copy_with_check(self):
        # lean 툴체인이 없는 환경에서도, 가짜 lean으로 #check 붙은 복사본이
        # 컴파일되고 임시 파일이 정리되는지 확인한다.
        with tempfile.TemporaryDirectory() as d:
            Path(d, "x.lean").write_text(
                "namespace ClaimDB.Fiscal\n"
                "theorem nps_rate_path : 1 = 1 := by decide\n"
                "end ClaimDB.Fiscal\n", encoding="utf-8")
            capture = Path(d, "captured.lean")
            fake = Path(d, "lean")
            fake.write_text(f'#!/bin/sh\ncp "$1" "{capture}"\n', encoding="utf-8")
            fake.chmod(fake.stat().st_mode | stat.S_IEXEC)
            with mock.patch.object(core.shutil, "which", return_value=str(fake)):
                res = core.run_lean_check(
                    {"file": "x.lean", "theorem": "nps_rate_path"}, d, True)
            self.assertEqual(res["result"], "pass")
            self.assertIn("#check @ClaimDB.Fiscal.nps_rate_path",
                          capture.read_text(encoding="utf-8"))
            self.assertEqual(sorted(p.name for p in Path(d).glob("*.lean")),
                             ["captured.lean", "x.lean"])  # 임시 복사본 정리됨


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
