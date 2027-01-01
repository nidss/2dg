"""สร้าง data.js และภาพฉากหลังจากชุด Sprites-V3 (แตก ZIP แล้ว) ส่วนสไปรต์สร้างด้วย tools/art
วิธีใช้: python3 tools/import_assets.py <โฟลเดอร์ที่แตก ZIP>
"""
import json, sys
from pathlib import Path
from PIL import Image

src, root = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
m = json.loads((src / 'manifest.json').read_text('utf-8-sig'))
HERO = 'idle run jump fall jab cross uppercut kick airKick attack hit prone climb cast A1 A2 A3 A4 A5 A6'.split()

# ท่า cast ใช้เฉพาะนักบวช
def hero_keys(h):
    return [k for k in HERO if k != 'cast' or h == 'lotus']

# จำนวนเฟรมย่อยต่อเฟรม ต้องตรงกับ tools/art/render.js
def sub(k):
    return 3 if k in ('idle', 'run', 'climb', 'move') else 2

def clips(items, keys):
    out = {}
    for c in items:
        if keys and c['key'] not in keys:
            continue
        out[c['key']] = {'n': c['count'], 'fps': c['fps'], 's': sub(c['key']), 'name': c.get('name', '')}
    return out

data = {'heroes': [], 'monsters': []}
for h in m['heroes']:
    data['heroes'].append({'id': h['id'], 'name': h['name'], 'job': h['job'], 'color': h['color'],
                           'clips': clips(h['clips'], hero_keys(h['id']))})
for b in m['monsters']:
    data['monsters'].append({'code': b['code'], 'name': b['name'], 'map': b['map'], 'region': b['region'],
                             'boss': b['town'], 'color': b['colors'][0],
                             'clips': clips(b['clips'], None)})
for art in (src / 'art').glob('*.png'):
    if art.stem != 'world':
        Image.open(art).convert('RGB').save(root / 'assets/bg' / (art.stem + '.jpg'), quality=85)
(root / 'data.js').write_text('const DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf-8')
import asset_manifest
asset_manifest.write()
