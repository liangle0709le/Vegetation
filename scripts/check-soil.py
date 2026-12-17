"""Check the published units, soil-water inputs, example outputs and audit anchors.
Run python scripts/check-soil.py [directory-of-cached-html] with bs4, Node and curl.
"""
import json
from pathlib import Path
import subprocess
import sys
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parents[1]
cache = Path(sys.argv[1]) if len(sys.argv) > 1 else None
data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
import {soilRows} from './src/school/rootWater.js';
import {sources} from './src/school/watering.js';
import {depletion,maizeClimate} from './scripts/water-review.mjs';
console.log(JSON.stringify({rows:soilRows().slice(1),sources,depletion,maizeClimate}));
"""], cwd=root))


def source(key, url):
    path = cache / (key + '.html') if cache else None
    raw = path.read_bytes() if path and path.exists() else subprocess.check_output(
        ['curl', '-fsSL', '--retry', '2', '--max-time', '45', url])
    return ' '.join(BeautifulSoup(raw, 'html.parser').get_text(' ', strip=True).split())


def verify(text, *required):
    for s in required:
        if s not in text:
            raise ValueError('Source mismatch: ' + s)


links = data['sources']
verify(source('litres', links['volume']), '1 m 3 = 1000 litres', '1.3.2 Volume of water on a field',
       'Fig. 18. A volume of 100 m 3 of water spread over')
verify(source('iso', links['units']), '1000 mL = 1 L')
s = source('fao8', links['balance'])
verify(s, 'TAW = 1000( q FC - q WP ) Z r (82)', 'RAW = p TAW (83)',
       'FIGURE 43. Water balance of the root zone')
table = s.split('TABLE 22.', 1)[1].split('EXAMPLE 36.', 1)[0]
verify(table, 'Rice 0.5-1.0 0.20 4', '4 The value for p for rice is 0.20 of saturation',
       'Depletion Fraction 2 (for ET » 5 mm/day)')
for code, row in data['depletion'].items():
    verify(table, ' '.join(row))
assert len(data['depletion']) == 13
ex = s.split('EXAMPLE 36.', 1)[1].split('To express the tolerance', 1)[0]
assert len(data['rows']) == 6
for i, (name, en) in enumerate([('番茄', 'Tomato'), ('玉米', 'Maize')]):
    rows = data['rows'][3*i:3*i+3]
    computed = []
    for cn, _, soil, depth, fc, wp, avail, p, total, ready, _, url in rows:
        assert cn == name and url == links['balance']
        verify(ex, f'{en} Z r » {depth} m p = {p:.2f}',
               f'{soil} q FC » {fc:.2f} m 3 m -3 q WP » {wp:.2f} m 3 m -3 1000 ( q FC - q WP ) = {avail} mm(water)/m(soil depth)')
        computed.extend([total, ready])
    verify(ex, en + ' ' + ' '.join(map(str, computed)))
maize = source('maize_http', data['maizeClimate']).replace(' ', '')
verify(maize, '德州市农业科学研究院', '玉米气候指标发布时间：2011-03-23', '播种时耕层土壤湿度要求达到田间持水量的60%～70%',
       '土壤田间最大持水量的60%左右', '适宜的土壤水分为田间持水量70%左右', '田间持水量80%左右为最好', '土壤含水量不低于18%')
print('PASS FAO units, NIST, Example 36 (6 pairs), Table 22 (13 comparisons), maize scope. No legacy targets approved.')

