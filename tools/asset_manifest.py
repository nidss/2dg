"""สร้าง assets.js: รายชื่อภาพทั้งหมดพร้อมรหัสเนื้อหา ไฟล์ไหนเปลี่ยน รหัสเปลี่ยน ผู้เล่นโหลดใหม่เฉพาะไฟล์นั้น
วิธีใช้: python3 tools/asset_manifest.py (to_webp.py และ import_assets.py เรียกให้เองตอนจบ)
"""
import hashlib, json, re
from pathlib import Path

root = Path(__file__).resolve().parent.parent

def write():
    files = sorted(f for f in (root / 'assets').rglob('*') if f.suffix in ('.webp', '.jpg'))
    data = {f.relative_to(root / 'assets').as_posix(): hashlib.md5(f.read_bytes()).hexdigest()[:8] for f in files}
    text = 'const ASSETS = ' + json.dumps(data, separators=(',', ':')) + ';\n'
    (root / 'assets.js').write_text(text, 'utf-8')
    # index.html ต้องชี้รายชื่อชุดใหม่ ไม่งั้นเบราว์เซอร์อาจใช้ assets.js เก่าที่จำไว้
    page = root / 'index.html'
    page.write_text(re.sub(r'assets\.js\?v=\w+', 'assets.js?v=' + hashlib.md5(text.encode()).hexdigest()[:8], page.read_text('utf-8')), 'utf-8')
    return len(data)

if __name__ == '__main__':
    print(write(), 'ไฟล์')
