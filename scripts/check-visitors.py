"""Recheck the published evidence used for the insect review and flower lesson.
python scripts/check-visitors.py cache [--refresh] [--extract]
Download the open articles into cache only when missing or when --refresh is used.
--extract is for a reviewed source update. The default compares without writing project files.
"""
import json, hashlib, re, sys, time
from pathlib import Path
from urllib.request import urlopen
import xml.etree.ElementTree as ET

cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
repo=Path(__file__).resolve().parents[1]
anchors={
 '0044379':['Propylea japonica is a prevalent mobile predator of aphids'],
 '0020018':['Stethorus punctillum','Feeding rates (√(mites eaten)/h) of S. punctillum'],
 '0067151':['Chrysopa pallens','pests such as aphids, coccids, thrips'],
 '0072997':['Episyrphus balteatus','at its larval stage','aphid feeding predators'],
 '0310572':['Episyrphus balteatus, and Eristalis tenax','Insect activities'],
 '0194167':['Eristalis tenax','feed on nectar and pollen'],
 '0087459':['Tenodera sinensis','Only adults successfully killed bees'],
 '0061129':['Orius sauteri','mites as prey'],
 '0245165':['O. sauteri released for thrips control'],
 '0053695':['Apis cerana','pollinators of C. rigida'],
 '0033803':['Xylocopa appendiculata','X. appendiculata contribute to fruit and seed production','but not different between the size of meshes','25-mm net','100-mm net'],
 '0042889':['Phytoseiulus persimilis','highly specialized on herbivorous spider mite prey'],
 '0187167':['seed-eating carabid beetle, Harpalus affinis'],
}
def text(node):
    return ' '.join(''.join(node.itertext()).split())
def check(path,value):
    if '--extract' in sys.argv:
        path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    if value!=json.loads(path.read_text(encoding='utf-8-sig')):
        raise ValueError(f'Review changed source or extraction: {path}')
index={}
for key,phrases in anchors.items():
    doi='10.1371/journal.pone.'+key
    target=cache/(key+'.xml')
    if not target.exists() or '--refresh' in sys.argv:
        with urlopen('https://journals.plos.org/plosone/article/file?id='+doi+'&type=manuscript',timeout=35) as r:
            raw=r.read()
        ET.fromstring(raw)
        target.write_bytes(raw)
        time.sleep(.35)
    raw=target.read_bytes()
    root=ET.fromstring(raw)
    assert root.findtext(".//article-id[@pub-id-type='doi']")==doi
    whole=text(root)
    for marker in phrases:
        assert marker in whole,(key,marker)
    index[key]=dict(doi=doi,title=text(root.find('.//article-title')),author=root.findtext('.//contrib/name/surname'),
                    year=root.findtext('.//pub-date/year'),sha256=hashlib.sha256(raw).hexdigest())
    if key!='0033803': continue
    table=root.findall('.//table-wrap')[0]
    assert 'Total time of observation per year was 27.5 h.' in text(table)
    rows=[[text(x) for x in row] for row in table.findall('.//tr')]
    assert '2009 (4 m2)' in rows[0] and '2010 (4 m2)' in rows[0]
    counts={}
    for year,col in [('2009',3),('2010',5)]:
        data=[int(next(r[col] for r in rows if r[0]==name)) for name in
              ['Papilio','Macroglossum pyrrhosticta','Xylocopa appendiculata','Total']]
        assert sum(data[:3])==data[3]
        counts[year]=data
    assert 'two plants (47 inflorescences)' in whole and 'three plants (43 inflorescences)' in whole
    visits=next(r for r in root.findall('.//table-wrap')[2].findall('.//tr') if text(r).startswith('Frequency of visit'))
    rates=[float(re.match(r'[\d.]+',text(cell))[0]) for cell in visits[1:]]
    assert len(rates)==9 and 'Observations were conducted over 14 h.' in whole
    assert '100-mm net' in text(root.findall('.//table-wrap')[2])
    assert '25-mm net' in text(root.findall('.//table-wrap')[2])
    check(repo/'src/school/visitRows.json',dict(counts=counts,rates=[rates[i::3] for i in range(3)]))
check(repo/'scripts/visitor-papers.json',index)
# Validate the two university reference pages separately from the journal data.
for key,slug,phrase in [
    ('enc','encarsia','commercial control of whiteflies in greenhouse crops'),
    ('trich','trichogramma','important native parasitoid of the Asian corn borer')]:
    p=cache/(key+'.txt')
    if not p.exists() or '--refresh' in sys.argv:
        from bs4 import BeautifulSoup
        url='https://biocontrol.entomology.cornell.edu/parasitoids/'+slug+'.php'
        with urlopen(url,timeout=30) as r:
            content=' '.join(BeautifulSoup(r.read(),'html.parser').stripped_strings)
        p.write_text(content,encoding='utf8')
    content=p.read_text(encoding='utf8')
    assert phrase in content
    if key=='trich':
        assert 'T. ostriniae is minute (<0.5 mm in length)' in content
print('Verified Cornell parasitoid accounts and',len(index),'article fingerprints, Table 1 counts and Table 3 observations.')
