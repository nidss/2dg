// วาดสไปรต์เวกเตอร์เป็นชีต PNG 2 เท่า (ช่องละ 384 px) ผ่าน Chromium
// ใช้: node tools/art/render.js <โฟลเดอร์ปลายทาง> [ตัวกรอง เช่น heroes/jian]
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const H = require('./heroes'), B = require('./beasts');
const out = path.resolve(process.argv[2]), only = process.argv[3] || '';
const IDS = ['jian', 'fan', 'lotus', 'rifle', 'shade', 'tiger'];
const CLIPS = 'idle run jump fall jab cross uppercut kick airKick attack hit prone climb cast A1 A2 A3 A4 A5 A6'.split(' ');
const jobs = [];
// ท่าที่เล่นวนใช้เฟรมย่อย 3 เท่า ท่าอื่น 2 เท่า เรียงแถวละ 8 ช่อง (ต้องตรงกับ sub ใน import_assets.py)
const LOOPS = ['idle', 'run', 'climb', 'move'], sub = c => LOOPS.includes(c) ? 3 : 2;
const sheet = (fn, s) => H.svg(1536, 192 * s, H.seq(8 * s, i => H.g(i % 8 * 192, Math.floor(i / 8) * 192, H.unify(fn(i / s)))));
const BOSS = ['M01', 'M08', 'M15', 'M22', 'M29', 'M36'];
// นักบวชมีท่า A1–A3 และใช้ท่า cast แทน ส่วนอาชีพอื่นไม่ใช้ cast
const has = (id, c) => id === 'lotus' ? !/A[456]/.test(c) : c !== 'cast';
IDS.forEach((id, n) => CLIPS.filter(c => has(id, c)).forEach(c => jobs.push([`heroes/${id}/${c}`, () => sheet(i => H.art(n, c, i), sub(c)), 1536, 192 * sub(c),
  // ขนาดช่องพอดีกับที่โชว์จริง ไม่เปลืองหน่วยความจำ: หน้าเลือกตัวละคร 320 px ในเกม 256 px
  ['idle', 'run'].includes(c) ? 320 / 192 : 256 / 192])));
B.roster.forEach((_, n) => ['idle', 'move', 'attack', 'hit', 'defeat'].forEach(c =>
{ const id = `M${String(n + 1).padStart(2, '0')}`; jobs.push([`monsters/${id}/${c}`, () => sheet(i => B.beast(n, c, i), sub(c)), 1536, 192 * sub(c), BOSS.includes(id) ? 2 : 1]); }));
try { for (const s of require('./scenery')) jobs.push([`scenery/${s.id}`, () => {
  const v = H.svg(s.w, s.h, s.draw());
  // พื้นต้องต่อกันเนียน จึงไล่เฉดแนวตั้งล้วน
  return s.id.endsWith('ground') ? v.replaceAll('x1=".3"', 'x1="0"').replaceAll('x2=".6"', 'x2="0"') : v;
}, s.w, s.h]); }
catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
for (const s of require('./icons')) jobs.push([s.id, () => H.svg(s.w, s.h, s.draw()), s.w, s.h]);
(async () => {
  const todo = jobs.filter(j => j[0].includes(only)), b = await chromium.launch();
  await Promise.all([0, 1, 2, 3].map(async () => {
    const pages = {};
    for (let j; (j = todo.shift());) {
      const k = j[4] || 2, p = pages[k] = pages[k] || await b.newPage({ deviceScaleFactor: k });
      await p.setViewportSize({ width: j[2], height: j[3] });
      await p.setContent('<style>body{margin:0}svg{display:block}</style>' + j[1]());
      const f = path.join(out, j[0] + '.png'); fs.mkdirSync(path.dirname(f), { recursive: true });
      await p.screenshot({ path: f, omitBackground: true });
    }
  }));
  await b.close();
})();
