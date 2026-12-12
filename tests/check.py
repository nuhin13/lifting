from pathlib import Path
from html.parser import HTMLParser
import re
class Check(HTMLParser):
 def __init__(self):
  super().__init__();self.ids=set();self.targets=set()
 def handle_starttag(self,t,a):
  d=dict(a)
  if "id" in d:
   assert d['id'] not in self.ids,d['id']
   self.ids.add(d['id'])
  if d.get("href","").startswith("#"): self.targets.add(d['href'][1:])
  if t=="script" or t=="link":assert (Path("docs")/(d.get("src") or d["href"])).is_file()
h=Path('docs/index.html').read_text()
p=Check();p.feed(h)
assert not p.targets-p.ids,p.targets-p.ids
assert {f'd{i}' for i in range(1,61)}<=p.ids
assert h.count('<article ')==60
assert len(re.findall('class=score',h))==8
refs=set(re.findall(r"\$\('([A-Za-z0-9_]+)'\)",Path('docs/app.js').read_text()))
assert not refs-p.ids,refs-p.ids
print('Passed: static references, navigation, 60 daily plans, 8 mocks.')
