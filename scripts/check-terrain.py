"""Validate cited passages in Terrain-notes.csv against source pages.
Usage: python scripts/check-terrain.py review/Terrain-notes.csv [cache-dir]
Requires beautifulsoup4, pymupdf. Reuse a cache to check saved documents offline.
This checks text locations, not the interpretation of an experiment.
"""
import csv
import json
from pathlib import Path
import sys
from urllib.request import urlopen
from bs4 import BeautifulSoup
import pymupdf

records = json.loads(Path(__file__).with_name('terrain-notes.json').read_bytes())
cache = Path(sys.argv[2] if len(sys.argv)>2 else '.terrain-literature')
cache.mkdir(exist_ok=True)
with open(sys.argv[1], encoding='utf-8-sig', newline='') as file:
    rows = list(csv.reader(file))[1:]
if len(rows)!=22:
    sys.exit('Expected 22 rows')

def source_text(source, link):
    name = 'fao' if source.isdigit() else source
    url = link.split('#')[0]
    if name in ('north','venlo'):
        url = 'https://api.openalex.org/works/' + url
    target = cache / name
    if not target.exists():
        with urlopen(url, timeout=40) as response:
            target.write_bytes(response.read())
    data = target.read_bytes()
    if source.isdigit():
        page = int(link.split('#page=')[1])
        if page != int(source)+16:
            sys.exit('Check FAO page offset')
        with pymupdf.open(stream=data, filetype='pdf') as pdf:
            text = pdf[page-1].get_text()
    elif source in ('north','venlo'):
        work = json.loads(data)
        if work['doi'].lower()!=link.lower():
            sys.exit('Unexpected DOI for '+source)
        words = work['abstract_inverted_index']
        text = ' '.join(w for _,w in sorted((n,w) for w,nums in words.items() for n in nums))
    else:
        text = ' '.join(BeautifulSoup(data,'html.parser').stripped_strings)
    return ' '.join(text.split())

expected = {}
for key, record in records.items():
    for table,field in [('TERRAIN_AGRO','note'),('TERRAIN_METADATA','desc')]:
        expected[table+'['+key+'].'+field] = (key,field)
seen = {}
for position,name,old,current,status,location,terms,scope,link in rows:
    key,field = expected.pop(position)
    record = records[key]
    if key not in seen:
        seen[key] = link,source_text(record['source'],link)
    url,text = seen[key]
    if (status!='修订后有据' or url!=link or name!=record['name'] or location!=record['location']
            or current!=record[field] or old!=record['prior'+field.title()] or not scope
            or terms!=' / '.join(record['terms']) or not link.startswith('https://')):
        sys.exit('Review export mismatch at '+position)
    for phrase in record['terms']:
        if phrase not in text:
            sys.exit('Recheck passage at '+position+': '+phrase)
print('PASS',len(rows),'fields,',len(seen),'locations,',sum(len(r['terms']) for r in records.values()),'passages')
