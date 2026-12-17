"""python scripts/check-fao-table.py chapter6.html FAO56-Kc.csv (requires beautifulsoup4).
Download chapter6.html from https://www.fao.org/4/X0490E/x0490e0b.htm
The source hash pins the order of the reference rows and footnotes.
"""
import csv
import hashlib
from pathlib import Path
import sys
from bs4 import BeautifulSoup

raw = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(raw).hexdigest() != 'cad0afe7873296b2a91c1a70b0d1fdf4cb37b5ee94a892521a478b2b1a4a2e3c':
    sys.exit('FAO HTML changed. Review rows and notes before updating the snapshot hash.')
table = BeautifulSoup(raw, 'html.parser').select('table')[1]
for note in table.select('sup'):
    note.decompose()
# Zero-based HTML row, optional group row for the initial column.
indices = {
    'Rice': (82, None), 'Winter Wheat / with frozen soils': (74, None),
    'Oil Crops / Rapeseed, Canola': (65, 63), 'Cereals / Maize, Field (grain)': (76, 69),
    'Fibre Crops / Cotton': (60, 59), 'Legumes / Soybeans': (53, 39),
    'Solanum Family / Egg Plant': (17, 16), 'Solanum Family / Tomato': (19, 16),
    'Cucumber / Fresh Market': (23, None), 'Strawberries': (58, None),
    'Apples, Cherries, Pears': (132, None), 'Apricots, Peaches, Stone Fruit': (137, None)
}
rows = [[c.get_text(strip=True) for c in r.select('td,th')][-4:-1] for r in table.select('tr')]
with open(sys.argv[2], encoding='utf-8-sig', newline='') as f:
    records = list(csv.DictReader(f))
seen = set()
for r in records:
    key = r['FAO-56 表 12 原文行']
    row, group = indices[key]
    cells = rows[row].copy()
    if group is not None:
        if cells[0]:
            sys.exit('Unexpected initial coefficient in ' + key)
        cells[0] = rows[group][0]
    if cells != [r['原表' + phase] for phase in ('初期','中期','末期')] or r['审核状态'] != '表值或区间示例':
        sys.exit('Recheck ' + key)
    seen.add(key)
if seen != set(indices) or len(records) != 13 or len({r['作物'] for r in records}) != 13:
    sys.exit('Incomplete FAO coverage')
print('PASS: 13 crops, 39 FAO cells')
