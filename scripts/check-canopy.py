"""Read Zhang et al., 2021, PLOS ONE 16 e0260379, CC BY 4.0.
python scripts/check-canopy.py <source folder> [--write]
Inputs with original filenames renamed locally:
 paper.xml https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0260379&type=manuscript
 lai.xlsx https://journals.plos.org/plosone/article/file?type=supplementary&id=info:doi/10.1371/journal.pone.0260379.s001
 fao2.html https://www.fao.org/4/X0490E/x0490e06.htm
Check PDF pp. 7-8, figures 2 and 4, including the kg/ha axis before changing versions.
The second and fourth sheets have no plot identifiers. Compare treatment groups only.
"""
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET
from hashlib import sha256
from math import isfinite
from bs4 import BeautifulSoup
import json
import sys

folder = Path(sys.argv[1])
for name, digest in [
    ('lai.xlsx', '09f3b7a89a877632a723c377ae4114472531de6d3285e65f3a55ea20a11ebc5f'),
    ('paper.xml', '87bef9e01de4b56b8bb793ac0ebf2d9d0ef85475359130f94fea3f935d9395df')
]:
    if sha256((folder / name).read_bytes()).hexdigest() != digest:
        raise ValueError('Recheck the published version and units: ' + name)
article = ET.parse(folder / 'paper.xml')
body = ' '.join(''.join(article.find('body').itertext()).split())
for anchor in ['three replicates each', 'At anthesis, the leaf area of 20 representative plants',
               'Yields were normalized at 13% moisture content',
               'No significant differences in grain yield were detected among N180, N240, and N300 in either growing season']:
    assert anchor in body, anchor
assert 'by/4.0/' in str(article.find('.//license').attrib)
fao = ' '.join(BeautifulSoup((folder / 'fao2.html').read_bytes(), 'html.parser').stripped_strings)
assert 'leaf area (upper side only) per unit area of soil below it' in fao
assert 'LAI further depends on the plant density and the crop variety' in fao
book = ZipFile(folder / 'lai.xlsx')


def xml(name):
    return ET.fromstring(book.read('xl/' + name + '.xml'))


texts = [''.join(t.text or '' for t in s.findall('.//{*}t')) for s in xml('sharedStrings')]
sheets = [s.get('name') for s in xml('workbook').findall('.//{*}sheet')]
assert sheets[1] == 'Leaf area index at anthesis sta' and sheets[3] == 'Grain yield'


def sheet(k):
    values = {}
    for c in xml('worksheets/sheet' + str(k)).findall('.//{*}c'):
        v = c.findtext('{*}v')
        if v is not None:
            values[c.get('r')] = texts[int(v)] if c.get('t') == 's' else v
    assert [values[c+'1'] for c in 'ABCDEF'] == [
        'growing season','variety','N rate','Gaocheng','Xinle','Zhaoxian']
    return values


tables = [sheet(2), sheet(4)]
rows = []
for season, year in enumerate(['2018-2019','2019-2020']):
    for site, column in enumerate('DEF'):
        for treatment, n in enumerate([0,120,180,240,300]):
            start = 2 + 30*season + 3*treatment
            row = [season,site,n,start]
            for data in tables:
                samples = []
                for r in range(start,start+3):
                    assert [data[c+str(r)] for c in 'ABC'] == [year,'KN199','N'+str(n)]
                    value = float(data[column+str(r)])
                    assert isfinite(value) and value > 0
                    samples.append(value)
                row.append(samples)
            rows.append(row)
assert len(rows) == 30
dest = Path(__file__).resolve().parents[1]/'src/school/canopyRows.json'
if '--write' in sys.argv:
    dest.write_text('[\n' + ',\n'.join(json.dumps(row,separators=(',',':')) for row in rows) + '\n]\n', encoding='utf8')
assert rows == json.loads(dest.read_text('utf8'))
print('PASS KN199: 2 seasons x 3 sites x 5 treatments x 3 observations x 2 traits, raw cells verified')

