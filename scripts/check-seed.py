"""Cross-check the source HTML, preserving the difference between blanks and zero.
Run python scripts/check-seed.py [directory-of-cached-pages] with bs4 and curl.
"""
from pathlib import Path
import subprocess
import json
import re
import sys
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parents[1]
cache = Path(sys.argv[1]) if len(sys.argv) > 1 else None
cmd = """
import {seedRows,source,maizeSource} from './src/school/seedData.js';
import * as refs from './scripts/cardinal-review.mjs';
console.log(JSON.stringify({...refs,source,maizeSource,rows:seedRows().slice(1)}))
"""
data = json.loads(subprocess.check_output(['node','--input-type=module','-e',cmd], cwd=root))


def page(key, name):
    f = cache / (name + '.html') if cache else None
    if f and f.is_file():
        raw = f.read_bytes()
    else:
        raw = subprocess.check_output(['curl','-fsSL','--retry','1','--max-time','40',data[key]])
        if f:
            f.parent.mkdir(parents=True, exist_ok=True)
            f.write_bytes(raw)
    return BeautifulSoup(raw, 'html.parser')


def compact(soup):
    return ''.join(soup.stripped_strings).replace(' ', '').replace('　','').replace('\xa0','')


def table(element):
    values = [[x.get_text(strip=True) for x in row.select('th,td')] for row in element.select('tr') if row.select_one('td,th')]
    assert len(set(r[0] for r in values)) == len(values)
    return values[0][1:], {row[0]:row[1:] for row in values[1:]}


osu = page('source','osu')
assert 'J.F.Harrington' in compact(osu) and 'Reviewed2024' in compact(osu)
first, second = osu.select('table')
assert 'in degrees F' in first.caption.get_text()
assert 'appearance of seedlings' in second.caption.get_text()
assert 'depth of one-half inch' in second.caption.get_text()
head, observed = table(second)
assert list(map(int,head)) == list(range(32,105,9))
cells = set()
for row in data['rows']:
    name, crop, f, c, depth, raw, days, status = row[:8]
    cells.add((crop,f))
    assert depth == 0.5 and (f-32)*5 == c*9
    value = observed[crop][head.index(str(f))]
    assert str(raw) == value, (crop,f,raw,value)
    if value.isdigit():
        assert days == int(value) > 0 and status == '有天数记录'
    else:
        assert days == '' and status == {'Little or no germination':'极少或未发芽','Not tested':'未试验'}[value]
assert len(cells) == len(data['rows']) == 72
assert {c[0] for c in cells} == set('Corn Tomato Eggplant Cucumber Carrot Radish Lettuce Pea'.split())
print('PASS OSU seedling appearance, 72 cells including both kinds of missing days')

a, osrows = table(first)
b, alrows = table(page('al','al').select_one('table'))
for id_, crop in [('maize','Corn'), ('tomato','Tomato'), ('cucumber','Cucumber'), ('eggplant','Eggplant')]:
    for i, label in enumerate(['Minimum','Optimum','Maximum']):
        target = data['germinationF'][id_][i]
        assert int(osrows[crop][a.index(label)]) == target
        j, = [j for j, text in enumerate(b) if text.endswith(label)]
        assert int(alrows[crop][j]) == target
print('PASS two extension tables, four matching crops, 12 named germination soil temperatures per table')

kp = compact(page('kp','kp'))
block = kp.split('农作物三基点温度范围表')[1].split('在农业生产中')[0]
assert '最低温度最适温度最高温度' in block
for label, *bounds in data['cardinal'].values():
    assert label + ''.join(str(x)+'—'+str(y) for x,y in bounds) in block
assert not re.search('大豆|棉花|番茄|黄瓜|茄子|草莓|苹果|梨|桃',block)
cma = compact(page('cma','cma'))
assert '水稻'+ '，'.join(n+'温度为'+str(x)+'℃-'+str(y)+'℃' for n,(x,y) in
    zip(['最低','最适','最高'],data['cmaRice'])) in cma
dz = compact(page('maizeSource','dzhttp'))
for phrase in ['玉米种子发芽温度最低8～10℃','20℃时播种5～6天就可以出苗','拔节～孕穗',
        '此期最适宜温度24～26℃','抽穗～开花','月平均气温25～28℃为宜','高于35℃空气相对湿度低于50%',
        '阴雨或气温低于18℃','16℃是停止灌浆的界限温度']:
    assert phrase in dz, phrase
print('PASS Kepuchina four rows, CMA rice, Dezhou maize sections 1-4')
