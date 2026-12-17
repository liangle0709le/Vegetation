"""Check mid-season Kc values against local text of FAO-56 ch.6 and drainage entries.

Usage: python scripts/check-water.py path/to/Water-comparison.csv source_dir
Supply plain UTF-8 text of the '原文' page as fao56.txt and of each linked
cultivation reference as <Chinese crop name>.txt. No network access.
"""
import csv
from decimal import Decimal
from pathlib import Path
import re
import sys


def source(name):
    return ' '.join((Path(sys.argv[2]) / (name + '.txt')).read_text(encoding='utf-8-sig').split())


fruit = 'Apples, Cherries, Pears 19 - no ground cover, killing frost 0.45'
prefix = {
    '水稻': 'Rice 1.05', '冬小麦': 'Winter Wheat - with frozen soils 0.4',
    '油菜': 'Rapeseed, Canola', '玉米': 'Maize, Field (grain) (field corn)',
    '棉花': 'Cotton', '大豆': 'Soybeans', '茄子': 'Egg Plant', '番茄': 'Tomato',
    '草莓': 'Strawberries 0.40', '黄瓜': 'Fresh Market 0.6', '苹果': fruit, '梨': fruit,
    '桃': 'Apricots, Peaches, Stone Fruit 19, 20 - no ground cover, killing frost 0.45'
}
chapter = source('fao56')
table = chapter.split('TABLE 12. Single', 1)[1].split('TABLE 13.', 1)[0]
assert 'ET c = K c ET o (58)' in chapter
for num, demand in [(24, 4), (25, 5)]:
    example = chapter.split(f'EXAMPLE {num}.', 1)[1].split('EXAMPLE ', 1)[0]
    assert f'average ET o during the initial stage is {demand} mm/day' in example
assert 'day 20, 40, 70 and 95 for the dry bean crop are 0.15, 0.77, 1.19 and 0.56' in chapter
with Path(sys.argv[1]).open(encoding='utf-8-sig') as stream:
    rows = list(csv.reader(stream))[1:]
assert sorted(row[0] for row in rows) == sorted(prefix)
for name, _, coef, _, four, five, *refs in rows:
    match = re.search(re.escape(prefix[name]) + r' (\d+\.\d+(?:-\d+\.\d+)?)', table)
    assert match, name
    values = list(map(Decimal, match.group(1).split('-')))
    assert min(values) <= Decimal(coef) <= max(values), name
    assert [Decimal(coef) * k for k in (4, 5)] == list(map(Decimal, (four, five))), name
    site = source(name)
    if name == '水稻':
        assert 'Irrigated rice' in site and 'Upland rice is grown' in site
    elif name == '油菜':
        assert 'Canola does best on medium textured, well drained soils' in site
    else:
        assert 'Soil Drainage: Good Drainage' in site, name
        assert refs[-1].split('/')[-2].replace('-', ' ').lower() in site.lower(), name
    print(name, match.group(1), '->', coef, four, five)

