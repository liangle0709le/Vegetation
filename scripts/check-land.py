"""Check the three FAO passages used in the sandbox and the legacy field audit.
Run python scripts/check-land.py [cache] with Beautiful Soup, curl and Node.
A section match does not establish local temperature or water balance coefficients.
"""
from pathlib import Path
import json
import subprocess
import sys
import tempfile
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parents[1]
guides = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import {landGuide} from './src/school/fieldPlan.js';console.log(JSON.stringify(landGuide))"
], cwd=root))
anchors = {
    "paddy": ("fao", ["4.1 Introduction", "helps to suppress the weeds",
                      "4.4 Irrigation water need of paddy rice",
                      "drain all the water from the field before applying fertilizers",
                      "re-establish the water layer"]),
    "dryland": ("furrows", ["3.2.3 Furrow spacing", "The ridge can be slightly rounded",
                            "heavy rainfall (Figure 30)", "assist drainage"]),
    "mulch": ("g", ["Effects of surface mulches",
                    "Plastic mulches substantially reduce the evaporation of water from the soil surface",
                    "especially under trickle irrigation systems"]),
}


def check(cache):
    cache.mkdir(exist_ok=True, parents=True)
    for id_, entry in guides.items():
        slug, phrases = anchors[id_]
        path = cache / (slug + ".html")
        if path.exists():
            content = path.read_bytes()
        else:
            content = subprocess.check_output(["curl", "-fsSL", "--max-time", "25", entry["url"]])
        page = BeautifulSoup(content, "html.parser")
        text = " ".join(page.get_text(" ", strip=True).split())
        for phrase in phrases:
            if phrase not in text:
                raise ValueError(id_ + " missing " + phrase)
        if not path.exists():
            path.write_bytes(content)
        print("PASS", id_, entry["url"], len(phrases))


if len(sys.argv) == 2:
    check(Path(sys.argv[1]))
else:
    with tempfile.TemporaryDirectory() as tmp:
        check(Path(tmp))
