"""Verify the DWD observation subset, or recreate it from the original text files.

DWD Climate Data Center (CDC) v007, annual reporters, recent. Retrieved
2026-12-14. Source URLs and CC BY 4.0 attribution are in the extract.
Run with no arguments to check the archive. A directory argument checks
against originals. --write intentionally refreshes both local snapshots.
"""
from pathlib import Path
from datetime import date
from hashlib import sha256
import json
import argparse

root = Path(__file__).resolve().parents[1]
archive = root / 'scripts/dwd-extract.json'
target = root / 'src/school/observations.json'
base = 'https://opendata.dwd.de/climate_environment/CDC/'
folder = base + 'observations_germany/phenology/annual_reporters/'
sites = [13005, 19038, 14252, 10261, 12306, 13475]
vines = [13951, 19038, 13626, 10261, 10449, 9401]
plant = 'Landwirtschaft_Kulturpflanze'
fruit = 'Obst'
vine = 'Weinrebe'
defs = {'crops': plant, 'fruit': fruit, 'vine': vine}
specs = {
 'wheat': ('crops', 'Winterweizen', 202, [10,12,15,18,19,21,24]),
 'maize': ('crops', 'Mais', 215, [10,12,67,65,19,21,24]),
 'rapeseed': ('crops', 'Winterraps', 205, [10,12,14,17,5,22,24]),
 'sunflower': ('crops', 'Sonnenblume', 209, [10,12,16,17,5,24]),
 'apple': ('fruit', 'Apfel_fruehe_Reife', 311, [3,5,6,7,29]),
 'pear': ('fruit', 'Birne_fruehe_Reife', 321, [5,6,7,29]),
 'cherry': ('fruit', 'Suesskirsche_fruehe_Reife', 331, [5,6,7,29]),
 'grape': ('vine', 'Weinrebe_fruehe_Reife', 411, [3,5,6,7,42,30])
}
def directory(group):
    return folder + group + '/recent/'

def definition(group):
    return directory(group) + 'PH_Beschreibung_Phasendefinition_Jahresmelder_' + defs[group] + '.txt'

def source(group, name):
    return directory(group) + 'PH_Jahresmelder_' + defs[group] + '_' + name + '_akt.txt'

def wanted_year(obj, phase):
    return 2024 if obj in (202,205) and phase in (10,12,14) else 2025

def extract(directory_path):
    snap = {'credit':'DWD Climate Data Center (CDC), annual reporters, recent, v007, 2026-12-14. Selected fields and rows, normalized whitespace.',
            'license':'https://creativecommons.org/licenses/by/4.0/',
            'terms':base+'Terms_of_use.pdf','files':{}}
    def select(url, predicate, end):
        raw = (directory_path / url.split('/')[-1]).read_bytes()
        lines = raw.decode('latin1').splitlines()
        parts = [[x.strip() for x in line.split(';')[:end]] for line in lines]
        snap['files'][url] = {'sha256':sha256(raw).hexdigest(), 'fields':parts[0],
                            'rows':[r for r in parts[1:] if r[0].isdigit() and predicate(r)]}
    select(station_url, lambda r:int(r[0]) in sites + vines, 2)
    for group in defs:
        pairs = {(obj,p) for g,_,obj,phases in specs.values() if g == group for p in phases}
        select(definition(group),lambda r:(int(r[0]),int(r[2])) in pairs,7)
    for key,(group,name,obj,phases) in specs.items():
        stations = vines if key=='grape' else sites
        def keep(r):
            station,year,qn,code,phase,stamp,qb = map(int,r[:7])
            return (station in stations and code==obj and phase in phases and
                    qn==10 and qb==1 and stamp//10000==wanted_year(obj,phase))
        select(source(group,name),keep,7)
    return snap

station_url = base + 'help/PH_Beschreibung_Phaenologie_Stationen_Jahresmelder.txt'
def build(snap):
    def rows(url):
        return snap['files'][url]['rows']
    stations = dict(rows(station_url))
    if len(stations)!=len(set(sites+vines)):
        raise ValueError('Check station metadata')
    data = {}
    for key,(group,name,obj,phases) in specs.items():
        info = {}
        for code,plant_name,phase,title,meaning,bbch,note in rows(definition(group)):
            if int(code)==obj:
                info[int(phase)] = [title,bbch]
        dates = {}
        for station,year,qn,code,phase,stamp,qb in rows(source(group,name)):
            phase = int(phase)
            when = date.fromisoformat(stamp[:4]+'-'+stamp[4:6]+'-'+stamp[6:])
            if not (qn=='10' and qb=='1' and int(code)==obj and when.year==wanted_year(obj,phase)
                    and int(year)==when.year and (station,phase) not in dates):
                raise ValueError((key, station, phase, stamp))
            dates[station,phase] = when.isoformat()
        ordered = vines if key=='grape' else sites
        periods = [[s,[dates[str(s),p] for p in phases]] for s in ordered]
        if len(dates)!=6*len(phases) or any(t!=sorted(set(t)) for s,t in periods):
            raise ValueError('Check date order for '+key)
        data[key] = {'group':group,'object':obj,'file':source(group,name),'definitions':definition(group),
                    'phases':[[p,*info[p]] for p in phases],'periods':periods}
    return {'credit':snap['credit'],'terms':snap['terms'],'license':snap['license'],
            'metadata':station_url,'stations':stations,'crops':data}

parser=argparse.ArgumentParser()
parser.add_argument('directory',nargs='?',type=Path)
parser.add_argument('--write',action='store_true')
args=parser.parse_args()
snap=extract(args.directory) if args.directory else json.loads(archive.read_text(encoding='utf8'))
dataset=build(snap)
if args.write:
    for path,value in [(archive,snap),(target,dataset)]:
        path.write_text(json.dumps(value,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
else:
    if snap!=json.loads(archive.read_text(encoding='utf8')) or dataset!=json.loads(target.read_text(encoding='utf8')):
        raise SystemExit('Source or snapshot changed. Review the differences before updating.')
print('DWD verified:',len(dataset['crops']),'crops,',len(dataset['stations']),'stations,',
      sum(len(r) for entry in dataset['crops'].values() for _,r in entry['periods']),'observations')
