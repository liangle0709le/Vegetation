"""Check published classroom CSVs against saved article text and annual calendars.

python scripts/check-rotation.py dist umair.txt zhu.txt path/to/calendars [path/to/developer-audit]
Supply article plain text with Table 3 in row order and T2010c.txt ... T2013c.txt, T2026c.txt and T2027c.txt
from https://www.hko.gov.hk/tc/gts/time/calendar/text/files/ .
"""
from datetime import date, datetime, timedelta
from pathlib import Path
import csv
import re
import sys

folder, umair, zhu, calendars, *audit = map(Path,sys.argv[1:])
def read(name):
    with (folder / name).open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))

# Independent civil-day boundaries. A term ends the day before the next one.
terms = {}
mapping = {'驚蟄':'惊蛰','穀雨':'谷雨','小滿':'小满','芒種':'芒种','處暑':'处暑'}
for year in (2010,2011,2012,2013,2026,2027):
    raw=(calendars / f'T{year}c.txt').read_text(encoding='utf-8-sig')
    found = 0
    for line in raw.splitlines():
        fields=line.split()
        if len(fields)!=4 or not fields[0].startswith(str(year)+'年'):
            continue
        name=fields[-1]
        terms[datetime.strptime(fields[0],'%Y年%m月%d日').date()]=mapping.get(name,name)
        found+=1
    assert found==24,(year,found)
bounds=sorted(terms)
intervals={start:(end-timedelta(days=1),terms[start]) for start,end in zip(bounds,bounds[1:])}
table=read('Solar-terms.csv')
assert len(table)==72
for r in table:
    start=date.fromisoformat(r['起日'])
    assert intervals[start]==(date.fromisoformat(r['末日']),r['节气']),r
    assert r['起日历表'].endswith(f'T{start.year}c.txt')
    assert r['下一节气历表'].endswith('T'+str((intervals[start][0]+timedelta(days=1)).year)+'c.txt')
    other=date.fromisoformat(r['对照起日'])
    assert other.year==(2027 if start.month==1 else 2026)
    assert terms[other]==r['节气'] and other.month==start.month
    assert int(r['对照日号减原日号（天）'])==other.day-start.day
    assert r['对照历表'].endswith(f'T{other.year}c.txt')
assert len(set(r['对照起日'] for r in table))==24
for year in ('2010','2011','2012'):
    starts=[r['起日'] for r in table if r['轮作年度起始年']==year]
    assert len(set(starts))==24 and starts==sorted(starts)

def text(path):
    return ' '.join(path.read_text(encoding='utf-8-sig').split())

article=text(umair)
assert '10.3389/fpls.2017.01667' in article
section=article.split('Management measures Wheat Corn Wheat Corn Wheat Corn Sowing date ')[1].split('Seed density')[0]
sown,cut=[[datetime.strptime(v,'%d/%m/%Y').date() for v in part.split()] for part in section.split('Harvest date')]
assert len(sown)==len(cut)==6
paper=text(zhu)
assert '10.1371/journal.pone.0088900' in paper
def extract(phrase):
    snippet=paper.split(phrase)[1].split('respectively')[0]
    matches=re.findall(r'[A-Z][a-z]+ [0-9]+, 20[0-9]{2}',snippet)
    assert len(matches)==2,phrase
    return [datetime.strptime(t,'%B %d, %Y').date() for t in matches]
wheat=extract('wheat was harvested on')
plant=extract('Rice was transplanted at about')
rice=extract('rice was harvested on')
sow=extract('wheat was sown on')
expected=[[cut[i],sown[i+1],cut[i+1],sown[i+2]] for i in (0,2)]
expected.extend([[wheat[0],plant[0],rice[0],sow[1]],[wheat[1],plant[1],rice[1]]])
rows=read('Rotation.csv')
assert len(rows)==15
for i,letter in enumerate('ABCD'):
    group=[r for r in rows if r['田块']==letter]
    assert [r['日期'] for r in group]==[v.isoformat() for v in expected[i]]
    for j,r in enumerate(group):
        when=expected[i][j]
        start=max(t for t in bounds if t<=when)
        assert (r['所在节气'],r['节气起日'],r['节气末日'])==(terms[start],start.isoformat(),intervals[start][0].isoformat())
        assert r['距本次收获的天数']==(str((when-expected[i][j-1]).days) if j%2 else '')
        assert r['农事']==['收小麦','播玉米' if i<2 else '插秧','收玉米' if i<2 else '收水稻','播小麦'][j]
        assert r['论文'].split('doi.org/')[1] in (article if i<2 else paper)
print('Parsed 144 HKO dates, verified 72 intervals, 72 calendar comparisons, 15 events, 7 day differences. No inferred D sowing date.')

# Compare archived presets separately. Never ship the legacy table as class data.
if audit:
    root, = audit
    with (root/'Legacy-fields.csv').open(encoding='utf-8-sig',newline='') as f:
        old={r[1]:int(r[3]) for r in csv.reader(f) if r[0]=='节气预设' and r[2]=='dayOfYear'}
    assert len(old)==24
    review=[]
    for d in bounds:
        # 2027 supplies the two January terms for the comparison cycle only.
        if d.year==2027:
            continue
        name=terms[d]
        n=d.timetuple().tm_yday
        diff=old[name]-n
        review.append([name,d.year,old[name],d.isoformat(),n,diff,'不同' if diff else '相同',
                       f'https://www.hko.gov.hk/tc/gts/time/calendar/text/files/T{d.year}c.txt',
                       '1 月 1 日为第 1 天。不能把旧演示预设当作当年节气日期。'])
    assert len(set((r[0],r[1]) for r in review))==len(review)==120
    with (root/'Term-day-review.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(['节气','公历年','旧年内序号','香港天文台日期','当天年内序号','旧值减历表（天）','核对','历表','范围'])
        writer.writerows(review)
    print('Legacy presets compared:',len(review),'date differences:',sum(r[5]!=0 for r in review))
