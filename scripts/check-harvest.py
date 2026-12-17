"""Check Li et al. (2016), PLOS ONE 11, e0155351, table 2, Jimai20.
Download https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0155351&type=manuscript
then pass the XML filename as argument. CC BY 4.0. Only treatment means used.
"""
from pathlib import Path
import sys, hashlib, json, re
from xml.etree import ElementTree as ET

xml=Path(sys.argv[1]).read_bytes()
if hashlib.sha256(xml).hexdigest()!='29374839f1fc00e2412960073551b0ed3e62406c16f7d96ff9a7742fd6488a06':
    raise ValueError('Check version and any corrections before updating trial data')
root=ET.fromstring(xml)
def text(e):
    return ' '.join(''.join(e.itertext()).split())
table=root.find(".//table-wrap[@id='pone.0155351.t002']")
assert table is not None
notes=text(table.find('table-wrap-foot'))
rows=[[text(c) for c in tr] for tr in table.findall('.//tr')]
assert rows[0][4:]==['SN','GN','TGW (g)','GY (g m-2)']
start=next(i for i,row in enumerate(rows) if row[0]=='Jimai20')
records=[]
for j,r in enumerate(rows[start+1:start+5],1):
    assert r[0]=='D'+str(j)
    density=int(re.search(r[0]+r', (\d+)(?: plants)?',notes)[1])
    values=[float(cell.split('±')[0]) for cell in r[4:]]
    records.append([density,*values])
assert len(records)==4
path=Path(__file__).resolve().parents[1]/'src/school/harvestRows.json'
if '--extract' in sys.argv:
    path.write_text(json.dumps(records,indent=2)+'\n',encoding='utf8')
if records!=json.loads(path.read_text(encoding='utf8')):
    raise ValueError('Treatment or metric mismatch')
print('Li et al., Table 2, Jimai20', records)
