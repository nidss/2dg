"""ดึงเฉพาะไฟล์ที่เกมใช้จากชุด Sprites-V3 (แตก ZIP แล้ว)
วิธีใช้: python3 tools/import_assets.py <โฟลเดอร์ที่แตก ZIP>
"""
import csv, json, shutil, sys
from pathlib import Path
from PIL import Image

src, root = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
m = json.loads((src / 'manifest.json').read_text('utf-8-sig'))
HERO = 'idle run jump fall jab cross uppercut kick airKick attack hit prone A1'.split()

def clips(items, keys, folder):
    out = {}
    for c in items:
        if keys and c['key'] not in keys:
            continue
        dst = root / 'assets' / folder / Path(c['file']).name
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src / c['file'], dst)
        out[c['key']] = {'n': c['count'], 'fps': c['fps'], 'name': c.get('name', '')}
    return out

data = {'heroes': [], 'monsters': []}
for h in m['heroes']:
    data['heroes'].append({'id': h['id'], 'name': h['name'], 'job': h['job'], 'color': h['color'],
                           'clips': clips(h['clips'], HERO, 'heroes/' + h['id'])})
for b in m['monsters']:
    data['monsters'].append({'code': b['code'], 'name': b['name'], 'map': b['map'], 'region': b['region'],
                             'boss': b['town'], 'color': b['colors'][0],
                             'clips': clips(b['clips'], None, 'monsters/' + b['code'])})
for art in (src / 'art').glob('*.png'):
    if art.stem != 'world':
        Image.open(art).convert('RGB').save(root / 'assets/bg' / (art.stem + '.jpg'), quality=85)
(root / 'data.js').write_text('const DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf-8')
