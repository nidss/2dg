'use strict';
// ---------- ไอเทม ----------
const USABLE = {
  hp1:  { name: 'ยาแดงขวดเล็ก', hp: 60, desc: 'ฟื้น HP 60' },
  hp2:  { name: 'ยาแดงขวดใหญ่', hp: 200, desc: 'ฟื้น HP 200' },
  sp1:  { name: 'ยาฟ้าขวดเล็ก', sp: 40, desc: 'ฟื้น SP 40' },
  sp2:  { name: 'ยาฟ้าขวดใหญ่', sp: 120, desc: 'ฟื้น SP 120' },
  elix: { name: 'ยาทิพย์ทองคำ', pct: 0.6, desc: 'ฟื้น HP และ SP 60%' },
};
const SLOTS = { weapon: 'อาวุธ', hat: 'หมวก', armor: 'ชุด', gloves: 'ถุงมือ', boots: 'รองเท้า', ring: 'แหวน' };
const WEAPON_NAME = { jian: 'กระบี่', fan: 'พัด', lotus: 'ไม้เท้า', rifle: 'ปืนยาว', shade: 'เคียวคู่', tiger: 'เขาสัตว์' };
const TIER_NAME = ['เหล็กกล้า', 'หยกขจี', 'คลื่นคราม', 'ผลึกม่วง', 'เพลิงตะวัน', 'ทองนภา'];
const TIER_LV = [1, 3, 5, 7, 9, 12];
const RARITY = [
  { name: 'ธรรมดา', color: '#8d86a3', mul: 1 }, { name: 'ดี', color: '#3fa95f', mul: 1.25 },
  { name: 'หายาก', color: '#3b82e0', mul: 1.6 }, { name: 'ล้ำค่า', color: '#c05be8', mul: 2.1 },
];
const STAT_NAME = { atk: 'พลังโจมตี', def: 'ป้องกัน', hp: 'HP สูงสุด', sp: 'SP สูงสุด', crit: 'คริติคอล', spd: 'ความเร็ว' };
const GEAR_BASE = {
  weapon: t => ({ atk: 5 + t * 6 }), hat: t => ({ def: 2 + t * 2, hp: 8 + t * 8 }), armor: t => ({ def: 4 + t * 3, hp: 12 + t * 12 }),
  gloves: t => ({ atk: 1 + t * 2, crit: 1 + t * 0.7 }), boots: t => ({ def: 1 + t, spd: 3 + t }), ring: t => ({ sp: 10 + t * 8, crit: 1 + t * 0.5 }),
};
const BAG_SIZE = 24, STACK = 99, HOT_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyQ', 'KeyE', 'KeyR', 'KeyU'];

const pick = a => a[Math.floor(Math.random() * a.length)];
function rollRarity(w) { let r = Math.random() * w.reduce((a, b) => a + b); return w.findIndex(v => (r -= v) < 0); }
function makeGear(tier, weights = [60, 27, 10, 3], slot = pick(Object.keys(SLOTS))) {
  const rar = Math.max(0, rollRarity(weights)), base = GEAR_BASE[slot](tier), stats = {};
  for (const k in base) stats[k] = Math.max(1, Math.round(base[k] * RARITY[rar].mul * (0.9 + Math.random() * 0.2)));
  return { slot, tier, rar, job: slot === 'weapon' ? player.hero.id : null, stats };
}
const itemName = it => it.slot ? `${it.slot === 'weapon' ? WEAPON_NAME[it.job] : SLOTS[it.slot]}${TIER_NAME[it.tier]}` : USABLE[it.id].name;
const itemIcon = it => `assets/items/${!it.slot ? it.id : it.slot === 'weapon' ? `weapon-${it.job}-${it.tier}` : `${it.slot}-${it.tier}`}.webp`;
const skillIcon = s => `assets/skills/${player.hero.id}-${s.key}.webp`;

