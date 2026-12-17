"""Re-extract all Monty-028DH observations from Nelson et al. (2014), Table S3.
https://journals.plos.org/plosone/article/file?type=supplementary&id=info:doi/10.1371/journal.pone.0102611.s008
Requires openpyxl. Usage: python scripts/check-bloom.py TableS3.xlsx [--write]
"""
import json
import sys
from pathlib import Path
from openpyxl import load_workbook

book = load_workbook(sys.argv[1], read_only=True, data_only=True)
rows = list(book['Table S3'].values)
book.close()
assert len(rows) == 804
assert [rows[3][i] for i in (0,1,2,3,9)] == ['EXPT','TRT','UNIT','ID','DTF (days)']
items = []
for line, (bench, group, unit, name, *rest) in enumerate(rows[4:], 5):
    if name != 'Monty-028DH':
        continue
    day = rest[5]
    assert bench in ('LD1','LD2','SD1','SD2') and group == bench[:2]
    assert isinstance(day,int) and day > 0
    items.append([bench, unit, day, line])
assert len(items) == 8
assert all(sum(r[0] == bench for r in items) == 2 for bench in ('LD1','LD2','SD1','SD2'))
target = Path(__file__).resolve().parents[1] / 'src/school/bloomSamples.json'
if '--write' in sys.argv:
    target.write_text('[\n' + ',\n'.join('  ' + json.dumps(r) for r in items) + '\n]\n',encoding='utf8')
assert items == json.loads(target.read_text(encoding='utf-8-sig'))
print('Verified all 8 Monty-028DH records in 800 source rows', items)
