"""Extract three synchronized records at each full hour (openpyxl, Python 3).
From Petropoulou et al., 2023, 4TU ResearchData, CC BY 4.0, doi:10.4121/21960932.v1
Pass a directory containing the unmodified '2nd Experiment' Weather.xlsx and
TimeSeries/{reference,cva}/GreenhouseClimate.xlsx. No model parameters.
"""
import datetime as dt
from decimal import Decimal, ROUND_HALF_UP
import hashlib
import json
from pathlib import Path
import sys
import openpyxl

root = Path(sys.argv[1])
inputs = {
    'Weather.xlsx': '7ee41e0f492ad7c5bc1d478e6015db44864a40dd25c37c4c4f0c8dca188b7451',
    'TimeSeries/reference/GreenhouseClimate.xlsx': '08f445c5e94f3e829a88390ea59857c872af967963f47282d796d75428fefdca',
    'TimeSeries/cva/GreenhouseClimate.xlsx': '003c9b4acdb021a22448d48911427d513e22a65c452b8a78b22e7433568cbee4',
}
start = dt.datetime(2022, 5, 2)
# Last complete shared calendar day is 9 June. Keep workbook clock labels.
count = 39 * 24

def tenths(value):
    if value is None:
        return None
    assert isinstance(value, (float, int))
    return int((Decimal(str(value))*10).to_integral_value(rounding=ROUND_HALF_UP))

def extract(path, digest):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    worksheet = book['Sheet1']
    rows = worksheet.values
    headings = [str(x).strip() for x in next(rows)]
    units = next(rows)
    met = path.name == 'Weather.xlsx'
    fields = ['Tout','Rhout'] if met else ['Tair','Rhair','VentLee','VentWind']
    indices = [headings.index(name) for name in fields]
    assert indices == ([1,2] if met else [1,2,5,6])
    assert '°C' in units[1] and '%' in units[2]
    out = []
    for i,row in enumerate(rows):
        if i > count*12:
            break
        if i == count*12:
            assert row[0] >= start + dt.timedelta(hours=count) - dt.timedelta(seconds=1)
            break
        if i % 12:
            continue
        # Excel serial fractions in the weather log can fall slightly before HH:00.
        assert abs((row[0] - start - dt.timedelta(hours=len(out))).total_seconds()) < 1
        out.append([tenths(row[j]) for j in indices])
    book.close()
    assert len(out) == count
    return out

sheets = [extract(root/name, digest) for name,digest in inputs.items()]
hours = [out + ref + cva for out,ref,cva in zip(*sheets, strict=True)]
assert [(i,j) for i,row in enumerate(hours) for j,v in enumerate(row) if v is None] == [(86,4),(86,5)]
text = json.dumps(hours, separators=(',',':')) + '\n'
dest = Path(__file__).resolve().parents[1]/'src/school/houseHours.json'
if '--check' in sys.argv:
    assert dest.read_text(encoding='utf8') == text
else:
    dest.write_text(text,encoding='utf8')
print('Verified', len(hours), 'aligned timestamps from', len(inputs), 'source workbooks')