// ---------- กระเป๋าและของสวมใส่ ----------
function addItem(it) {
  const b = player.bag;
  if (!it.slot) {
    const same = b.find(x => x && x.id === it.id && x.n + it.n <= STACK);
    if (same) { same.n += it.n; return dirty(); }
  }
  const i = b.indexOf(null);
  if (i < 0) return false;
  b[i] = it; return dirty();
}
const countItem = id => player.bag.reduce((a, x) => a + (x && x.id === id ? x.n : 0), 0);

function useItem(id) {
  const p = player, d = USABLE[id], i = p.bag.findIndex(x => x && x.id === id);
  if (i < 0 || p.hp <= 0 || p.potCd > 0) return false;
  const st = stats();
  const hp = d.pct ? st.hp * d.pct : d.hp || 0, sp = d.pct ? st.sp * d.pct : d.sp || 0;
  // ไม่เปลืองยาเมื่อค่าที่จะฟื้นเต็มอยู่แล้ว
  if ((!hp || p.hp >= st.hp) && (!sp || p.sp >= st.sp)) { toast('ค่าพลังเต็มอยู่แล้ว'); return false; }
  p.hp = Math.min(st.hp, p.hp + hp); p.sp = Math.min(st.sp, p.sp + sp); p.potCd = 0.8;
  if (hp) say(p.x - 30, p.y - 150, '+' + Math.round(hp), '#7dff9a');
  if (sp) say(p.x + 30, p.y - 190, '+' + Math.round(sp) + ' SP', '#8fd0ff');
  if (--p.bag[i].n <= 0) p.bag[i] = null;
  sfx('drink');
  return dirty();
}

function equip(i) {
  const p = player, it = p.bag[i];
  if (!it || !it.slot) return false;
  if (it.job && it.job !== p.hero.id) { toast('อาวุธนี้ใช้กับอาชีพอื่น'); return false; }
  if (p.lv < TIER_LV[it.tier]) { toast(`ต้องเลเวล ${TIER_LV[it.tier]} ขึ้นไป`); return false; }
  p.bag[i] = p.eq[it.slot] || null; p.eq[it.slot] = it;
  clampVitals(); sfx('equip');
  return dirty();
}
function unequip(slot) {
  const p = player, i = p.bag.indexOf(null);
  if (!p.eq[slot]) return false;
  if (i < 0) { toast('กระเป๋าเต็ม'); return false; }
  p.bag[i] = p.eq[slot]; p.eq[slot] = null; clampVitals();
  return dirty();
}
function clampVitals() { const s = stats(); player.hp = Math.min(player.hp, s.hp); player.sp = Math.min(player.sp, s.sp); }

// ---------- ค่าสถานะรวม ----------
const skillLv = key => player.sk[key] || 0;
const skillVal = (s, lv) => s.pct + s.up * (Math.max(1, lv) - 1);
function stats() {
  const p = player, s = { atk: 20 + 2 * (p.lv - 1), def: p.lv - 1, hp: 100 + 12 * (p.lv - 1), sp: 100 + 5 * (p.lv - 1), crit: 5, spd: 0, regen: 2 };
  for (const k in p.eq) if (p.eq[k]) for (const q in p.eq[k].stats) s[q] += p.eq[k].stats[q];
  for (const sk of SKILLS[p.hero.id]) if (sk.kind === 'pas' && skillLv(sk.key)) {
    s[sk.stat] += skillVal(sk, skillLv(sk.key));
    if (sk.stat === 'sp') s.regen += skillLv(sk.key) * 0.4;
  }
  for (const b of p.buffs) s[b.stat] = Math.round(s[b.stat] * (1 + b.v / 100) + (b.stat === 'def' ? b.v / 3 : 0));
  return s;
}

