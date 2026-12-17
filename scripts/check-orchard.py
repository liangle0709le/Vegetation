"""Check UC IPM evidence anchors. Requires beautifulsoup4 and curl.
python scripts/check-orchard.py ../plant33 [--refresh]
This checks the cited passages, not unlisted hosts or regional suitability.
"""
from pathlib import Path
import subprocess
import sys
from bs4 import BeautifulSoup

cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True, parents=True)
paths = {n: 'PMG/PESTNOTES/pn'+n+'.html' for n in ['7401','7404','7408','7410','7412','7429']}
paths.update(melon='agriculture/cucurbits/melon-aphid/', peach='agriculture/peppers/green-peach-aphid/',
             citfly='agriculture/citrus/whiteflies/', miner='home-and-landscape/citrus-leafminer/',
             psyllid='home-and-landscape/asian-citrus-psyllid-and-huanglongbing-disease/')
pages = {}
for name, path in paths.items():
    target = cache/(name+'.html')
    if '--refresh' in sys.argv or not target.exists():
        subprocess.run(['curl','-fsSL','--max-time','35','https://ipm.ucanr.edu/'+path,
                        '-o',str(target)],check=True)
    pages[name] = BeautifulSoup(target.read_bytes(), 'html.parser')
    assert 'UC IPM' in pages[name].title.get_text(), name

def text(node):
    return ' '.join(node.get_text(' ',strip=True).split()).lower()

def confirm(name, label, *anchors, table=None):
    doc = pages[name]
    if table:
        rows = [row for row in doc.select('tr') if label.lower() in text(row)]
        assert len(rows) == 1, label
        node = rows[0]
        if isinstance(table, int):
            assert text(node.find_parent('table').caption).startswith('table '+str(table)+'.'), label
    else:
        node = doc
    for anchor in (label, *anchors):
        assert anchor.lower() in text(node), (name, anchor)

confirm('7404','Aphis gossypii','cucurbits, carrot',table=1)
confirm('7404','Myzus persicae','peppers, spinach, tomato','stone fruit',table=1)
confirm('7404','Eriosoma lanigerum','apple, pear','galls in roots',table=2)
confirm('melon','Aphis gossypii','underside of growing leaves','curling the leaves')
confirm('peach','Myzus persicae','sucking plant sap')
confirm('7401','Dialeurodes citri','citrus, gardenia',table=1)
confirm('7401','Trialeurodes vaporariorum','most vegetables',table=1)
confirm('7401','Bemisia tabaci','cotton, cucurbits, tomatoes',table=1)
confirm('7401','most common pest species','greenhouse whitefly','sweetpotato whitefly')
confirm('citfly','Dialeurodes citri','whiteflies suck phloem sap')
confirm('7408','Icerya purchasi','citrus, nandina','usually biologically controlled',table='scale')
confirm('7410','Icerya purchasi','hosts in California are citrus','sucking phloem sap')
confirm('7410','Rodolia cardinalis','Mature larvae and adult beetles feed on all scale stages')
confirm('7429','Thrips tabaci','garlic, onion, and pepper','scarred petals',table=1)
confirm('7429','Frankliniella occidentalis','petunia','cucurbits, pepper','scarred petals',table=1)
confirm('7412','Cydia (Laspeyresia) pomonella','apples and pears','1/2 to 3/4 inch long')
confirm('miner','Phyllocnistis citrella','citrus leaves','causing them to curl')
confirm('psyllid','Diaphorina citri','damages citrus','1/6 to 1/8 inch long')
print('PASS 11 UC IPM documents, 13 insect records')

