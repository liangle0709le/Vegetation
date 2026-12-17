"""Verify the comparison rows against the original wheel without executing it."""
import ast
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import zipfile

if len(sys.argv) != 2:
    sys.exit("Usage: python scripts/verify-thermal.py <aquacrop-3.1.2-py3-none-any.whl>")
wheel = Path(sys.argv[1])
table = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e",
     "import * as m from './thermal-review.mjs'; console.log(JSON.stringify(m))"],
    cwd=Path(__file__).resolve().parent))
if hashlib.sha256(wheel.read_bytes()).hexdigest() != table["sha"]:
    sys.exit("Wrong release or checksum")
with zipfile.ZipFile(wheel) as z:
    text = z.read(table["path"]).decode()
params = ast.literal_eval(text.split("=", 1)[1])
for name, line, *targets in table["external"].values():
    fields = ("Tbase", "Tupp", "Maturity", "CalendarType", "GDDmethod")
    if (name not in text.splitlines()[line - 1] or
            [params[name][key] for key in fields] != targets + [2, 3]):
        sys.exit("Mismatch in " + name)
    print(name, "verified")
