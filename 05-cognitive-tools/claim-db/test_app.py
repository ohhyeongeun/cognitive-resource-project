from copy import deepcopy
from fractions import Fraction
from http.client import HTTPConnection
import json
from pathlib import Path
import tempfile
import subprocess
import sys
import unittest

import app

BASE = Path(__file__).resolve().parent


class DataTests(unittest.TestCase):
    def setUp(self):
        self.rows = app.load_claims(BASE / "claims.json")

    def test_examples(self):
        self.assertEqual([c["verification"]["status"] for c in self.rows],
                         ["match", "mismatch", "not_applicable"])
        self.assertEqual(self.rows[1]["verification"]["observed"], "4")

    def test_exact_ratio_and_tolerance(self):
        claim = deepcopy(self.rows[0])
        claim["calculation"].update(values=["1", "3"], reported="33.33", tolerance="0.01")
        self.assertEqual(app.verify(claim)["observedExact"], "100/3")
        self.assertEqual(app.verify(claim)["status"], "match")
        claim["calculation"]["tolerance"] = "0"
        self.assertEqual(app.verify(claim)["status"], "mismatch")

    def test_zero_denominator_is_input_error(self):
        claim = deepcopy(self.rows[0])
        claim["calculation"]["values"] = ["0", "0"]
        with self.assertRaises(ValueError):
            app.verify(claim)

    def test_reject_invalid_input(self):
        for bad in ("NaN", "Infinity", "1e3", 0.1, "", "1/3"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                app.number(bad)
        self.assertEqual(app.number("0.10"), Fraction(1, 10))

    def test_units_and_negative_tolerance(self):
        for bad in ({"unit": "%p"}, {"tolerance": "-0.001"}):
            c = deepcopy(self.rows[0])
            c["calculation"].update(bad)
            with self.assertRaises(ValueError):
                app.verify(c)

    def test_duplicate_id_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "data.json"
            p.write_text(json.dumps([self.rows[0], self.rows[0]]), encoding="utf-8")
            with self.assertRaises(ValueError):
                app.load_claims(p)

    def test_cli_json(self):
        output = subprocess.check_output([sys.executable, str(BASE / "app.py"), "--verify"])
        self.assertEqual(json.loads(output)[1]["observedExact"], "4")


class LiveTests(unittest.TestCase):
    def test_server_entrypoint(self):
        with subprocess.Popen([sys.executable, str(BASE / "app.py"), "--port", "0"],
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE) as proc:
            try:
                port = int(proc.stdout.readline().decode().strip().rsplit(":", 1)[1])
                conn = HTTPConnection("127.0.0.1", port, timeout=3)
                for url, status in (("/", 200), ("/style.css", 200), ("/app.js", 200),
                                    ("/api/claims", 200), ("/README.md", 404)):
                    conn.request("GET", url)
                    response = conn.getresponse()
                    self.assertEqual(response.status, status)
                    body = response.read()
                    if url == "/api/claims":
                        self.assertEqual(json.loads(body)[0]["verification"]["status"], "match")
                conn.request("GET", "/", headers={"Host": "outside.invalid"})
                response = conn.getresponse()
                self.assertEqual(response.status, 400)
                response.read()
                conn.close()
            finally:
                proc.terminate()
                proc.communicate(timeout=5)


if __name__ == "__main__":
    unittest.main()
