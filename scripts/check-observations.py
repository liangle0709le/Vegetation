"""Recheck classroom visual clues and the separate GBIF name-only snapshot.
Run python scripts/check-observations.py <cache folder> [--online].
Online mode uses public institutional pages and GBIF names and usage IDs only.
It does not overwrite the committed snapshot. Requires curl, bs4 and Node.
"""
from pathlib import Path
import json
import subprocess
import sys
import time
from urllib.parse import quote
from bs4 import BeautifulSoup

here = Path(__file__).resolve().parent
cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True, parents=True)
online = '--online' in sys.argv
refs = json.loads(subprocess.check_output(['node', '--input-type=module','-e',"""
import {cases,references} from './src/school/healthData.js';
console.log(JSON.stringify(Object.fromEntries(cases.flatMap(c=>c.refs).map(k=>[k,references[k][0]]))));
"""], cwd=here.parent))
anchors = {
    'early': ['concentric rings', 'yellow halo', 'base of affected plants'],
    'mildew': ['upper and lower surfaces of leaves', 'white, powdery appearance', 'fungi'],
    'rot': ['physiological disorder', 'opposite the stem', 'dark brown to black, sunken', 'calcium in the fruit'],
    'aphid': ['pear-shaped', 'tubelike structures called cornicles'],
    'melon': ['winged and wingless forms', 'underside of leaves'],
    'fly': ['yellowish bodies and four whitish wings'],
    'mite': ['stippled with white dots','undersides', 'eight legs'],
    'cuc': ['Spider Mites', 'melon aphid'],
    'tom': ['Silverleaf Whitefly']
}


def read(name, url):
    path = cache / name
    if online:
        data = subprocess.check_output(['curl', '-fsSL', '--retry', '2', '--max-time','30',url])
        path.write_bytes(data)
        time.sleep(.2)
    return path.read_bytes()


assert set(refs)==set(anchors)
for key,url in refs.items():
    doc = BeautifulSoup(read(key+'.html', url),'html.parser')
    body = ' '.join(doc.get_text(' ',strip=True).split()).casefold()
    for phrase in anchors[key]:
        if phrase.casefold() not in body:
            raise ValueError('Review passage: '+url+' / '+phrase)
print('PASS six visual observations, nine university pages')

snapshot = json.loads((here/'gbif-plant-names.json').read_text('utf8'))
for kind in ['matches','taxa']:
    for key,expected in snapshot[kind].items():
        query = 'match?name='+quote(key) if kind=='matches' else key
        actual = json.loads(read(key+'.json','https://api.gbif.org/v1/species/'+query))
        attrs = set(expected) | ({'acceptedUsageKey','usageKey'} if kind=='matches' else {'acceptedKey'})
        if any(expected.get(attr)!=actual.get(attr) for attr in attrs):
            raise ValueError('Review GBIF '+kind+' '+key)
    print('PASS GBIF', kind, len(snapshot[kind]))

