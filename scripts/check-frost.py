"""Compare the classroom table and the separate legacy review with FAO, USU
and published study abstracts. python scripts/check-frost.py <cache> [--online]
Uses curl, BeautifulSoup and Node. Never changes data in the source tree.
"""
from pathlib import Path
import json, sys, subprocess
from urllib.parse import urlencode
from bs4 import BeautifulSoup

cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
def read(name,url):
    f=cache/name
    if '--online' in sys.argv:
        raw=subprocess.check_output(['curl.exe' if sys.platform=='win32' else 'curl','-fsSL','--max-time','40','--retry','2',url])
        f.write_bytes(raw)
    return f.read_bytes()

def plain(node):
    return ' '.join(node.get_text(' ',strip=True).split())

def getrows(table):
    return [[plain(c) for c in tr.select('td,th')] for tr in table.select('tr')]

data=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {frostTable,chapter} from './src/school/frostData.js';
import {crops} from './scripts/frost-review.mjs';
console.log(JSON.stringify({chapter,rows:frostTable().slice(1),crops}))
"""],cwd=Path(__file__).resolve().parents[1]))
doc=BeautifulSoup(read('fao0a.html',data['chapter']),'html.parser')
text=plain(doc)
assert 'above 0 °C is chilling injury' in text
assert '30 minutes at the indicated temperature' in text
assert 'SOURCE: Proebsting and Mills, 1978' in text
assert 'these critical temperatures were developed in chamber studies' in text
def table(name):
    return next(t for t in doc.select('table') if name in plain(t.find_previous('p')).replace('4. ','4.'))
orchard=getrows(table('TABLE 4.7'))
assert orchard[0]==['CROP','STAGE','10% KILL','90% KILL']
lookup={}
for row in orchard[1:]:
    if len(row)==4: fruit=row[0]
    stage,low,high=row[-3:]
    assert (fruit,stage) not in lookup
    lookup[fruit,stage]=[float(low),float(high)]
assert len(data['rows'])==8
for row in data['rows']:
    assert row[5]==30 and row[6:8]==lookup[row[1],row[4]],row
    assert row[9]==data['chapter']+'#bm10.8'
field=getrows(table('TABLE 4.5'))
for name,stage,value in data['crops'].values():
    assert next(r for r in field if r[0]==name)[field[0].index(stage.upper())]==value
small=getrows(table('TABLE 4.9'))
assert '90% kill' in small[-5] and 'Strawberry (2)' in small[-4]
assert [r[-1] for r in small[-4:]]==['-5.6','-2.2','-0.6','-2.2']
print('PASS FAO 4.7 eight rows and 16 temperatures, exposure and endpoints, 4.5 and 4.9 scope checks')
egg=BeautifulSoup(read('egg.html','https://extension.usu.edu/yardandgarden/research/eggplant-in-the-garden'),'html.parser')
assert 'killed by light frost and grow poorly in cool conditions' in plain(egg)
for name,doi,phrase in [('rape','10.3390/ijms25116010','can decrease frost tolerance'),('wheat','10.4141/cjps08007','cultivars Norstar and Froid')]:
    query=urlencode(dict(query='DOI:"'+doi+'"',format='json',resultType='core'))
    raw=read(name+'.json','https://www.ebi.ac.uk/europepmc/webservices/rest/search?'+query)
    assert any(p.get('doi','').lower()==doi and phrase in p['abstractText'] for p in json.loads(raw)['resultList']['result'])
print('PASS USU eggplant, winter wheat and winter rape abstracts')

