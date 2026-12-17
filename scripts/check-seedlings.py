"""Check captions and PROTA text, not the artistic interpretation of leaf shapes.
Usage: python scripts/check-seedlings.py [directory of cached HTML] (requires bs4).
"""
import json
import subprocess
import sys
from pathlib import Path
from bs4 import BeautifulSoup

code = "import {seedlingRefs} from './src/atlas/seedlingRefs.js'; console.log(JSON.stringify(seedlingRefs))"
refs = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code],
                                        cwd=Path(__file__).resolve().parents[1]))
photos = {'cucumber': '20687', 'lettuce': '20572', 'tomato': '19420'}
evidence = {
    'eggplant': ('Solanummelongena', 'Seedling with epigeal germination; cotyledons up to 2.5 cm × 1 cm.'),
    'soybean': ('Glycine_max', 'cotyledons thick and fleshy, yellow or green'),
    'rapeseed': ('Brassica_napus', 'cuneate at base, notched at apex'),
    'sunflower': ('sunCornell', 'Cotyledons are oblong, hairless'),
    'cotton': ('ncc119', 'true leaf begins to appear between the cotyledons')
}
for name, ref in refs.items():
    url = ref['url']
    if len(sys.argv) > 1:
        key = evidence[name][0] if name in evidence else url.rstrip('/').split('/')[-1]
        html = (Path(sys.argv[1]) / (key + '.html')).read_bytes()
    else:
        html = subprocess.check_output(['curl', '-fsSL', '--max-time', '35', url])
    page = BeautifulSoup(html, 'html.parser')
    if name in evidence:
        text = ' '.join(' '.join(page.stripped_strings).split())
        assert evidence[name][1] in text, name
        if name == 'cotton':
            for letter in 'AB':
                assert page.find('img', alt='1st true leaf ' + letter)
    else:
        image = page.find('img', attrs={'data-image-id': photos[name]})
        assert image and image['data-caption'] + ' · ' + image['data-attrib'] in ref['credit']
    print('PASS', name, ref['credit'])
