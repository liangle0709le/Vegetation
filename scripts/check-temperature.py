"""Verify the source passages behind the temperature prompts. Requires Beautiful Soup, Node and curl.
python scripts/check-temperature.py [cache-directory]
No temperature in these horticulture examples calibrates a simulated crop.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import subprocess
import sys
import unicodedata
from bs4 import BeautifulSoup

root = Path(__file__).resolve().parents[1]
examples = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {contexts} from './src/school/temperatureSources.js';console.log(JSON.stringify(contexts))"
], cwd=root))
anchors = {
    'lettuce': ('lettuce2', ['soils reach 40 degrees F', 'Temperatures above 80 degrees F reduce seed germination']),
    'pepper': ('peppers2', ['Germinate seeds at 80°F', 'grow out at 65-75°F']),
    'strawberry': ('strawberries2', ['Day-neutrals initiate flower buds regardless of day length', 'too warm for dayneutrals to continue fruiting']),
    'tomato': ('tomatoes2', ['night temperatures lower than 50°F', 'day temperatures above 95°F', 'tomatoes do not set and flowers abort']),
    'eggplant': ('eggplant2', ['Tough skins generally form', 'day temperatures above 95°F', 'when plants are water stressed']),
    'maize': ('corn', ['Cold temperature injury', 'soil temperatures less than about 50F (10C)', 'wide daily swings'])
}


def normalize(text):
    return ' '.join(unicodedata.normalize('NFC', text).replace('º', '°').split())


def check(folder):
    folder.mkdir(parents=True, exist_ok=True)
    assert set(anchors) == set(examples)
    for crop, (name, passages) in anchors.items():
        url = examples[crop]['url']
        path = folder / (name + '.html')
        content = path.read_bytes() if path.exists() else subprocess.check_output(
            ['curl', '-fsSL', '--max-time', '30', '--retry', '1', url])
        text = normalize(BeautifulSoup(content, 'html.parser').get_text(' ', strip=True))
        for phrase in passages:
            if phrase not in text:
                raise ValueError(crop + ' missing ' + phrase)
        if not path.exists():
            path.write_bytes(content)
        print('PASS', crop, len(passages), url)


if len(sys.argv) == 2:
    check(Path(sys.argv[1]))
else:
    with TemporaryDirectory() as temp:
        check(Path(temp))
