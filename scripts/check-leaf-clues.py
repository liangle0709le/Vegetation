"""Check the published descriptions used for the leaf comparison.
Run with Python and bs4. Optional argument: directory containing cached HTML.
"""
import json
import subprocess
import sys
from pathlib import Path
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parents[1]
code = "import {references} from './src/school/healthData.js'; console.log(JSON.stringify(references));"
refs = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code], cwd=root))
evidence = {
    'mildew': ('uw', ['white, powdery appearance', 'Powdery mildews are caused by many closely related fungi']),
    'downyLeaf': ('nc', ['angular, yellow to brown lesions on top of the leaves that are restricted by leaf veins']),
    'downyClass': ('cor2', ['which is an oomycete pathogen, otherwise known as a water mold'])
}
for key, (cache, fragments) in evidence.items():
    url, university, title, section = refs[key]
    data = ((Path(sys.argv[1]) / (cache+'.html')).read_bytes() if len(sys.argv)>1 else
            subprocess.check_output(['curl','-fsSL','--max-time','30',url]))
    page = BeautifulSoup(data,'html.parser')
    text = ' '.join(' '.join(page.stripped_strings).split())
    assert title in text, title
    for phrase in fragments:
        assert phrase in text, (key, phrase)
    print('PASS', key, university, section)
