"""reprokit 테스트. `python -m pytest tests` 또는 `python -m unittest discover tests`."""

import io
import json
import math
import os
import shutil
import sys
import tempfile
import unittest
from contextlib import redirect_stdout

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)

from reprokit import cli  # noqa: E402
from reprokit.diff import compare_values, diff_csv  # noqa: E402
from reprokit.report import render_html  # noqa: E402
from reprokit.runner import netns_available  # noqa: E402
from reprokit.spec import SpecError, _mini_yaml, load_yaml, parse_spec  # noqa: E402
from reprokit.static import check_lockfile, check_paths  # noqa: E402

DEMO = os.path.join(ROOT, "examples", "demo-paper")


def audit(repo, *extra):
    out = tempfile.mkdtemp(prefix="rk-out-")
    buf = io.StringIO()
    with redirect_stdout(buf):
        code = cli.main(["audit", repo, "--out", out, *extra])
    with open(os.path.join(out, "scorecard.json"), encoding="utf-8") as fh:
        card = json.load(fh)
    with open(os.path.join(out, "diff-report.html"), encoding="utf-8") as fh:
        page = fh.read()
    shutil.rmtree(out)
    return code, card, page


def codes(card):
    return {c["code"] for c in card["causes"]}


class Sandbox(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="rk-test-")
        self.repo = os.path.join(self.tmp, "paper")
        shutil.copytree(DEMO, self.repo, ignore=shutil.ignore_patterns("results"))

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def write(self, rel, text):
        path = os.path.join(self.repo, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(text)

    def edit_spec(self, **changes):
        with open(os.path.join(self.repo, "repro.yaml"), encoding="utf-8") as fh:
            data = load_yaml(fh.read())
        data.update(changes)
        self.write("repro.yaml", json.dumps(data))  # JSON은 YAML의 부분집합


class SpecTests(unittest.TestCase):
    def test_mini_yaml_matches_pyyaml_on_demo_spec(self):
        with open(os.path.join(DEMO, "repro.yaml"), encoding="utf-8") as fh:
            text = fh.read()
        try:
            import yaml
        except ImportError:
            self.skipTest("PyYAML 없음")
        self.assertEqual(_mini_yaml(text), yaml.safe_load(text))

    def test_mini_yaml_nested_and_flow(self):
        text = "a: 1\nb:\n  c: [x, 'y z', 3.5]\n  d: {k: v}\nlist:\n  - name: one\n    v: 2\n  - two\n"
        self.assertEqual(_mini_yaml(text), {"a": 1, "b": {"c": ["x", "y z", 3.5], "d": {"k": "v"}},
                                            "list": [{"name": "one", "v": 2}, "two"]})

    def test_rejects_paths_outside_repo(self):
        for bad in ("/etc/passwd", "../secret.json"):
            with self.assertRaises(SpecError):
                parse_spec({"entrypoint": "python3 run.py", "outputs": [{"path": bad}]})

    def test_requires_entrypoint_and_smoke_block(self):
        with self.assertRaises(SpecError):
            parse_spec({"seed": 1})
        with self.assertRaises(SpecError):
            parse_spec({"entrypoint": "x"}, smoke=True)

    def test_smoke_block_overrides(self):
        spec = parse_spec({"entrypoint": "python3 full.py", "timeout_sec": 900,
                           "smoke": {"entrypoint": "python3 full.py --sample", "timeout_sec": 60}}, smoke=True)
        self.assertEqual(spec.entrypoint, ["python3", "full.py", "--sample"])
        self.assertEqual(spec.timeout_sec, 60)


class DiffTests(unittest.TestCase):
    def test_tolerance_absolute_or_relative(self):
        self.assertTrue(compare_values("a", 1.0, 1.0 + 5e-5, 1e-4, 0).ok)
        self.assertFalse(compare_values("a", 1.0, 1.0 + 5e-4, 1e-4, 0).ok)
        self.assertTrue(compare_values("a", 1e6, 1e6 + 5, 0, 1e-5).ok)
        self.assertTrue(compare_values("a", "nan", float("nan"), 0, 0).ok)
        self.assertFalse(compare_values("a", "abc", "abd", 1, 1).ok)
        item = compare_values("a", 0, 1e-3, 1e-6, 1e-6)
        self.assertFalse(item.ok)
        self.assertTrue(math.isinf(item.rel_err))

    def test_csv_row_count_mismatch(self):
        tmp = tempfile.mkdtemp()
        try:
            a, b = os.path.join(tmp, "a.csv"), os.path.join(tmp, "b.csv")
            with open(a, "w") as fh:
                fh.write("k,v\nx,1\ny,2\n")
            with open(b, "w") as fh:
                fh.write("k,v\nx,1\n")
            result = diff_csv(a, b, "t.csv", 1e-9, 1e-9)
            self.assertEqual(result.status, "drift")
        finally:
            shutil.rmtree(tmp)


class AuditTests(Sandbox):
    def test_demo_passes(self):
        code, card, _ = audit(self.repo)
        self.assertEqual(code, 0)
        self.assertEqual(card["grade"], "Pass")
        self.assertEqual(card["acm_level"], "results_matched")
        self.assertEqual(card["checks"]["numeric_diff"]["matched"], card["checks"]["numeric_diff"]["total"])
        self.assertEqual(card["acm_alignment"]["results_reproduced"], "candidate")

    def test_numeric_drift_beyond_tolerance(self):
        path = os.path.join(self.repo, "reference", "metrics.json")
        data = json.load(open(path))
        data["slope"] += 1e-3
        json.dump(data, open(path, "w"))
        code, card, page = audit(self.repo)
        self.assertEqual(card["grade"], "Partial")
        self.assertEqual(card["acm_level"], "functional_pass")
        self.assertIn("E_NUMERIC_DRIFT", codes(card))
        self.assertIn("$.slope", page)
        self.assertEqual(code, 1)

    def test_drift_within_cli_tolerance(self):
        path = os.path.join(self.repo, "reference", "metrics.json")
        data = json.load(open(path))
        data["slope"] += 5e-5
        json.dump(data, open(path, "w"))
        _, strict, _ = audit(self.repo)
        _, loose, _ = audit(self.repo, "--tolerance", "1e-4")
        self.assertIn("E_NUMERIC_DRIFT", codes(strict))
        self.assertEqual(loose["grade"], "Pass")

    def test_data_checksum_mismatch(self):
        with open(os.path.join(self.repo, "data", "input.csv"), "a") as fh:
            fh.write("99,99\n")
        _, card, _ = audit(self.repo)
        self.assertIn("E_DATA_CHECKSUM", codes(card))
        self.assertEqual(card["checks"]["data_checksums"], "fail")

    def test_hardcoded_absolute_path(self):
        self.write("helper.py", 'DATA = "/home/alice/thesis/data.csv"\nWIN = "C:\\\\Users\\\\bob\\\\x.csv"\n')
        finding = check_paths(self.repo)
        self.assertEqual(finding.status, "fail")
        self.assertEqual(len(finding.details), 2)
        _, card, _ = audit(self.repo)
        self.assertIn("E_HARDCODED_PATH", codes(card))
        self.assertEqual(card["grade"], "Partial")  # 결과는 맞아도 정적 실패가 있으면 Pass가 아님

    def test_missing_manifest_is_static_only(self):
        os.remove(os.path.join(self.repo, "repro.yaml"))
        code, card, _ = audit(self.repo)
        self.assertEqual(card["acm_level"], "not_evaluated")
        self.assertEqual(card["grade"], "Fail")
        self.assertIn("E_MANIFEST_MISSING", codes(card))
        self.assertIsNone(card["run"])
        self.assertEqual(code, 2)

    def test_nonzero_exit(self):
        self.write("run.py", "import sys\nsys.exit(3)\n")
        _, card, _ = audit(self.repo)
        self.assertEqual(card["acm_level"], "fail")
        self.assertIn("E_RUN_EXIT", codes(card))
        self.assertIn("E_OUTPUT_MISSING", codes(card))

    def test_timeout(self):
        self.write("run.py", "import time\ntime.sleep(30)\n")
        _, card, _ = audit(self.repo, "--timeout", "1")
        self.assertIn("E_TIMEOUT", codes(card))
        self.assertEqual(card["grade"], "Fail")

    def test_missing_toolchain(self):
        self.edit_spec(entrypoint="lake env lean Main.lean", toolchain=["lake-not-installed-xyz"])
        _, card, _ = audit(self.repo)
        self.assertIn("E_TOOLCHAIN_MISSING", codes(card))
        self.assertEqual(card["grade"], "Fail")

    def test_nondeterministic_outputs_flagged(self):
        self.write("run.py", "import os, pathlib\np = pathlib.Path('results'); p.mkdir(exist_ok=True)\n"
                             "(p / 'metrics.json').write_text('{\"r\": %d}' % int.from_bytes(os.urandom(4), 'big'))\n"
                             "(p / 'table.csv').write_text('quantity,estimate\\n')\n")
        _, card, _ = audit(self.repo, "--runs", "2")
        self.assertIn("W_NONDETERMINISTIC", codes(card))

    def test_clean_env_hides_host_variables(self):
        os.environ["REPROKIT_TEST_SECRET"] = "leak"
        try:
            self.write("run.py", "import os, pathlib, json\np = pathlib.Path('results'); p.mkdir(exist_ok=True)\n"
                                 "(p / 'metrics.json').write_text(json.dumps({'secret': os.environ.get('REPROKIT_TEST_SECRET'),"
                                 " 'hashseed': os.environ.get('PYTHONHASHSEED'), 'tz': os.environ.get('TZ')}))\n")
            self.write("reference/metrics.json", json.dumps({"secret": None, "hashseed": "42", "tz": "UTC"}))
            self.edit_spec(outputs=[{"path": "results/metrics.json", "reference": "reference/metrics.json"}], runs=1)
            _, card, _ = audit(self.repo)
            self.assertEqual(card["acm_level"], "results_matched", card["outputs"])
        finally:
            del os.environ["REPROKIT_TEST_SECRET"]

    @unittest.skipUnless(netns_available(), "네트워크 이름공간을 만들 수 없는 환경")
    def test_network_is_cut(self):
        self.write("run.py", "import socket, pathlib, json\np = pathlib.Path('results'); p.mkdir(exist_ok=True)\n"
                             "s = socket.socket(); s.settimeout(2)\n"
                             "ok = s.connect_ex(('1.1.1.1', 443)) == 0\n"
                             "(p / 'metrics.json').write_text(json.dumps({'online': ok}))\n")
        self.write("reference/metrics.json", json.dumps({"online": False}))
        self.edit_spec(outputs=[{"path": "results/metrics.json", "reference": "reference/metrics.json"}], runs=1)
        _, card, _ = audit(self.repo)
        self.assertTrue(card["checks"]["network_isolated"])
        self.assertEqual(card["acm_level"], "results_matched", card["outputs"])

    def test_report_escapes_html(self):
        card = {"target": "<script>x</script>", "spec": None, "generated_at": "t", "tool": "t", "grade": "Fail",
                "acm_level": "fail", "acm_alignment": {"note": "n"}, "checks": {}, "causes": [],
                "findings": [{"check": "c", "status": "fail", "message": "<img src=x onerror=1>"}],
                "outputs": [], "run": None, "duration_sec": 0}
        page = render_html(card, "<b>out</b>", "")
        self.assertNotIn("<script>x</script>", page)
        self.assertNotIn("<img src=x", page)
        self.assertIn("&lt;script&gt;", page)


class LockfileTests(unittest.TestCase):
    def test_lean_repo_without_toolchain_pin(self):
        tmp = tempfile.mkdtemp()
        try:
            with open(os.path.join(tmp, "Main.lean"), "w") as fh:
                fh.write("theorem t : 1 = 1 := rfl\n")
            finding = check_lockfile(tmp, None)
            self.assertEqual(finding.status, "fail")
            self.assertTrue(any("lean-toolchain" in d for d in finding.details))
            for name, text in (("lean-toolchain", "leanprover/lean4:v4.15.0\n"), ("lake-manifest.json", "{}")):
                with open(os.path.join(tmp, name), "w") as fh:
                    fh.write(text)
            self.assertEqual(check_lockfile(tmp, None).status, "pass")
        finally:
            shutil.rmtree(tmp)

    def test_unpinned_requirements_warn(self):
        tmp = tempfile.mkdtemp()
        try:
            with open(os.path.join(tmp, "requirements.txt"), "w") as fh:
                fh.write("numpy\npandas==2.2.3\n")
            finding = check_lockfile(tmp, None)
            self.assertEqual(finding.status, "fail")  # 고정된 잠금이 하나도 없음
            self.assertTrue(any("numpy" in d for d in finding.details))
        finally:
            shutil.rmtree(tmp)


if __name__ == "__main__":
    unittest.main()