// ---------- สกิล ----------
function learn(key) {
  const p = player, s = SKILLS[p.hero.id].find(s => s.key === key), lv = skillLv(key);
  if (!s || p.pts < 1 || lv >= s.max || p.lv < s.req) return false;
  p.sk[key] = lv + 1; p.pts--;
  // สกิลใหม่ใส่ปุ่มลัดที่ว่างให้เลย
  if (!lv && s.kind !== 'pas' && !p.hot.some(h => h && h.skill === key)) { const i = p.hot.lastIndexOf(null); if (i >= 0) p.hot[i] = { skill: key }; }
  sfx('learn');
  return dirty();
}
function useHot(i) {
  const h = player.hot[i];
  if (h) h.skill ? castSkill(h.skill) : useItem(h.item);
}
function setHot(i, h) {
  const hot = player.hot;
  // ของชิ้นเดียวอยู่ได้ปุ่มเดียว ถ้าใส่ซ้ำให้ย้าย
  for (let k = 0; k < hot.length; k++) if (h && hot[k] && hot[k].skill === h.skill && hot[k].item === h.item) hot[k] = hot[i] && k !== i ? hot[i] : null;
  hot[i] = h;
  dirty();
}

// ---------- ของดรอป ----------
function dropLoot(m) {
  const out = [], big = stage >= 3, R = Math.random;
  if (m.boss) {
    for (let i = 0; i < 3; i++) out.push(makeGear(Math.min(5, stage + (R() < 0.35 ? 1 : 0)), [0, 45, 40, 15]));
    out.push({ id: 'hp2', n: 3 }, { id: 'sp2', n: 3 }, { id: 'elix', n: 1 });
  } else {
    if (R() < 0.24) out.push({ id: big && R() < 0.6 ? 'hp2' : 'hp1', n: 1 });
    if (R() < 0.18) out.push({ id: big && R() < 0.6 ? 'sp2' : 'sp1', n: 1 });
    if (R() < 0.14) out.push(makeGear(Math.max(0, stage - (R() < 0.3 ? 1 : 0))));
    if (R() < 0.01) out.push({ id: 'elix', n: 1 });
  }
  if (out.length) sfx('drop');
  out.forEach((item, i) => drops.push({ item, x: m.x, y: m.y - 40, vx: (i - (out.length - 1) / 2) * 90 + (R() - 0.5) * 30, vy: -420 - R() * 120, floor: m.area.y, area: m.area, age: 0 }));
}
function updateDrops(dt) {
  const p = player;
  for (const d of drops) {
    d.age += dt;
    if (d.y < d.floor || d.vy < 0) {
      d.vy += 1500 * dt; d.y += d.vy * dt; d.x = Math.max(d.area.l - 30, Math.min(d.area.r + 30, d.x + d.vx * dt));
      if (d.y >= d.floor) { d.y = d.floor; d.vx *= 0.4; d.vy = d.vy > 200 ? -d.vy * 0.35 : 0; }
    }
    if (d.age > 0.5 && p.hp > 0 && Math.abs(d.x - p.x) < 55 && Math.abs(d.y - p.y) < 70) {
      if (addItem(d.item) === false) { if (!(p.fullT > 0)) { toast('กระเป๋าเต็ม'); p.fullT = 2; } continue; }
      d.got = true; sfx(d.item.slot && d.item.rar > 1 ? 'rare' : 'pick');
      toast(`ได้รับ ${itemName(d.item)}${d.item.n > 1 ? ' ×' + d.item.n : ''}`, d.item.slot ? RARITY[d.item.rar].color : null);
    }
  }
  drops = drops.filter(d => !d.got && d.age < 90);
}

// ---------- เซฟอัตโนมัติ แยกตามตัวละคร ----------
const SAVE = id => `hokwithi.save.1.${id}`;
let isDirty = false;
function dirty() { isDirty = true; if (typeof ui !== 'undefined') ui.stale = true; return true; }
function readSave(id) {
  try { const s = JSON.parse(localStorage.getItem(SAVE(id))); return s && s.lv >= 1 && Array.isArray(s.bag) ? s : null; } catch { return null; }
}
function save() {
  if (!player || !isDirty) return;
  isDirty = false;
  const { lv, xp, pts, bag, eq, sk, hot } = player;
  try { localStorage.setItem(SAVE(player.hero.id), JSON.stringify({ lv, xp, pts, bag, eq, sk, hot, stage, score })); } catch { /* เบราว์เซอร์ปิดการเก็บข้อมูล เล่นต่อได้แต่ไม่เซฟ */ }
}
setInterval(save, 2000);
addEventListener('pagehide', save);
