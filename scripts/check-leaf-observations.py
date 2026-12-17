"""Verify the named UC IPM pages and the quoted visual evidence in Damage."""
import json
from pathlib import Path
from bs4 import BeautifulSoup
import subprocess
import sys

folder = Path(sys.argv[1])
folder.mkdir(parents=True, exist_ok=True)
records = json.loads(Path(__file__).with_name("leaf-observations.json").read_text("utf8"))
extra = {
    "diamondback-moth": ["Older larvae chew small holes"],
    "grain-aphid": ["golden yellow streaking on the leaves"],
    "beet-armyworm": ["serious economic damage to cole crops is uncommon"],
    "wheat-aphid": ["It causes little injury"]
}
for key, latin, _, slug, title, _, text, _ in records:
    target = folder / (slug.replace("/", "-") + ".html")
    if not target.exists() or "--refresh" in sys.argv:
        subprocess.run(["curl","-fsSL","--max-time","30","https://ipm.ucanr.edu/agriculture/"+slug+"/","-o",str(target)],check=True)
    soup = BeautifulSoup(target.read_bytes(),"html.parser")
    assert soup.title.get_text(strip=True).startswith(title+" / "), key
    assert latin in [i.get_text(strip=True) for i in soup.select("i,em")], key
    heading = next(x for x in soup.select("h2,h3,h4") if x.get_text(strip=True)=="Damage")
    passage = " ".join(heading.find_next("p").get_text(" ",strip=True).split())
    for fragment in [text,*extra.get(key,[])]:
        assert fragment in passage, (key,fragment)
    print("PASS",key)
