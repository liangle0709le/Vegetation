"""Build the classroom extract from Petropoulou et al. 2023 (CC BY 4.0).
https://doi.org/10.4121/21960932.v1, 2nd Experiment.zip
Pass Images/Ground_Truth/GroundTruth_All_213_Images.json as argv[1].
See Images/ReadMe.docx for the RGB filename convention and measurement units.
No depth labels, pictures, or assumptions about team/room correspondence.
"""
import hashlib
import json
from pathlib import Path
import re
import sys
from collections import Counter

source = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(source).hexdigest() != "92f89fad09ad5c37faa84bb6b58d8d673354e5133dd6e1ff1027d3e9adf923de":
    raise ValueError("Check dataset version before replacing classroom readings")
raw = json.loads(source)["Measurements"]
rows = []
groups = Counter()
for index in range(1, 214):
    sample = raw[f"Image{index}"]
    assert sample["Variety"] == "Lugano"
    filename = sample["RGB_Image"]
    if "_xxx_" in filename:
        assert index <= 15
        continue
    date, room, tag = re.fullmatch(r"(2022-0[56]-\d\d)_(30[3-8])_(L[123]|R[456])_rgb.png", filename).groups()
    groups[date, room] += 1
    width, weight, height = (sample[k] for k in ("Diameter", "FreshWeightShoot", "Height"))
    if height == "-":
        assert date == "2022-05-17"
        height = None
    assert width > 0 and weight > 0 and (height is None or height > 0)
    rows.append([index, date, int(room), tag, width, weight, height])
assert len(rows) == len({tuple(row[1:4]) for row in rows}) == 198
assert len(groups) == 33 and set(groups.values()) == {6}
out = Path(__file__).resolve().parents[1] / "src" / "school" / "lettuceSamples.json"
text = "[\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for r in rows) + "\n]\n"
if "--check" in sys.argv:
    assert out.read_text(encoding="utf8") == text
else:
    out.write_text(text, encoding="utf8")
print(f"Verified {len(rows)} measurements, {len(groups)} room/date groups")

