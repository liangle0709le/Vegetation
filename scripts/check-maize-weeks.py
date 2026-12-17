"""Compare agridat tab-separated records and Rdatasets CSV with the lesson."""
import csv
import json
import sys
from datetime import date
from pathlib import Path

if len(sys.argv) != 3:
    sys.exit('Usage: python scripts/check-maize-weeks.py kreusler.maize.txt kreusler.maize.csv')
source = Path(__file__).resolve().parents[1] / 'src' / 'school' / 'maizeWeeks.json'
expected = json.loads(source.read_text(encoding='utf-8-sig'))
months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
for path, sep in zip(sys.argv[1:], ['\t', ',']):
    rows = []
    with open(path, encoding='utf-8-sig', newline='') as file:
        for index, item in enumerate(csv.DictReader(file, delimiter=sep), 1):
            if item['gen'] != 'Badischer':
                continue
            day, month, year = item['date'].split()
            when = date(int(year), months.index(month) + 1, int(day))
            if not 0 <= (when - date(when.year, 6, 4)).days < 91:
                continue
            if int(item.get('rownames', index)) != index or item['year'] != year:
                sys.exit(f'Check row {index} in {path}')
            values = [None if item[key] in ('NA', '') else float(item[key])
                      for key in ('plantheight', 'tassel', 'grain')]
            rows.append([index, when.isoformat(), *values])
    if rows != expected or len(rows) != 52:
        sys.exit(f'Check source {path}')
    print(path, len(rows), 'verified')
