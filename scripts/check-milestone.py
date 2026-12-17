"""Check the passages used for the four-plot observation lesson. Python 3 + Beautiful Soup.
Run python scripts/check-milestone.py [cache-directory]. Existing source files are reused.
These checks locate passages. They cannot validate a cultivar or set flowering thresholds.
"""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from bs4 import BeautifulSoup

sources = {
    "phenology.html": ("https://www.usanpn.org/nn/faq", [
        "What if I missed a phenophase?", "did not check for that phenophase on that visit",
        "Open flowers", "question mark"]),
    "light.html": ("https://extension.oregonstate.edu/gardening/techniques/environmental-factors-affecting-plant-growth", [
        "Light quantity refers to the intensity", "amount of time a plant is exposed to light"]),
    "oil.html": ("https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0102611", [
        "white fluorescent lamps per bench", "extend daylength to 16 h", "days to first flowering (DTF)"]),
    "eggplant.html": ("https://www.jstage.jst.go.jp/article/ecb1963/13/4/13_4_141/_article/-char/en", [
        "10.2525/ecb1963.13.141", "flower bud differentiation", "low intensity lighting",
        "did not affect the flower formation"]),
}
papers = {
    "15519992": ["10.1093/treephys/25.1.109", "rootstock cultivars", "growth cessation and dormancy induction", "internode length"],
    "29737690": ["10.13287/j.1001-9332.201606.002", "Chunjie", "dormancy induction", "short-day"],
}


def check(directory):
    directory.mkdir(exist_ok=True, parents=True)
    docs = dict(sources)
    for pmid, words in papers.items():
        url = "https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:" + pmid + "%20AND%20SRC:MED&format=json&resultType=core"
        docs[pmid + ".json"] = url, words
    for name, (url, words) in docs.items():
        f = directory / name
        if not f.exists():
            raw = subprocess.check_output(["curl", "-fsSL", "--max-time", "30", "--retry", "1", url])
        else:
            raw = f.read_bytes()
        if name.endswith(".json"):
            data = json.loads(raw)
            rows = data if isinstance(data, list) else data["resultList"]["result"]
            paper = next(r for r in rows if r["id"] == f.stem)
            text = paper["doi"] + " " + paper["abstractText"]
        else:
            text = BeautifulSoup(raw, "html.parser").get_text(" ", strip=True)
        haystack = " ".join(text.split()).lower()
        for word in words:
            if word.lower() not in haystack:
                raise ValueError(f"{name}: cannot locate {word}")
        if not f.exists():
            f.write_bytes(raw)
        print("PASS", name, len(words))


if __name__ == "__main__":
    if len(sys.argv) > 1:
        check(Path(sys.argv[1]))
    else:
        with tempfile.TemporaryDirectory() as d:
            check(Path(d))
