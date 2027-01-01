'use strict';
// ปุ่มควบคุมบนจอสัมผัส: จอยซ้าย ปุ่มโจมตีและช่องสกิลฝั่งขวา ช่องยากลางล่าง
// อยู่นอก #wrap จึงใช้พื้นที่ขอบจอที่เหลือข้างเกมได้ ไม่บังฉาก
const pad = { id: null, x: 0, y: 0, dir: '' };
const ARROWS = { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown' };

// แปลงตำแหน่งนิ้วเป็นปุ่มลูกศร 8 ทิศ เอียงเล็กน้อยตอนวิ่งจะไม่เผลอเกาะเชือก
function stickDir(x, y) {
  if (Math.hypot(x, y) < 0.28) return '';
  const ax = Math.abs(x), ay = Math.abs(y);
  return (ax > ay * 0.5 ? (x < 0 ? 'l' : 'r') : '') + (ay > ax * 0.8 ? (y < 0 ? 'u' : 'd') : '');
}
function setStick(dir) {
  if (dir === pad.dir) return;
  for (const k in ARROWS) {
    const on = dir.includes(k);
    if (on && !pad.dir.includes(k)) down(ARROWS[k]); else if (!on && pad.dir.includes(k)) keys[ARROWS[k]] = false;
  }
  pad.dir = dir; $('stick').dataset.dir = dir;
}
function dropStick() {
  setStick(''); pad.id = null;
  $('stick').classList.remove('on'); $('stick').style.transform = $('knob').style.transform = '';
}
function moveStick(e) {
  const s = $('stick'), R = s.offsetWidth * 0.42;
  let dx = e.clientX - pad.x, dy = e.clientY - pad.y; const d = Math.hypot(dx, dy);
  // นิ้วเลยขอบ ฐานจอยเลื่อนตาม กลับทิศได้ทันทีไม่ต้องลากย้อนไกล
  if (d > R * 1.35) { const k = 1 - R * 1.35 / d; pad.x += dx * k; pad.y += dy * k; dx -= dx * k; dy -= dy * k; }
  const k = Math.min(1, R / (Math.hypot(dx, dy) || 1));
  s.style.transform = `translate(${pad.x - pad.x0}px,${pad.y - pad.y0}px)`;
  $('knob').style.transform = `translate(${dx * k}px,${dy * k}px)`;
  setStick(stickDir(dx / R, dy / R));
}
$('zone').addEventListener('pointerdown', e => {
  e.preventDefault(); if (pad.id !== null) return;
  const s = $('stick'), r = s.getBoundingClientRect(), h = r.width / 2;
  // ฐานจอยโผล่ตรงที่วางนิ้ว
  pad.id = e.pointerId; pad.x0 = r.left + h; pad.y0 = r.top + h;
  pad.x = Math.max(h, e.clientX); pad.y = Math.min(innerHeight - h, e.clientY);
  s.classList.add('on'); moveStick(e);
});
addEventListener('pointermove', e => { if (e.pointerId === pad.id) moveStick(e); });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { if (e.pointerId === pad.id) dropStick(); });
addEventListener('blur', dropStick);
$('pad').addEventListener('contextmenu', e => e.preventDefault());

document.querySelectorAll('#acts button').forEach(b => {
  b.addEventListener('pointerdown', () => b.classList.add('on'));
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('on'));
});
// ปุ่มเสย = กดลง + ต่อย ในปุ่มเดียว
$('launch').addEventListener('pointerdown', e => { e.preventDefault(); pressed.KeyJ = 'low'; });

// เต็มจอ (iPhone ไม่รองรับ จึงซ่อนปุ่ม)
const root = document.documentElement;
$('full').hidden = !document.fullscreenEnabled;
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) return await document.exitFullscreen();
    await root.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape');
  } catch { /* บางเครื่องล็อกแนวจอไม่ได้ เต็มจออย่างเดียวก็พอ */ }
};

// เรียกเมื่อหน้าจอ UI เปลี่ยน: ย้ายช่องปุ่มลัดระหว่างแผงสัมผัสกับแถบล่าง และใช้รูปของที่สวมอยู่เป็นไอคอน
function syncPad() {
  if (!TOUCH) return;
  const off = state !== 'play' || !!ui.open;
  $('pad').hidden = off; if (off) dropStick();
  hotEls.forEach((b, i) => { const to = $(ui.open ? 'hotbar' : i < 4 ? 'pots' : 'arts'); if (b.parentNode !== to) to.append(b); });
  const art = { icJ: 'gloves', icK: 'boots', icU: 'gloves', icL: 'weapon' };
  for (const id in art) {
    const s = art[id], it = player.eq[s], src = itemIcon(it || { slot: s, tier: 0, job: player.hero.id });
    if ($(id).name !== src) { $(id).name = src; $(id).src = url(src); }
  }
}

boot();
