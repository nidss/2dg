"""แปลงชีต PNG จาก render.js เป็น WebP ลง assets/
วิธีใช้: python3 tools/art/to_webp.py <โฟลเดอร์ที่ render.js เขียน>
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image

src, dst = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / 'assets'

def conv(f):
    o = (dst / f.relative_to(src)).with_suffix('.webp')
    o.parent.mkdir(parents=True, exist_ok=True)
    Image.open(f).save(o, quality=80, alpha_quality=90, method=6)

if __name__ == '__main__':
    with ProcessPoolExecutor() as ex:
        list(ex.map(conv, src.rglob('*.png')))
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    import asset_manifest
    asset_manifest.write()
