"""Verify public taxonomic fields only. Accept a directory of /v1/species/{key}
JSON responses or run with no arguments for a fresh GBIF comparison.
"""
from pathlib import Path
import json
import sys
import subprocess

root = Path(__file__).parent
groups = json.loads((root / 'gbif-plant-groups.json').read_text(encoding='utf-8-sig'))
names = json.loads((root / 'gbif-plant-names.json').read_text(encoding='utf-8-sig'))
assert groups['dataset'] == names['dataset']
assert groups['date'] == names['date']
fields = {'key','canonicalName','datasetKey','taxonomicStatus','rank','kingdom','kingdomKey','phylum','phylumKey'}
for key, row in groups['taxa'].items():
    assert key.isdecimal() and fields == set(row)
    path = 'https://api.gbif.org/v1/species/' + key
    data = ((Path(sys.argv[1]) / (key + '.json')).read_bytes() if len(sys.argv) > 1 else
            subprocess.check_output(['curl', '-fsSL', '--max-time', '20', path]))
    raw = json.loads(data)
    assert raw['key'] == int(key) and not raw.get('acceptedKey'), key
    assert raw['taxonomicStatus'] == 'ACCEPTED', key
    assert row == {k:raw[k] for k in fields}, path
    assert all(row[k] == v for k,v in names['taxa'][key].items()), key
print('PASS GBIF records:', len(groups['taxa']))
