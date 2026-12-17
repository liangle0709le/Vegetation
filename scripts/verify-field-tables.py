"""Verify DSSAT measurements against a local checkout of
https://github.com/DSSAT/dssat-csm-data at 99c95b340acb9515c2d0a8ab582f5fbbf076f345.
Run python scripts/verify-field-tables.py <dataset-directory> from the project root.
T tables are observations, not simulator output. The source X treatment codes
and A phenological dates are linked from the classroom. Missing values stay missing.
"""
import collections
import datetime as dt
import json
import statistics
import sys
from pathlib import Path

root = Path(sys.argv[1])
records = json.loads(Path('src/school/cropMeasurements.json').read_text('utf8'))
for crop, spec in records.items():
    path = root / spec['file']
    lines = path.read_text('latin-1').splitlines()
    fields = []
    groups = [collections.defaultdict(list) for _ in spec['rows']]
    for line in lines:
        if line.startswith('@'):
            fields = line.split()
        if not fields or not line.strip() or not line.split()[0].isdigit():
            continue
        r = dict(zip(fields, line.split()))
        treatment = int(r['@TRNO'])
        value = r.get(spec['col'], '.')
        if not 1 <= treatment <= len(groups) or value in ('.', '-99'):
            continue
        date = r['DATE']
        year = int(date[:2])
        year += 1900 if year > 40 else 2000
        iso = dt.date(year, 1, 1) + dt.timedelta(days=int(date[-3:])-1)
        groups[treatment-1][iso.isoformat()].append(float(value))
    dates = sorted(set.intersection(*(set(g) for g in groups)))
    assert dates == spec['dates'], (crop, dates)
    for group, row in zip(groups, spec['rows']):
        factor = 100 if spec['col']=='CHTD' else 1
        expected = [round(statistics.mean(group[d])*factor, 3) for d in dates]
        assert expected == row[1:], (crop, row[0], expected)
    print(crop, len(dates), 'dates verified')
