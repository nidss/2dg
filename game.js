'use strict';
const cv = document.getElementById('c');
let ctx = cv.getContext('2d', { alpha: false });
const W = 960, H = 540, FLOOR = 470, CELL = 192, HERO_SCALE = 0.92, PX = 96, PY = 166, LEVEL_W = 6200, GRAVITY = 2000;
// กล้องมองกว้าง 2 เท่าของจอ ตัวละครจึงสูงราว 12% ของความสูงจอ
const ZOOM = 0.5, VW = W / ZOOM, VH = H / ZOOM, SKY = FLOOR - 1400, ARENA = LEVEL_W - 1700;
// ระยะพื้นดินใต้เท้าที่เห็นบนจอ จอสัมผัสเผื่อที่ให้ปุ่มไม่บังตัวละคร
const TOUCH = matchMedia('(pointer:coarse)').matches, BOTTOM = TOUCH ? 220 : 172;
const STAGES = ['jian', 'fan', 'rifle', 'tiger', 'shade', 'lotus'];
const STAGE_NAMES = ['ยอดกระบี่เมฆา', 'เวหาดารา', 'อรุณสมุทร', 'โอเอซิสเขี้ยวทอง', 'จันทร์เร้นพิภพ', 'อารามบัวพันไพร'];
// อาชีพที่ใช้ปุ่ม L ยิงกระสุน (ที่เหลือฟันระยะประชิด)
const RANGED = { fan: '#b6a0ff', rifle: '#ffd25a', shade: '#ff7188', lotus: '#ffcd78' };

// ---------- โหลดภาพ ----------
// assets.js มีรหัสเนื้อหาของทุกภาพ ใส่ต่อท้ายที่อยู่ ภาพเปลี่ยนเมื่อไรเบราว์เซอร์จะไม่ใช้ของเก่า
const images = {}, bitmaps = {}, url = path => `${path}?h=${ASSETS[path.slice(7)]}`;
function img(path) {
  return bitmaps[path] || raw(path);
}
// ภาพต้นฉบับขนาดเต็ม ใช้ในหน้าเลือกตัวละครและรูปหน้า
function raw(path) {
  if (!images[path]) { images[path] = new Image(); images[path].src = url(path); }
  return images[path];
}
const heroImg = (h, k) => img(`assets/heroes/${h.id}/${k}.webp`);
const mobImg = (m, k) => img(`assets/monsters/${m.code}/${k}.webp`);
const sceneImg = k => img(`assets/scenery/${STAGES[stage]}/${k}.webp`);
// ---------- โหลดทรัพยากรทั้งหมดตอนเปิดเกม ----------
const load = { done: 0, total: 1, bad: 0 };
const allAssets = () => Object.keys(ASSETS).map(k => 'assets/' + k);
async function loadAll(list, lanes = 12, quiet = false) {
  if (!quiet) load.total = list.length;
  const one = async path => {
    for (let n = 0; n < 3; n++) {
      const ok = await new Promise(r => {
        const old = images[path], i = old || (images[path] = new Image());
        if (old && old.complete && old.naturalWidth) return r(true);
        i.onload = () => r(true); i.onerror = () => r(false);
        if (!old || n || i.complete) i.src = url(path) + (n ? '&retry=' + n : '');
      });
      if (ok) return;
      await new Promise(r => setTimeout(r, 600 * (n + 1)));
    }
    load.bad++; console.warn('โหลดไม่สำเร็จ', path);
  };
  let at = 0;
  await Promise.all([...Array(lanes)].map(async () => { while (at < list.length) { await one(list[at++]); if (!quiet) load.done++; } }));
}
// ความกว้างที่ภาพจะโชว์จริงบนจอ (พิกเซล) ชีตตัวละครต้องหาร 8 ลงตัว
function shownWidth(path, iw, k) {
  const cells = z => 8 * Math.ceil(CELL * z * ZOOM * k);
  let w = iw / 2 * ZOOM * k; // ภาพฉากวาดไว้ 2 เท่าของหน่วยโลก
  if (path.includes('/heroes/')) w = cells(HERO_SCALE);
  else if (path.includes('/monsters/')) w = cells(DATA.monsters.find(m => path.includes(m.code)).boss ? 2.4 : 0.85);
  else if (path.includes('/deco')) w = 208 * k;
  return Math.min(iw, Math.ceil(w));
}

// เตรียมภาพของด่านก่อนเริ่มเล่น: แตกไฟล์และย่อให้เท่าขนาดบนจอครั้งเดียว ตอนเล่นจึงแค่แปะ ไม่ต้องย่อซ้ำทุกเฟรม
// ระหว่างนี้โชว์ชื่อด่าน, quiet = ทำเงียบ ๆ ตอนขนาดจอเปลี่ยน
let hold = null, holdId = 0, madeFor = 0;
async function prepare(quiet, hero = player.hero, at = stage) {
  const id = ++holdId, h = { t: 0, ready: false }, p = [], k = Math.max(1, Math.min(2, cv.clientWidth * devicePixelRatio / W));
  if (!quiet) hold = h;
  for (const c in hero.clips) p.push(`assets/heroes/${hero.id}/${c}.webp`);
  for (const m of DATA.monsters) if (m.region === STAGES[at]) for (const c in m.clips) p.push(`assets/monsters/${m.code}/${c}.webp`);
  for (const c of ['ground', 'island240', 'island480', 'island840', 'rope', 'deco0', 'deco1', 'deco2']) p.push(`assets/scenery/${STAGES[at]}/${c}.webp`);
  for (const b in bitmaps) if (!p.includes(b)) { bitmaps[b].close(); delete bitmaps[b]; }
  const todo = p.filter(b => !bitmaps[b] || madeFor !== k); madeFor = k;
  await Promise.all([raw(`assets/bg/${STAGES[at]}.jpg`).decode().catch(() => {}), ...(quiet ? [0] : [0, 1, 2, 3]).map(async () => {
    for (let n; (n = todo.shift());) {
      try {
        if (quiet) await new Promise(r => setTimeout(r, 30)); // เว้นจังหวะให้หน้าจอไม่ค้าง
        if (id !== holdId) return;
        const i = raw(n); if (!i.complete) await i.decode();
        const w = shownWidth(n, i.naturalWidth, k), o = { resizeWidth: w, resizeHeight: Math.round(i.naturalHeight * w / i.naturalWidth), resizeQuality: 'medium' };
        const b = await createImageBitmap(i, o).catch(() => createImageBitmap(i));
        if (id !== holdId) { b.close(); return; }
        if (bitmaps[n]) bitmaps[n].close();
        bitmaps[n] = b; ctx.globalAlpha = 0.004; ctx.drawImage(b, 0, 0, 2, 2); ctx.globalAlpha = 1; // ส่งขึ้นการ์ดจอตั้งแต่ตอนนี้
      } catch { /* เตรียมไม่ได้ก็ใช้ <img> เดิม */ }
    }
  })]);
  h.ready = true;
}
// เตรียมตัวละครที่เลือกค้างไว้ตั้งแต่หน้าเลือก กดเริ่มแล้วจะได้เข้าเร็ว
let warmed = '', warmT = 0;
function warmSelect(dt) {
  const key = DATA.heroes[sel].id; if (key === warmed) return;
  if (warmSelect.sel !== sel) { warmSelect.sel = sel; warmT = 0; }
  if ((warmT += dt) < 0.5) return;
  const sv = readSave(key); warmed = key; prepare(true, DATA.heroes[sel], sv && sv.stage < STAGES.length ? sv.stage : 0);
}
let sizeT = 0;
addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { if (player && state !== 'select' && !hold) prepare(true); }, 400); });

// ---------- อินพุต ----------
const keys = {}, pressed = {};
function down(code) {
  // จำไว้ด้วยว่าตอนกดกำลังกดลงอยู่ไหม แตะเร็วแล้วปล่อยลงก่อนท่าออกก็ยังเสยได้
  if (!keys[code]) pressed[code] = keys.ArrowDown || keys.KeyS ? 'low' : true;
  keys[code] = true;
}
addEventListener('keydown', e => { if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); down(e.code); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.querySelectorAll('[data-k]').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); down(k); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { keys[k] = false; });
});
let click = null;
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect();
  click = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
});

// ---------- สถานะเกม ----------
let state = 'load', sel = 0, stage = 0, score = 0, cam = 0, camY = 0, shake = 0, clock = 0;
let player, mobs, respawns, ropes, platforms, shots, zones, texts, drops, decos, dust = [], slashes = [], sparks = [];

function newPlayer(hero) {
  const bag = Array(BAG_SIZE).fill(null), sv = readSave(hero.id);
  bag[0] = { id: 'hp1', n: 10 }; bag[1] = { id: 'sp1', n: 10 };
  const p = { hero, lv: 1, xp: 0, pts: 1, bag, eq: {}, sk: { A1: 1 }, hot: [{ item: 'hp1' }, { item: 'sp1' }, null, null, null, null, null, { skill: 'A1' }] };
  if (sv) for (const k of ['lv', 'xp', 'pts', 'bag', 'eq', 'sk', 'hot']) if (sv[k] !== undefined) p[k] = sv[k];
  return Object.assign(p, { x: 120, y: FLOOR, vx: 0, vy: 0, dir: 1, hp: 1, sp: 1, ground: true, clip: 'idle', t: 0, action: null, skill: null,
    hitDone: new Set(), chain: 0, chainT: 0, fin: false, combo: { n: 0, t: 0, pop: 0 }, inv: 0, drop: 0, rope: null, ropeCool: 0, buffs: [], cd: {}, potCd: 0, dash: null });
}

// area = ช่วงที่มอนสเตอร์ตัวนั้นเดินได้ (บนชานหรือบนพื้น)
function newMob(def, x, boss, area) {
  const hp = boss ? 420 + stage * 420 : 30 + stage * 36;
  return { def, x, y: area.y, area, dir: -1, home: x, boss, hp, max: hp, scale: boss ? 2.4 : 0.85, age: 0,
           clip: 'idle', t: Math.random(), cool: 1, struck: false, kb: 0 };
}

// ผังชานต่อหนึ่งช่วง (กว้าง 1400): [x, ความสูงจากพื้น, กว้าง, x ของเชือกที่ห้อยลงไปชั้นล่าง]
// ช่องว่าง 130-140 กระโดดถึง ถ้าสูงกว่านั้นต้องมีเชือก
const SECTIONS = [
  [[120, 130, 480], [420, 270, 840, 0], [140, 560, 840, 640], [1080, 400, 240], [860, 850, 480, 920], [260, 980, 480]],
  [[60, 300, 840, 200], [960, 130, 240], [900, 430, 480], [240, 720, 480, 420], [760, 850, 480], [100, 1010, 240, 300]],
  [[480, 130, 480], [60, 270, 480], [860, 270, 480], [300, 560, 840, 940], [60, 690, 240], [500, 980, 840, 620]],
];

function loadStage() {
  const defs = DATA.monsters.filter(m => m.region === STAGES[stage]);
  const wild = defs.filter(m => !m.boss), boss = defs.find(m => m.boss);
  mobs = []; respawns = []; platforms = []; ropes = [];
  let n = 0;
  const spawn = (x, area) => mobs.push(newMob(wild[n++ % wild.length], x, false, area));
  for (let k = 0; k < 3; k++) {
    const sec = SECTIONS[(stage + k) % 3], flip = (stage + k) % 2, x0 = 240 + k * 1420, rx = [];
    for (const [x, h, w, rope] of sec) {
      const px = x0 + (flip ? 1400 - x - w : x), f = { x: px, y: FLOOR - h, w };
      platforms.push(f);
      if (rope) rx.push([x0 + (flip ? 1400 - rope : rope), f]);
    }
    // ปลายเชือกลงถึงชานถัดลงไปที่อยู่ตรงแนวเดียวกัน หรือถึงพื้น
    for (const [x, f] of rx) ropes.push({ x, top: f.y, base: Math.min(FLOOR, ...platforms.filter(q => q.y > f.y && x > q.x + 10 && x < q.x + q.w - 10).map(q => q.y)) });
  }
  for (const f of platforms) {
    const area = { y: f.y, l: f.x + 40, r: f.x + f.w - 40 };
    for (let i = 0, c = Math.floor(f.w / 400); i < c; i++) spawn(f.x + f.w * (i + 0.5) / c, area);
  }
  for (let x = 800; x < ARENA; x += 560) spawn(x, { y: FLOOR, l: x - 260, r: x + 260 });
  // ลานบอส มีชานเตี้ยสองข้างไว้หลบ
  platforms.push({ x: ARENA + 180, y: FLOOR - 135, w: 240 }, { x: ARENA + 1180, y: FLOOR - 135, w: 240 });
  mobs.push(newMob(boss, LEVEL_W - 650, true, { y: FLOOR, l: ARENA + 60, r: LEVEL_W - 60 }));

  shots = []; zones = []; texts = []; drops = []; dust = []; slashes = []; sparks = [];
  decos = [];
  for (let x = 70, i = 0; x < LEVEL_W - 200; x += 210 + (i * 67) % 150, i++) {
    // ใต้ชานเตี้ยวางได้แค่ของเตี้ย ต้นไม้และโคมจะได้ไม่ทะลุชาน
    const k = platforms.some(f => f.y > FLOOR - 220 && x > f.x - 90 && x < f.x + f.w + 90) ? 1 : i % 3;
    decos.push({ x, y: FLOOR, k, s: (k ? 1.7 : 2.3) + (i * 37 % 30) / 100 });
  }
  platforms.forEach((f, i) => { if (f.w > 300) decos.push({ x: f.x + f.w * (i % 2 ? 0.16 : 0.84), y: f.y, k: 1 + i % 2, s: 1.5 }); });
  Object.assign(player, { x: 120, y: FLOOR, vx: 0, vy: 0, action: null, ground: true, inv: 1, rope: null, dash: null, skill: null, buf: null, chain: 0, chainT: 0, combo: { n: 0, t: 0, pop: 0 } });
  const st = stats();
  player.hp = Math.min(st.hp, player.hp + st.hp * 0.4); player.sp = Math.min(st.sp, player.sp + st.sp * 0.4);
  moveCamera(1); prepare(); dirty();
}

const needXp = () => 100 + (player.lv - 1) * 60;
const bossAlive = () => mobs.some(m => m.boss);

// กล้องตามนุ่ม ๆ ทั้งแนวนอนและแนวตั้ง k = 1 คือกระโดดไปทันที
function moveCamera(k) {
  const tx = Math.max(0, Math.min(LEVEL_W - VW, player.x + player.dir * 60 - VW / 2));
  const ty = Math.max(SKY, Math.min(FLOOR + BOTTOM - VH, player.y - VH * 0.62));
  cam += (tx - cam) * k; camY += (ty - camY) * k;
}

function start() {
  warmed = '';
  sfx('start', 1, 0);
  const sv = readSave(DATA.heroes[sel].id);
  player = newPlayer(DATA.heroes[sel]);
  stage = sv && sv.stage < STAGES.length ? sv.stage : 0; score = sv ? sv.score || 0 : 0;
  revive();
}
// เกิดใหม่ต้นด่าน เลเวลและของอยู่ครบ
function revive() {
  const st = stats();
  player.hp = st.hp; player.sp = st.sp; player.buffs = []; player.cd = {};
  loadStage();
  state = 'play';
}

function say(x, y, msg, color = '#fff') { texts.push({ x, y, msg, color, life: 0.8 }); }

// ---------- การต่อสู้ ----------
// pct = % ของพลังโจมตี, hit = เฟรมที่ดาเมจออก, reach = ระยะด้านหน้า
const MOVES = {
  jab:      { pct: 42,  reach: 75,  hit: 3, fps: 24 },
  cross:    { pct: 52,  reach: 80,  hit: 3, fps: 22 },
  uppercut: { pct: 78,  reach: 85,  hit: 3, fps: 20 },
  kick:     { pct: 72,  reach: 95,  hit: 3, fps: 18 },
  airKick:  { pct: 82,  reach: 95,  hit: 2, fps: 16 },
  attack:   { pct: 92,  reach: 130, hit: 3, fps: 18 },
  launch:   { pct: 95,  reach: 95,  hit: 3, fps: 20, clip: 'uppercut' }, // ลง + ต่อย/เตะ เสยมอนลอย
};
// ท่าโจมตีธรรมดาต่อกัน 4 จังหวะ สลับปุ่มกลางคันได้ จังหวะที่ 4 คือท่าปิด แรงขึ้นและดันศัตรูไกลขึ้น
const CHAIN = {
  KeyJ: ['jab', 'cross', 'jab', 'uppercut'], KeyK: ['kick', 'kick', 'kick', 'airKick'], KeyL: ['attack', 'attack', 'attack', 'attack'],
};
const FINISH = 1.5, COMBO_TIME = 2.5;
const CAST = { hit: 3, fps: 16 };
const moveOf = p => p.skill ? CAST : MOVES[p.action];

function act(name) {
  const p = player;
  p.action = name; p.clip = MOVES[name]?.clip || name; p.t = 0; p.hitDone = new Set(); p.fired = false; p.swung = false; p.skill = null;
  if (name === 'attack') sfx('w_' + p.hero.id); else if (MOVES[name]) sfx(name.toLowerCase().includes('kick') ? 'kick' : 'punch');
}

function strike(key) {
  const p = player, move = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  const low = (p.buf && p.buf.low) || keys.ArrowDown || keys.KeyS;
  p.buf = null; p.chain = p.chainT > 0 ? (p.chain + 1) % 4 : 0; p.chainT = 0.8;
  if (move) p.dir = move;
  const launch = key !== 'KeyL' && p.ground && low;
  if (launch) { p.chain = -1; sfx('launch'); } // ท่าถัดไปเริ่มชุดใหม่ ต่อคอมโบกลางอากาศได้
  act(launch ? 'launch' : key === 'KeyK' && !p.ground ? 'airKick' : CHAIN[key][p.chain]);
  p.fin = p.chain === 3; if (p.fin) sfx('finish');
  // ก้าวเข้าหาศัตรูตัวใกล้สุดด้านหน้าให้พอดีระยะ ไม่มีเป้าก็ก้าวนิดเดียว
  const gap = Math.min(...mobs.filter(m => m.clip !== 'defeat' && Math.abs(m.y - p.y) < 80 && (m.x - p.x) * p.dir > 0).map(m => (m.x - p.x) * p.dir - 30 * m.scale));
  p.lunge = gap < 240 ? Math.max(0, Math.min(620, (gap - 40) / 0.14)) : 110;
}

// นับคอมโบทุกครั้งที่ท่าธรรมดาโดนศัตรู
const COMBO_RANK = [[100, 'เหนือฟ้า!', '#ff7ad9'], [50, 'ไร้เทียมทาน!', '#ff6a6a'], [25, 'สุดยอด!', '#ff9a3d'], [10, 'เยี่ยม!', '#ffdf5a'], [0, '', '#ffffff']];
function countCombo() {
  const c = player.combo; c.n++; c.t = COMBO_TIME; c.pop = 1;
  const r = COMBO_RANK.find(r => r[0] === c.n);
  if (r) { say(player.x, player.y - 210, r[1], r[2]); sfx('combo', 1, 0); }
}

function castSkill(key) {
  const p = player, s = SKILLS[p.hero.id].find(s => s.key === key);
  if (!s || !skillLv(key) || p.hp <= 0 || p.action || p.rope || p.cd[key] > 0) return;
  if (p.sp < s.cost) return (sfx('no'), say(p.x, p.y - 150, 'SP ไม่พอ', '#8fd0ff'));
  p.sp -= s.cost; p.cd[key] = s.cd;
  act(s.clip); p.skill = s; p.inv = Math.max(p.inv, 0.5);
  say(p.x, p.y - 175, s.name, p.hero.color); sfx('s_' + s.kind);
}

// ผลของสกิลเมื่อถึงเฟรมปล่อยท่า
function releaseSkill(p, s) {
  const pct = skillVal(s, skillLv(s.key)), color = p.hero.color, hits = s.hits;
  const zone = o => zones.push({ kind: s.kind, x: p.x, y: p.y, dir: p.dir, r: s.reach, h: 130, left: hits, every: 0.1, t: 0, age: 0, pct, color, ...o });
  const bolt = (o = {}) => shots.push({ x: p.x + p.dir * 50, y: p.y - 60, dir: p.dir, vy: 0, life: 0.9, color, pct, size: s.size || 1.5, pierce: true, seen: new Set(), ...o });
  if (s.kind === 'slash') zone({ x: p.x + p.dir * s.reach / 2, r: s.reach / 2 + 20, pull: s.pull });
  if (s.kind === 'nova') zone({ h: s.reach * 0.6 });
  if (s.kind === 'rain') zone({ x: p.x + p.dir * (s.reach + 40), h: 260, every: 0.14, t: 0.18 });
  if (s.kind === 'bolt') for (let i = 0, n = s.count || 1; i < n; i++) bolt({ vy: (i - (n - 1) / 2) * 130 });
  if (s.kind === 'dash') {
    p.dash = { t: 0.3, v: s.back ? -p.dir * 800 : p.dir * 1150 }; p.inv = Math.max(p.inv, 0.6);
    if (s.back) bolt({ size: 2.2 }); else zone({ follow: true, r: 110, every: 0.07, left: Math.max(hits, 4), once: hits === 1 ? new Set() : null });
  }
  if (s.kind === 'buff') { p.buffs = p.buffs.filter(b => b.key !== s.key); p.buffs.push({ key: s.key, stat: s.stat, v: pct, t: s.time }); zone({ r: 110, left: 0 }); dirty(); }
  if (s.kind === 'heal') { const st = stats(), v = Math.round(st.hp * pct / 100); p.hp = Math.min(st.hp, p.hp + v); say(p.x, p.y - 130, '+' + v, '#7dff9a'); zone({ r: 110, left: 0 }); }
}

function updateZones(dt) {
  for (const z of zones) {
    z.age += dt; z.t -= dt;
    if (z.follow) { z.x = player.x; z.y = player.y; }
    while (z.left > 0 && z.t <= 0) {
      z.left--; z.t += z.every;
      for (const m of [...mobs]) {
        if (m.clip === 'defeat' || (z.once && z.once.has(m))) continue;
        if (Math.abs(m.x - z.x) > z.r + 35 * m.scale || m.y - 50 * m.scale > z.y + 90 || m.y < z.y - 60 - z.h) continue;
        if (z.once) z.once.add(m);
        if (z.pull && !m.boss) m.pull = 0.18;
        damageMob(m, z.pct, Math.sign(m.x - player.x) || z.dir);
      }
    }
  }
  zones = zones.filter(z => z.left > 0 || z.age < 0.45);
}

function gainXp(n) {
  const p = player; p.xp += n;
  while (p.xp >= needXp()) {
    p.xp -= needXp(); p.lv++; p.pts += 2;
    const st = stats(); p.hp = st.hp; p.sp = st.sp;
    say(p.x, p.y - 190, 'เลเวลอัป!', '#ffe066'); toast(`เลเวล ${p.lv}! ได้แต้มสกิล 2 แต้ม`, '#ffb52e'); sfx('levelup', 1, 0);
  }
  dirty();
}

// basic = มาจากท่าธรรมดา (นับคอมโบ), fin = ท่าปิดของชุด สกิลไม่เพิ่มคอมโบแต่ต่อเวลาให้
function damageMob(m, pct, dir, basic, fin) {
  if (m.clip === 'defeat') return;
  if (basic) countCombo(); else if (player.combo.n) player.combo.t = COMBO_TIME;
  if (fin) { pct *= FINISH; shake = Math.max(shake, 0.14); }
  const st = stats(), crit = Math.random() * 100 < st.crit;
  const dmg = Math.max(1, Math.round(st.atk * pct / 100 * (0.9 + Math.random() * 0.2) * (crit ? 1.6 : 1)));
  m.hp -= dmg; m.kb = m.pull ? -dir * 900 : dir * (m.boss ? 60 : fin ? 330 : basic ? 130 : 220); m.pull = 0; if (crit || m.boss) shake = Math.max(shake, 0.14);
  say(m.x + (Math.random() - 0.5) * 30, m.y - 115 * m.scale - Math.random() * 30, dmg, crit ? '#ff9a3d' : '#ffe066');
  texts[texts.length - 1].big = crit;
  sfx(crit ? 'crit' : 'hit');
  sparks.push({ x: m.x - dir * 12, y: m.y - 50 * m.scale, life: 0.25, r: (m.boss ? 46 : 34) * (crit ? 1.4 : 1), a: Math.random() * 6 });
  m.flash = 0.12;
  if (m.air) m.vy = Math.min(m.vy, fin ? 500 : -300); // โดนซ้ำกลางอากาศจะเด้งค้างไว้
  if (m.hp <= 0) {
    m.clip = 'defeat'; m.t = 0;
    sfx(m.boss ? 'bossdie' : 'pop'); if (!m.boss) respawns.push({ m, t: 9 });
    score += m.boss ? 1000 : 100;
    dropLoot(m); gainXp(m.boss ? 120 + stage * 90 : 20 + stage * 12);
  } else if (!m.boss || m.clip !== 'attack') { m.clip = 'hit'; m.t = 0; }
}

function hurt(dmg, fromX) {
  const p = player;
  if (p.inv > 0) return;
  dmg = Math.max(1, Math.round(dmg * 60 / (60 + stats().def)));
  p.dash = null; p.skill = null; p.hp -= dmg; p.inv = 1; p.action = 'hit'; p.clip = 'hit'; p.t = 0;
  p.vx = p.x < fromX ? -260 : 260; p.vy = -250; p.ground = false; p.rope = null; p.ropeCool = 0.4; shake = 0.2;
  say(p.x, p.y - 130, '-' + dmg, '#f66'); sfx('hurt');
  if (p.hp <= 0) { p.hp = 0; ui.open = null; ui.stale = true; p.action = 'fall'; p.clip = 'fall'; p.t = 0; p.inv = 99; }
}

// ---------- อัปเดต ----------
function puffs(x, y, n) {
  for (let i = 0; i < n; i++) dust.push({ x: x + (Math.random() - 0.5) * 40, y: y - 4, vx: (Math.random() - 0.5) * 60, r: 5 + Math.random() * 6, life: 0.4 });
}

function climb(p, way, move, dt) {
  const r = p.rope;
  p.x = r.x; p.vx = p.vy = 0; p.ground = false; p.y += way * 240 * dt;
  if (!way) p.t -= dt; // หยุดท่าปีนเมื่อไม่ขยับ
  const off = () => { p.rope = null; p.ropeCool = 0.3; p.t = 0; };
  if (p.y <= r.top) { off(); p.y = r.top; p.ground = true; p.clip = 'idle'; }
  else if (p.y >= r.base) { off(); p.y = r.base; p.ground = true; p.clip = 'idle'; }
  else if (pressed.Space) { off(); p.vy = move ? -520 : 0; p.dir = move || p.dir; p.clip = 'jump'; sfx('jump'); }
}

function updatePlayer(dt) {
  const p = player, c = p.hero.clips, st = stats();
  p.t += dt; p.inv -= dt; p.chainT -= dt; p.drop -= dt;
  p.combo.t -= dt; p.combo.pop = Math.max(0, p.combo.pop - dt * 5); if (p.combo.t <= 0) p.combo.n = 0;
  if (p.hp > 0) p.sp = Math.min(st.sp, p.sp + st.regen * dt);
  p.potCd = Math.max(0, p.potCd - dt); p.fullT = (p.fullT || 0) - dt;
  for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
  for (const b of p.buffs) b.t -= dt;
  if (p.buffs.some(b => b.t <= 0)) { p.buffs = p.buffs.filter(b => b.t > 0); clampVitals(); ui.stale = true; }
  HOT_KEYS.forEach((k, i) => { if (pressed[k]) { if (p.action && p.hot[i] && p.hot[i].skill) p.buf = { k, i, t: 0.45 }; else useHot(i); } });
  // จำปุ่มที่กดระหว่างติดท่าไว้สั้น ๆ แล้วออกท่าให้ทันทีที่ว่าง คอมโบจึงต่อเนื่อง
  for (const k of ['KeyJ', 'KeyK', 'KeyL', 'Space']) if (pressed[k]) p.buf = { k, t: 0.25, low: pressed[k] === 'low' };
  if (p.buf && (p.buf.t -= dt) <= 0) p.buf = null;
  const want = k => pressed[k] || (p.buf && p.buf.k === k);
  p.air = p.ground ? 0 : (p.air || 0) + dt; if (p.ground) p.hang = 0;
  // ท่าธรรมดาที่ปล่อยดาเมจไปแล้วตัดเข้าท่าถัดไปหรือสกิลได้เลย ไม่ต้องรอจบท่า
  const mvNow = !p.skill && MOVES[p.action];
  if (mvNow && p.t * mvNow.fps >= mvNow.hit + 3 && ((p.buf && p.buf.k !== 'Space') || ['KeyJ', 'KeyK', 'KeyL'].some(want))) p.action = null;
  const dead = p.hp <= 0, busy = dead || p.action === 'hit';
  const move = busy ? 0 : (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);

  const up = keys.ArrowUp || keys.KeyW, dn = keys.ArrowDown || keys.KeyS;
  p.ropeCool -= dt;
  if (!busy && !p.action && !p.rope && p.ropeCool <= 0 && (up || dn)) {
    const r = ropes.find(r => Math.abs(r.x - p.x) < 34 && (up ? p.y > r.top + 4 && p.y <= r.base + 2 : p.ground && Math.abs(p.y - r.top) < 3));
    if (r) { p.rope = r; p.clip = 'climb'; p.t = 0; if (!up) p.y += 12; }
  }
  if (p.rope) return climb(p, (dn ? 1 : 0) - (up ? 1 : 0), move, dt);

  if (!busy && !p.action) {
    if (p.buf && p.buf.i !== undefined) { const i = p.buf.i; p.buf = null; useHot(i); }
    else {
      const k = (p.buf && CHAIN[p.buf.k] && p.buf.k) || ['KeyJ', 'KeyK', 'KeyL'].find(want); // ปุ่มที่เพิ่งกดมาก่อนปุ่มที่ค้าง
      if (k) strike(k);
    }
  }
  // กระโดดได้แม้เพิ่งเดินเลยขอบชานไปนิดเดียว
  if (!busy && want('Space') && (p.ground || (p.air < 0.09 && p.vy >= 0))) {
    p.buf = null; p.air = 1;
    if (dn && p.ground && p.y < FLOOR) { p.drop = 0.25; p.y += 2; }
    else { p.vy = -780; sfx('jump'); }
    p.ground = false;
  }

  if (move && !p.action) p.dir = move;
  if (p.action !== 'hit') {
    // เร่งและเบรกสั้น ๆ แทนการเปลี่ยนความเร็วทันที
    // ก้าวตามเป้าเล็กน้อยทุกจังหวะ ศัตรูที่ถูกดันจะได้ไม่หลุดระยะ
    const lunge = p.ground && !p.skill && MOVES[p.action] && p.t < 0.14 && !(p.action === 'attack' && RANGED[p.hero.id]);
    const goal = lunge ? p.dir * p.lunge : move * (p.action && p.ground ? 60 : 280 * (1 + st.spd / 100)), a = (lunge || Math.abs(p.vx) > 500 ? 9000 : p.ground ? 3000 : 2200) * dt;
    p.vx += Math.max(-a, Math.min(a, goal - p.vx));
  }
  if (p.dash) { p.vx = p.dash.v; p.vy = Math.min(0, p.vy) * 0.5; if ((p.dash.t -= dt) <= 0) p.dash = null; }
  const oldY = p.y;
  p.vy += GRAVITY * dt; p.y += p.vy * dt;
  p.x = Math.max(30, Math.min(LEVEL_W - 30, p.x + p.vx * dt));
  p.ground = false;
  if (p.y >= FLOOR) { p.y = FLOOR; p.vy = 0; p.ground = true; }
  else if (p.vy >= 0 && p.drop <= 0) {
    for (const f of platforms) {
      if (oldY <= f.y && p.y >= f.y && p.x > f.x - 10 && p.x < f.x + f.w + 10) { p.y = f.y; p.vy = 0; p.ground = true; }
    }
  }

  if (p.action) {
    const mv = moveOf(p);
    const fps = mv ? mv.fps : p.action === 'fall' ? 10 : 16;
    const frame = Math.floor(p.t * fps), n = c[p.clip].n;
    if (mv && frame >= mv.hit - 1 && !p.swung) {
      p.swung = true;
      const gun = p.action === 'attack' && RANGED[p.hero.id];
      if (!gun && !p.skill) slashes.push({ kind: p.clip, dir: p.dir, life: 0.22, max: 0.22, flip: p.chain % 2 === 1 && !p.fin, fin: p.fin || p.action === 'launch' });
    }
    if (p.skill) { if (frame >= mv.hit && !p.fired) { p.fired = true; releaseSkill(p, p.skill); } }
    else if (mv && frame >= mv.hit && frame <= mv.hit + 2) {
      if (p.action === 'attack' && RANGED[p.hero.id]) {
        if (!p.fired) { p.fired = true; shots.push({ x: p.x + p.dir * 60, y: p.y - 60, dir: p.dir, vy: 0, life: 0.6, color: RANGED[p.hero.id], pct: 74, size: p.fin ? 1.9 : 1, basic: true, fin: p.fin }); }
      } else {
        for (const m of mobs) {
          const dx = (m.x - p.x) * p.dir, dy = Math.abs((m.y - 50 * m.scale) - (p.y - 60));
          if (!p.hitDone.has(m) && dx > -20 && dx < mv.reach + (p.fin ? 25 : 0) + 30 * m.scale && dy < 90) { p.hitDone.add(m); damageMob(m, mv.pct, Math.sign(m.x - p.x) || p.dir, true, p.fin);
            if (p.action === 'launch' && !m.boss) { m.air = true; m.vy = -820; m.kb = p.dir * 50; puffs(m.x, m.y, 6); }
            // ตีโดนกลางอากาศแล้วตัวละครค้างอยู่แป๊บหนึ่ง จำกัด 4 ครั้งต่อการกระโดด
            if (!p.ground && p.hang < 4) { p.hang++; p.vy = Math.min(p.vy, -170); }
          }
        }
      }
    }
    if (frame >= n) {
      if (p.action === 'fall') { if (p.t > 1.5) { state = 'over'; sfx('over', 1, 0); } }
      else { p.action = null; p.skill = null; }
    }
  }
  if (!p.action) {
    const next = !p.ground ? 'jump' : move ? 'run' : 'idle';
    if (p.clip === 'jump' && next !== 'jump') { puffs(p.x, p.y, 5); sfx('land', 0.7); }
    if (next !== p.clip) { p.clip = next; p.t = 0; }
    if (next === 'run' && (p.step = (p.step || 0) + dt) > 0.16) { p.step = 0; puffs(p.x - p.dir * 18, p.y, 1); if ((p.foot = !p.foot)) sfx('step', 1, 0.15); }
  }
}

function updateMob(m, dt) {
  const p = player, clip = m.def.clips[m.clip];
  m.t += dt; m.cool -= dt; m.flash = (m.flash || 0) - dt;
  m.age += dt; m.x += m.kb * dt; m.kb *= Math.pow(0.002, dt);
  m.x = Math.max(m.area.l, Math.min(m.area.r, m.x));
  if (m.air) {
    m.vy += 1500 * dt; m.y += m.vy * dt;
    if (m.y >= m.area.y) { m.y = m.area.y; m.air = false; m.cool = Math.max(m.cool, 0.5); puffs(m.x, m.y, 5); sfx('land', 0.8); if (m.clip === 'hit') { m.clip = 'idle'; m.t = 0; } }
  }
  const done = m.t * clip.fps >= clip.n;
  if (m.clip === 'defeat') { if (done) m.gone = true; return; }
  if (m.clip === 'hit') { if (m.air) m.t = Math.min(m.t, 2.5 / clip.fps); else if (done) { m.clip = 'idle'; m.t = 0; } return; }

  const dx = p.x - m.x, reach = 65 * m.scale + 20, sameLevel = Math.abs(p.y - m.y) < 70 * m.scale;
  const inArea = p.x > m.area.l - 80 && p.x < m.area.r + 80;
  if (m.clip === 'attack') {
    if (!m.struck && m.t * clip.fps >= 4) {
      m.struck = true;
      if (dx * m.dir > -20 && Math.abs(dx) < reach + 25 && sameLevel) hurt(m.boss ? 18 + stage * 11 : 8 + stage * 6, m.x);
    }
    if (done) { m.clip = 'idle'; m.t = 0; m.cool = m.boss ? 0.9 : 1.4; }
    return;
  }
  let next = 'idle';
  if (p.hp > 0 && inArea && Math.abs(p.y - m.y) < (m.boss ? 400 : 160) && Math.abs(dx) < (m.boss ? 900 : 380)) {
    m.dir = Math.sign(dx) || 1;
    if (Math.abs(dx) < reach) {
      if (m.cool <= 0 && sameLevel) { m.clip = 'attack'; m.t = 0; m.struck = false; if (m.boss) sfx('roar'); return; }
    } else { next = 'move'; m.x += m.dir * (m.boss ? 130 : 75 + stage * 8) * dt; }
  } else {
    // เดินลาดตระเวนรอบจุดเกิด
    if (Math.abs(m.x - m.home) > 110) m.dir = Math.sign(m.home - m.x);
    next = 'move'; m.x += m.dir * 40 * dt;
  }
  if (next !== m.clip) { m.clip = next; m.t = 0; }
}

function update(dt) {
  clock += dt; shake = Math.max(0, shake - dt);
  const go = pressed.Enter || pressed.Space || pressed.KeyJ;
  if (state === 'load') return;
  if (state === 'select') {
    warmSelect(dt);
    if (pressed.ArrowLeft) { sel = (sel + 5) % 6; sfx('ui'); }
    if (pressed.ArrowRight) { sel = (sel + 1) % 6; sfx('ui'); }
    if (click && click.y > 130 && click.y < 400) { const i = Math.floor((click.x - 30) / 150); if (i >= 0 && i < 6) { if (i === sel) start(); else sfx('ui'); sel = i; } }
    else if (go || (click && click.y >= 400)) start();
    return;
  }
  if (hold) { hold.t += dt; if (hold.ready && hold.t > 0.7) hold.out = (hold.out || 0) + dt; if (!(hold.out > 0)) return; if (hold.out > 0.35) hold = null; }
  if (state !== 'play') {
    if (state === 'pause') { if (pressed.KeyP || pressed.Escape || click) state = 'play'; return; }
    if (go || click) {
      if (state === 'over') return revive();
      stage = 0; isDirty = true; save(); state = 'select'; // จบเกมแล้วเริ่มรอบใหม่ได้โดยเก็บตัวละครไว้
    }
    return;
  }
  // เปิดหน้าต่างอยู่ = หยุดเวลาในเกม กดเลขเพื่อใส่ปุ่มลัดได้
  if (pressed.KeyI) openWin('bag'); if (pressed.KeyO) openWin('skill'); if (pressed.KeyH) openWin('hot');
  if (ui.open) {
    if (pressed.Escape) { ui.open = null; ui.stale = true; }
    HOT_KEYS.forEach((k, i) => { if (pressed[k]) slotTap(i); });
    return;
  }
  if (pressed.KeyP || pressed.Escape) { state = 'pause'; return; }

  updatePlayer(dt);
  for (const m of mobs) updateMob(m, dt);
  for (const s of shots) {
    s.x += s.dir * 900 * dt; s.y += s.vy * dt; s.life -= dt;
    for (const m of [...mobs]) {
      if (m.clip === 'defeat' || (s.seen && s.seen.has(m))) continue;
      if (Math.abs(m.x - s.x) > 45 * m.scale + 8 * s.size || Math.abs(m.y - 50 * m.scale - s.y) > 60 * m.scale + 10 * s.size) continue;
      damageMob(m, s.pct, s.dir, s.basic, s.fin);
      if (s.pierce) s.seen.add(m); else { s.life = 0; break; }
    }
  }
  updateZones(dt); updateDrops(dt);
  for (const t of texts) { t.y -= 45 * dt; t.life -= dt; }
  for (const d of dust) { d.x += d.vx * dt; d.y -= 18 * dt; d.r += 10 * dt; d.life -= dt; }
  for (const s of slashes) s.life -= dt;
  for (const s of sparks) s.life -= dt;
  dust = dust.filter(d => d.life > 0); slashes = slashes.filter(s => s.life > 0); sparks = sparks.filter(s => s.life > 0);
  const boss = bossAlive();
  mobs = mobs.filter(m => !m.gone);
  for (const r of respawns) if ((r.t -= dt) <= 0 && boss) mobs.push(newMob(r.m.def, r.m.home, false, r.m.area));
  respawns = respawns.filter(r => r.t > 0); shots = shots.filter(s => s.life > 0);
  texts = texts.filter(t => t.life > 0);
  if (boss && !bossAlive()) { say(player.x, player.y - 190, 'ประตูเปิดแล้ว! ไปขวาสุดแล้ว' + (TOUCH ? 'ดันจอยขึ้น' : 'กด ↑'), '#ffe066'); sfx('gate', 1, 0); }
  if (!bossAlive() && player.hp > 0 && Math.abs(player.x - (LEVEL_W - 110)) < 60 && player.y === FLOOR && (pressed.ArrowUp || pressed.KeyW)) {
    score += 500;
    dirty();
    if (++stage >= STAGES.length) { stage = STAGES.length - 1; state = 'win'; sfx('win', 1, 0); }
    else { sfx('warp', 1, 0); loadStage(); }
  }
  moveCamera(1 - Math.pow(0.002, dt));
}

// ---------- วาดภาพ ----------
// ขยาย canvas ตามความละเอียดจอจริง ภาพจึงคมบนมือถือและจอ 2K
// quality ลดเองเมื่อเครื่องวาดไม่ทัน (ดู watch)
let quality = 1;
function fit() {
  const k = Math.max(0.75, Math.min(2, cv.clientWidth * devicePixelRatio / W) * quality), w = Math.round(W * k);
  if (cv.width !== w) { cv.width = w; cv.height = Math.round(H * k); for (const n in stamps) delete stamps[n]; }
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.imageSmoothingQuality = 'low'; // ภาพย่อมาพอดีแล้ว
}
const ready = i => i.close ? i.width : i.complete && i.naturalWidth;

// วาดของที่ไม่เปลี่ยนเก็บไว้เป็นภาพ แล้วแปะซ้ำ วาดใหม่เมื่อ ver เปลี่ยน
const stamps = {};
function stamp(name, ver, w, h, draw, zoom = 1) {
  let s = stamps[name];
  if (!s) { s = stamps[name] = document.createElement('canvas'); s.k = cv.width / W * zoom; s.width = Math.ceil(w * s.k); s.height = Math.ceil(h * s.k); s.c = s.getContext('2d'); }
  if (s.ver !== ver) {
    s.ver = ver; const main = ctx; ctx = s.c; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, s.width, s.height); ctx.setTransform(s.k, 0, 0, s.k, 0, 0); ctx.imageSmoothingQuality = 'high';
    draw(); ctx = main;
  }
  return s;
}

function sprite(image, frame, x, y, dir, scale = 1, sy = scale) {
  if (!ready(image)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * scale, sy);
  const c = (image.naturalWidth || image.width) / 8; // ชีตเรียงแถวละ 8 เฟรม
  ctx.drawImage(image, frame % 8 * c, Math.floor(frame / 8) * c, c, c, -PX, -PY, CELL, CELL);
  ctx.restore();
}

function text(msg, x, y, size = 18, color = '#fff', align = 'center', edge = '#3b2040') {
  ctx.font = `500 ${size}px Mitr, system-ui, "Noto Sans Thai", sans-serif`;
  ctx.textAlign = align; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3.5, size / 5); ctx.strokeStyle = edge;
  ctx.strokeText(msg, x, y); ctx.fillStyle = color; ctx.fillText(msg, x, y);
}

function round(x, y, w, h, r, fill, stroke, lw = 3) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function vgrad(y0, y1, a, b) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function blob(x, y, rx, ry, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); }

// ภาพฉากแต่ละไฟล์มี 2 ช่อง: บน = เมือง, ล่าง = ทุ่ง
// ฉากหลังย่อ/กลับด้าน/ใส่หมอกไว้ล่วงหน้าเท่าขนาดจอ แล้วแปะ 1:1 ทุกเฟรม
function background(id, offset, panel, alpha = 1, lift = 0, fog = '') {
  const image = raw(`assets/bg/${id}.jpg`);
  if (!ready(image) || alpha <= 0) { if (alpha >= 1) { ctx.fillStyle = '#8fb4e8'; ctx.fillRect(0, 0, W, H); } return; }
  const iw = image.naturalWidth || image.width, half = (image.naturalHeight || image.height) / 2, bh = H * 1.16, bw = iw * bh / half, k = cv.width / W;
  const s = stamp('bg' + panel, id + fog, bw * 2, bh, () => {
    // แผ่นที่สองกลับด้านเพื่อให้รอยต่อเนียน
    ctx.drawImage(image, 0, panel * half + 1, iw, half - 2, 0, 0, bw, bh);
    ctx.translate(bw * 2, 0); ctx.scale(-1, 1); ctx.drawImage(image, 0, panel * half + 1, iw, half - 2, 0, 0, bw, bh);
    if (fog) { ctx.fillStyle = vgrad(0, bh, '#ffffff22', fog); ctx.fillRect(0, 0, bw * 2, bh); }
  });
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = Math.min(1, alpha); ctx.imageSmoothingEnabled = false;
  const y = -Math.round((bh - H) * (1 - lift) * k), pw = s.width - 1, x = Math.round(offset * k) % pw, a = Math.min(cv.width, pw - x), sh = Math.min(cv.height, s.height + y);
  ctx.drawImage(s, x, -y, a, sh, 0, 0, a, sh);
  if (a < cv.width) ctx.drawImage(s, 0, -y, cv.width - a, sh, a, 0, cv.width - a, sh);
  ctx.restore(); ctx.imageSmoothingEnabled = true;
}
const PETAL = { jian: '#ffb13d', fan: '#fff3b8', rifle: '#ffffff', tiger: '#ffe0a0', shade: '#7dffd8', lotus: '#ffb6d0' };
function petals() {
  const glow = stage === 1 || stage === 4; // ด่านดาวและถ้ำเป็นละอองแสงแทนกลีบไม้
  for (let i = 0; i < 22; i++) {
    const sp = 18 + i % 5 * 9, x = ((i * 137 - clock * sp * 1.4 - cam * ZOOM * (0.5 + i % 3 * 0.2)) % (W + 40) + W + 40) % (W + 40) - 20;
    const y = glow ? (H - (clock * sp * 0.6 + i * 71) % H) : (clock * sp + i * 71) % H, a = clock * (1 + i % 3) + i;
    ctx.save(); ctx.translate(x + Math.sin(a) * 12, y); ctx.globalAlpha = glow ? 0.45 + Math.sin(a * 2) * 0.35 : 0.8;
    if (glow) blob(0, 0, 1.3 + i % 3 * 0.7, 1.3 + i % 3 * 0.7, PETAL[STAGES[stage]]);
    else { ctx.rotate(a); ctx.scale(1, 0.5 + Math.abs(Math.sin(a)) * 0.5); blob(0, 0, 3 + i % 3 * 0.6, 1.9, PETAL[STAGES[stage]]); }
    ctx.restore();
  }
}

// รอยฟันรูปจันทร์เสี้ยว เกาะตามตัวละคร
function slash(s, p) {
  const k = 1 - s.life / s.max, big = s.kind === 'attack', kick = s.kind === 'kick' || s.kind === 'airKick';
  const R = (big ? 82 : kick ? 64 : 40) * (s.fin ? 1.45 : 1), up = s.kind === 'uppercut';
  ctx.save(); ctx.translate(p.x + s.dir * (big ? 22 : 30), p.y - (up ? 72 : 48)); ctx.scale(s.dir, s.flip ? -1 : 1);
  ctx.rotate((up ? -1.3 : -0.5) + k * 0.9); ctx.globalAlpha = 1 - k * k;
  const g = ctx.createRadialGradient(0, 0, R * 0.45, 0, 0, R);
  g.addColorStop(0, '#fff0'); const tint = p.eq.weapon && p.eq.weapon.rar ? RARITY[p.eq.weapon.rar].color : p.hero.color; // อาวุธหายากเปลี่ยนสีรอยฟัน
  g.addColorStop(0.65, tint + 'aa'); g.addColorStop(0.9, '#fffffff0'); g.addColorStop(1, tint);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, -1.05, 1.05); ctx.arc(-R * 0.32, 0, R * 0.92, 0.92, -0.92, true); ctx.fill();
  ctx.restore();
}
function spark(s) {
  const k = 1 - s.life / 0.25; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.globalAlpha = 1 - k;
  for (const [r, c] of [[s.r, '#ffb52e'], [s.r * 0.68, '#fff6c9']]) {
    ctx.fillStyle = c; ctx.beginPath();
    for (let i = 0; i < 12; i++) { const q = r * (0.5 + k * 0.6) * (i % 2 ? 0.45 : 1), a = i * Math.PI / 6; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    ctx.fill();
  }
  ctx.restore();
}

function portal(x, y, open) {
  blob(x, y - 2, 52, 10, '#3b204055');
  ctx.save(); ctx.translate(x, y - 98); ctx.scale(1.36, 1.36);
  if (open) for (const [r, a] of [[26, '22'], [15, '44']]) { ctx.lineWidth = 15 + r; ctx.strokeStyle = '#fff2a0' + a; ctx.beginPath(); ctx.ellipse(0, 0, 42, 64, 0, 0, 7); ctx.stroke(); }
  ctx.lineWidth = 15; ctx.strokeStyle = '#3b2040'; ctx.beginPath(); ctx.ellipse(0, 0, 42, 64, 0, 0, 7); ctx.stroke();
  ctx.lineWidth = 11; ctx.strokeStyle = open ? '#ffcf5a' : '#a79ab8'; ctx.stroke();
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 60);
  g.addColorStop(0, open ? '#ffffff' : '#6d5f86'); g.addColorStop(0.5, open ? '#a8ecff' : '#54476e'); g.addColorStop(1, open ? '#7a6cf0' : '#3f3357');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 37, 59, 0, 0, 7); ctx.fill();
  if (open) for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = '#ffffffb0'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
    ctx.ellipse(0, 0, 10 + i * 9, 18 + i * 14, 0, clock * 3 + i * 2, clock * 3 + i * 2 + 2.2); ctx.stroke();
  }
  ctx.restore();
}

function bar(x, y, w, v, max, c1, c2, h = 12) {
  round(x - 2.5, y - 2.5, w + 5, h + 5, h, '#3b2040');
  const k = Math.max(0, Math.min(1, v / max)) * w;
  if (k > 1) {
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.clip();
    ctx.fillStyle = vgrad(y, y + h, c1, c2); ctx.fillRect(x, y, k, h);
    ctx.fillStyle = '#ffffff66'; ctx.fillRect(x, y + 1.5, k, h * 0.28); ctx.restore();
  }
}

// ของดรอป ลอยขึ้นลงเบา ๆ ของสวมใส่มีแสงตามความหายาก
function drawDrop(d) {
  const rest = d.y >= d.floor && !d.vy, y = d.y - 30 + (rest ? Math.sin(clock * 3 + d.x) * 5 : 0), i = img(itemIcon(d.item));
  if (d.age > 84 && Math.floor(clock * 8) % 2) return;
  blob(d.x, d.floor + 1, 20, 5, '#3b204044');
  if (d.item.slot && d.item.rar) {
    const g = ctx.createRadialGradient(d.x, y, 4, d.x, y, 48), c = RARITY[d.item.rar].color;
    g.addColorStop(0, '#fff'); g.addColorStop(0.35, c + 'aa'); g.addColorStop(1, c + '00'); ctx.fillStyle = g; ctx.fillRect(d.x - 48, y - 48, 96, 96);
  }
  if (ready(i)) ctx.drawImage(i, d.x - 29, y - 29, 58, 58);
}

// เอฟเฟกต์สกิลตามชนิด
function drawZone(z) {
  const k = Math.min(1, z.age / 0.45), live = z.left > 0, a = live ? 1 : Math.max(0, 1 - k);
  ctx.save(); ctx.translate(z.x, z.y - 55); ctx.lineCap = 'round';
  if (z.kind === 'slash') {
    for (let i = 0; i < 3; i++) {
      const q = (z.age * 5 + i * 0.33) % 1;
      ctx.save(); ctx.scale(z.dir, 1); ctx.translate(-z.r * 0.5, (i - 1) * 26); ctx.rotate((i - 1) * 0.35); ctx.globalAlpha = a * (1 - q) * 0.95;
      const w = z.r * 1.6 * (0.5 + q * 0.6);
      for (const [h, c] of [[30, z.color], [13, '#fff']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-20, 8); ctx.quadraticCurveTo(w * 0.55, -h, w, -6); ctx.quadraticCurveTo(w * 0.55, h * 0.5, -20, 8); ctx.fill(); }
      ctx.restore();
    }
  } else if (z.kind === 'rain') {
    ctx.globalAlpha = a * 0.35; blob(0, 56, z.r, 20, z.color);
    for (let i = 0; i < Math.round(z.r / 20); i++) {
      const q = (z.age * 2.6 + i * 0.37) % 1, x = ((i * 0.618) % 1 - 0.5) * 2 * z.r, y = -560 + q * 610;
      ctx.globalAlpha = a; ctx.strokeStyle = z.color; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x - z.dir * 34, y - 90); ctx.lineTo(x, y); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.stroke(); blob(x, y, 12, 12, '#fff6c9');
    }
  } else if (z.kind === 'dash') {
    ctx.globalAlpha = a * 0.7;
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#fff' : z.color; ctx.beginPath(); ctx.ellipse(-z.dir * (60 + i * 18), -36 + i * 24, 110 - i * 12, 5, 0, 0, 7); ctx.fill(); }
  } else {
    // nova / buff / heal: วงแหวนแผ่ออก พร้อมละอองขึ้น
    const up = z.kind === 'buff' || z.kind === 'heal', c = z.kind === 'heal' ? '#7dff9a' : z.color;
    for (let i = 0; i < 2; i++) {
      const q = live ? (z.age * 3 + i * 0.5) % 1 : Math.min(1, k + i * 0.2);
      ctx.globalAlpha = Math.max(0, 1 - q); ctx.strokeStyle = i ? '#fff' : c; ctx.lineWidth = 18 * (1 - q) + 2;
      ctx.beginPath(); ctx.ellipse(0, up ? 50 : 0, z.r * q, z.r * q * (up ? 0.25 : 0.5), 0, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = a;
    for (let i = 0; i < 10; i++) { const q = i * 0.628 + z.age * 4, d = up ? 50 : z.r * (0.3 + k * 0.6); blob(Math.cos(q) * d, (up ? 50 - ((z.age * 260 + i * 29) % 170) : Math.sin(q) * d * 0.5), 6, 6, i % 2 ? '#fff' : c); }
  }
  ctx.restore();
}

const FOG = () => stage === 4 ? '#9a7cff40' : '#fff4e070';
function drawWorld() {
  const p = player, id = STAGES[stage], x0 = Math.floor(cam / 480) * 480, lift = 1 - (camY - SKY) / (FLOOR + BOTTOM - VH - SKY);
  const seen = (x, r = 0) => x + r > cam - 40 && x - r < cam + VW + 40;
  const fog = FOG(), city = (cam - (ARENA - VW)) / 500;
  if (city < 1) background(id, cam * ZOOM * 0.3, 1, 1, lift, fog);
  background(id, cam * ZOOM * 0.3, 0, city, lift, fog); // ค่อย ๆ เปลี่ยนเป็นฉากเมืองใกล้บอส
  ctx.save();
  if (shake > 0) ctx.translate(Math.sin(clock * 75) * shake * 16, Math.cos(clock * 62) * shake * 11); // สั่นแล้วค่อย ๆ หาย
  ctx.scale(ZOOM, ZOOM); ctx.translate(-cam, -camY);
  for (const d of decos) {
    const i = sceneImg('deco' + d.k), s = 160 * d.s;
    if (ready(i) && seen(d.x, s / 2)) ctx.drawImage(i, d.x - s / 2, d.y - s * 0.95 + 3, s, s);
  }
  const ri = sceneImg('rope');
  for (const r of ropes) if (ready(ri) && seen(r.x, 20)) {
    ctx.save(); ctx.beginPath(); ctx.rect(r.x - 20, r.top, 40, r.base - r.top - 12); ctx.clip();
    for (let y = r.top; y < r.base; y += 60) ctx.drawImage(ri, r.x - 17, y, 34, 60.5);
    ctx.restore();
  }
  for (const f of platforms) {
    const i = sceneImg('island' + f.w);
    if (ready(i) && seen(f.x + f.w / 2, f.w / 2 + 20)) ctx.drawImage(i, f.x - 20, f.y - 17, f.w + 40, 110);
  }
  if (seen(LEVEL_W - 110, 110)) portal(LEVEL_W - 110, FLOOR, !bossAlive());
  for (let x = x0; x < cam + VW + 20; x += 480) if (ready(sceneImg('ground'))) ctx.drawImage(sceneImg('ground'), x, FLOOR - 17, 480.5, 240);

  for (const m of mobs) {
    if (!seen(m.x, 200)) continue;
    ctx.globalAlpha = Math.min(1, m.age * 2);
    const c = m.def.clips[m.clip], f = Math.floor(m.t * c.fps * c.s), loop = m.clip === 'idle' || m.clip === 'move';
    if (m.clip !== 'defeat') { const far = Math.max(0.5, 1 - (m.area.y - m.y) / 400); blob(m.x, m.area.y + 1, 38 * m.scale * far, 7 * m.scale * far, '#3b204044'); }
    const fr = loop ? f % (c.n * c.s) : Math.min(f, c.n * c.s - 1), im = mobImg(m.def, m.clip);
    ctx.save();
    if (m.air) { ctx.translate(m.x, m.y - 45); ctx.rotate(-m.dir * Math.max(-0.5, Math.min(0.5, m.vy / -1400))); ctx.translate(-m.x, 45 - m.y); } // เอนตัวตอนลอย
    sprite(im, fr, m.x, m.y + 2, m.dir, m.scale);
    if (m.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = m.flash * 4; sprite(im, fr, m.x, m.y + 2, m.dir, m.scale); ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore();
    if (m.clip !== 'defeat' && !m.boss && m.hp < m.max) bar(m.x - 42, m.y - 118, 84, m.hp, m.max, '#ff9aa4', '#ee4560', 10);
    ctx.globalAlpha = 1;
  }

  for (const d of dust) blob(d.x, d.y, d.r, d.r * 0.8, `rgba(255,250,240,${d.life * 1.6})`);
  // เงาฉายลงพื้นหรือชานที่อยู่ใต้เท้า
  let gy = FLOOR;
  for (const f of platforms) if (p.x > f.x - 10 && p.x < f.x + f.w + 10 && f.y >= p.y - 1) gy = Math.min(gy, f.y);
  const far = Math.max(0.45, 1 - (gy - p.y) / 260); if (!p.rope) blob(p.x, gy + 1, 30 * far, 6 * far, '#3b204055');
  for (const z of zones) if (z.kind !== 'slash') drawZone(z);
  for (const d of drops) drawDrop(d);
  const pc = p.hero.clips[p.clip];
  const fps = (p.action && moveOf(p))?.fps ?? (p.clip === 'hit' ? 16 : p.clip === 'fall' ? 10 : pc.fps);
  let frame = Math.floor(p.t * fps * pc.s); const all = pc.n * pc.s;
  frame = ['idle', 'run', 'climb'].includes(p.clip) ? frame % all : Math.min(frame, all - 1);
  // ยืดหดเล็กน้อยตามความเร็วแนวดิ่ง ให้ดูนุ่ม
  const st = p.ground || p.rope ? 0 : Math.max(-0.05, Math.min(0.06, -p.vy / 12000));
  ctx.globalAlpha = p.hp > 0 && p.inv > 0 && !p.skill && Math.floor(clock * 14) % 2 ? 0.45 : 1;
  sprite(heroImg(p.hero, p.clip), frame, p.x, p.y + 2, p.dir, HERO_SCALE * (1 - st), HERO_SCALE * (1 + st));
  ctx.globalAlpha = 1;
  // ป้ายชื่อใต้เท้า
  ctx.drawImage(stamp('name', p.hero.name, 260, 36, () => {
    ctx.font = '500 24px Mitr, sans-serif'; ctx.textAlign = 'center'; const nw = ctx.measureText(p.hero.name).width + 24;
    round(130 - nw / 2, 2, nw, 32, 16, '#3b2040b0'); ctx.fillStyle = '#fff'; ctx.fillText(p.hero.name, 130, 26);
  }, ZOOM), p.x - 130, p.y + 12, 260, 36);
  for (const z of zones) if (z.kind === 'slash') drawZone(z);
  for (const s of slashes) slash(s, p);
  for (const s of shots) {
    const L = 60 * s.size, g = ctx.createLinearGradient(s.x - s.dir * L, 0, s.x, 0); g.addColorStop(0, s.color + '00'); g.addColorStop(1, s.color);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x - s.dir * L, s.y); ctx.quadraticCurveTo(s.x, s.y - 14 * s.size, s.x + s.dir * 6 * s.size, s.y); ctx.quadraticCurveTo(s.x, s.y + 14 * s.size, s.x - s.dir * L, s.y); ctx.fill();
    blob(s.x, s.y, 11 * s.size, 9 * s.size, s.color); blob(s.x + s.dir * 2, s.y - 1, 6 * s.size, 5 * s.size, '#fff');
  }
  for (const s of sparks) spark(s);
  for (const t of texts) { ctx.globalAlpha = Math.min(1, t.life * 3); text(t.msg, t.x, t.y, typeof t.msg === 'number' ? (t.big ? 62 : 46) : 34, t.color); }
  ctx.globalAlpha = 1;
  ctx.restore();
  petals();
  drawHud();
}

function drawHud() {
  const p = player, pill = 'rgba(255,250,240,.9)', dark = '#3b2040', st = stats();
  const ver = [p.hero.id, p.lv, Math.ceil(p.hp), Math.floor(p.sp), st.hp, st.sp, p.xp, p.buffs.map(b => b.key + Math.ceil(b.t))].join();
  ctx.drawImage(stamp('hud', ver, 420, 84, () => {
  ctx.scale(0.8, 0.8);
  round(12, 12, 292, 84, 26, pill, dark);
  // รูปหน้าตัวละครในวงกลม
  ctx.save(); ctx.beginPath(); ctx.arc(54, 54, 33, 0, 7); ctx.fillStyle = p.hero.color; ctx.fill(); ctx.clip();
  sprite(raw(`assets/heroes/${p.hero.id}/idle.webp`), 0, 50, 126, 1, 0.84); ctx.restore();
  ctx.beginPath(); ctx.arc(54, 54, 33, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = dark; ctx.stroke();
  round(28, 78, 52, 20, 10, '#ffcf5a', dark, 2.5); text('Lv.' + p.lv, 54, 93, 13, '#fff');
  ctx.font = '500 16px Mitr, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = dark; ctx.fillText(p.hero.name + ' · ' + p.hero.job, 98, 33);
  bar(100, 42, 188, p.hp, st.hp, '#ff9aa4', '#ee4560', 14); bar(100, 62, 188, p.sp, st.sp, '#9adcff', '#3f93ee', 14); bar(100, 82, 188, p.xp, needXp(), '#fff0a0', '#ffb52e', 5);
  text(`HP ${Math.ceil(p.hp)}/${st.hp}`, 194, 53.5, 11.5); text(`SP ${Math.floor(p.sp)}/${st.sp}`, 194, 73.5, 11.5);
  // บัฟที่ทำงานอยู่
  p.buffs.forEach((b, i) => {
    const im = img(`assets/skills/${p.hero.id}-${b.key}.webp`);
    if (ready(im)) ctx.drawImage(im, 314 + i * 42, 14, 36, 36); text(Math.ceil(b.t) + '', 332 + i * 42, 62, 13);
  });
  }), 0, 0, 420, 84);
  minimap(pill, dark);
  drawCombo();
  const boss = mobs.find(m => m.boss);
  if (boss && p.x > ARENA - 200) { text(boss.def.name, W / 2, 28, 17, '#ffe9a8'); bar(W / 2 - 180, 37, 360, boss.hp, boss.max, '#ff9aa4', '#d8324f', 12); }
  if (stage === 0 && p.x < 900 && TOUCH) {
    text('จอยซ้าย เดิน ปีนเชือก   ดันลง + โดด ลงจากชาน', W / 2, 100, 17);
    text('ปุ่มเสย หรือ ดันลง + ต่อย/เตะ ให้มอนลอย   แตะช่อง + เพื่อใส่สกิล', W / 2, 126, 17);
  } else if (stage === 0 && p.x < 900) {
    text('←→ วิ่ง   Space กระโดด   ↑↓ ปีนเชือก   ↓+Space ลงจากชาน', W / 2, 100, 15);
    text('J หมัด   K เตะ   L อาวุธ   ↓+J/K เสยลอย   I กระเป๋า   O สกิล   H ปุ่มลัด', W / 2, 122, 15);
  }
}

// แผนที่ย่อ: ชาน เชือก มอนสเตอร์ บอส ประตู และตัวผู้เล่น
// ตัวนับคอมโบ เด้งทุกครั้งที่โดน สีเปลี่ยนตามจำนวน แถบล่างคือเวลาที่เหลือก่อนขาดช่วง
function drawCombo() {
  const c = player.combo; if (c.n < 2) return;
  const col = COMBO_RANK.find(r => c.n >= r[0])[2], z = 1 + c.pop * 0.35;
  ctx.save(); ctx.translate(TOUCH ? 84 : W - 96, TOUCH ? 200 : 176); // จอสัมผัสย้ายไปซ้าย หลบปุ่มโจมตี ctx.globalAlpha = Math.min(1, c.t * 3);
  ctx.save(); ctx.rotate(-0.07); ctx.scale(z, z); text(c.n + '', 0, 8, 50, col); ctx.restore();
  text('คอมโบ', 0, 34, 19); bar(-44, 44, 88, c.t, COMBO_TIME, '#fff0a0', '#ffa94a', 6);
  ctx.restore();
}

function minimap(pill, dark) {
  const w = 216, x = W - w - 10, y = 30, h = 54, sx = (w - 16) / LEVEL_W, sy = (h - 10) / (FLOOR - SKY + 40);
  const X = v => x + 8 + v * sx, Y = v => y + h - 6 - (FLOOR - v) * sy;
  ctx.drawImage(stamp('map', [stage, score], w + 10, 100, () => {
  ctx.translate(5 - x, 0);
  round(x, 8, w, h + 28, 14, pill, dark, 2.5);
  ctx.font = '500 11.5px Mitr, sans-serif'; ctx.fillStyle = dark; ctx.textAlign = 'left'; ctx.fillText(`${stage + 1}/6 ${STAGE_NAMES[stage]}`, x + 10, 24);
  ctx.textAlign = 'right'; ctx.fillText(`${score}`, x + w - 10, 24);
  round(x + 5, y, w - 10, h, 9, '#4a3a68');
  ctx.fillStyle = '#ffd98a'; for (const r of ropes) ctx.fillRect(X(r.x) - 0.4, Y(r.top), 0.9, (r.base - r.top) * sy);
  ctx.fillStyle = '#9fe08a'; ctx.fillRect(X(0), Y(FLOOR), LEVEL_W * sx, 2); for (const f of platforms) ctx.fillRect(X(f.x), Y(f.y), f.w * sx, 1.6);
  }), x - 5, 0, w + 10, 100);
  ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 1; ctx.strokeRect(X(cam), Y(camY), VW * sx, Math.min(VH * sy, y + h - Y(camY)));
  for (const m of mobs) if (m.clip !== 'defeat') blob(X(m.x), Y(m.y) - 2, m.boss ? 3.6 : 1.5, m.boss ? 3.6 : 1.5, m.boss ? '#ff5470' : '#ffa08a');
  blob(X(LEVEL_W - 110), Y(FLOOR) - 3, 2.4, 3.4, bossAlive() ? '#a79ab8' : '#8fe8ff');
  blob(X(player.x), Y(player.y) - 2.5, 3.4, 3.4, '#fff'); blob(X(player.x), Y(player.y) - 2.5, 2.3, 2.3, '#ffc928');
}

function drawSelect() {
  background('jian', 0, 0, 1, 0.5);
  ctx.fillStyle = vgrad(0, H, '#fff6e055', '#6a4bc0aa'); ctx.fillRect(0, 0, W, H);
  text('หกวิถีผนึกฟ้า', W / 2, 76, 54, '#ffdf7a');
  text(TOUCH ? 'แตะเพื่อเลือกตัวละคร' : 'เลือกตัวละคร (←→ แล้วกด Enter หรือแตะ 2 ครั้ง)', W / 2, 114, 18);
  DATA.heroes.forEach((h, i) => {
    const x = 105 + i * 150, on = i === sel, clip = on ? 'run' : 'idle', y = on ? 134 : 142;
    round(x - 68, y, 136, 252, 24, on ? vgrad(y, y + 252, '#fffdf4', h.color) : '#fffaf0b8', on ? '#3b2040' : '#3b204088', on ? 4 : 3);
    blob(x, 312, 38, 8, '#3b204033');
    sprite(raw(`assets/heroes/${h.id}/${clip}.webp`), Math.floor(clock * h.clips[clip].fps * h.clips[clip].s) % (8 * h.clips[clip].s), x + 3, 312, 1, on ? 1.04 : 0.9);
    const sv = readSaveCached(h.id);
    text(h.name, x, 346, 19, on ? '#fff' : h.color); text(sv ? `Lv.${sv.lv} · ด่าน ${Math.min(6, sv.stage + 1)}` : h.job, x, 372, 14, sv ? '#ffe38a' : '#fff');
  });
  const b = 1 + Math.sin(clock * 4) * 0.03;
  ctx.save(); ctx.translate(W / 2, 443); ctx.scale(b, b); round(-110, -30, 220, 56, 28, vgrad(-30, 26, '#ffe38a', '#ff9f43'), '#3b2040', 4); text(readSaveCached(DATA.heroes[sel].id) ? 'เล่นต่อ' : 'เริ่มเกม', 0, 8, 28); ctx.restore();
  if (!TOUCH) text('J หมัด • K เตะ • L อาวุธ • Space กระโดด • ↑↓ ปีนเชือก • I กระเป๋า • O สกิล • H ปุ่มลัด', W / 2, 508, 15);
}

function overlay(title, sub) {
  ctx.fillStyle = '#3b204088'; ctx.fillRect(0, 0, W, H);
  round(W / 2 - 270, H / 2 - 90, 540, 160, 36, '#fffaf0f2', '#3b2040', 4);
  text(title, W / 2, H / 2, 50, '#ffcf5a');
  ctx.font = '500 19px Mitr, sans-serif'; ctx.fillStyle = '#3b2040'; ctx.fillText(sub, W / 2, H / 2 + 42);
}

function drawLoad() {
  const k = load.done / load.total;
  ctx.fillStyle = vgrad(0, H, '#8fc7f5', '#c9a8f0'); ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { const x = (i * 173 + clock * (10 + i * 3)) % (W + 240) - 120, y = 60 + i * 53 % 420, r = 30 + i * 7 % 26; for (const [a, b, q] of [[-1, .2, .7], [0, 0, 1], [1, .25, .75]]) blob(x + a * r, y + b * r, r * q, r * q * .8, '#ffffff55'); }
  text('หกวิถีผนึกฟ้า', W / 2, 196, 56, '#ffdf7a');
  // คำโปรยกวน ๆ เอียงโยกไปมา ส่วนเครื่องหมายคำถามเด้งดึ๋ง
  ctx.save(); ctx.translate(W / 2, 246); ctx.rotate(-0.05 + Math.sin(clock * 3) * 0.035);
  const pop = 1 + Math.abs(Math.sin(clock * 4)) * 0.06; ctx.scale(pop, pop);
  text('ผนึกทำไมงง', -14, 8, 30, '#ff8fb0');
  ctx.restore();
  ctx.save(); ctx.translate(W / 2 + 90, 246 - Math.abs(Math.sin(clock * 5)) * 14); ctx.rotate(0.12 + Math.sin(clock * 6) * 0.25);
  text('?', 0, 10, 42, '#8dffb0'); ctx.restore();
  bar(W / 2 - 210, 290, 420, k, 1, '#fff0a0', '#ffa94a', 22);
  text(`${Math.round(k * 100)}%`, W / 2, 307, 17);
  text(`กำลังโหลดภาพทั้งหมด ${load.done}/${load.total} ไฟล์`, W / 2, 352, 17);
}

// ม่านชื่อด่านระหว่างเตรียมภาพ
function drawHold() {
  const a = 1 - Math.min(1, (hold.out || 0) / 0.35), pop = Math.min(1, hold.t * 4);
  if (!hold.out) background(STAGES[stage], 0, 0, 0.01, 1, FOG()); // เตรียมฉากเมืองไว้ก่อนเดินไปถึง
  ctx.globalAlpha = a; ctx.fillStyle = vgrad(0, H, '#6f8fe0', '#b58cf0'); ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, 250 + (1 - pop) * 30); text(`ด่าน ${stage + 1}`, 0, -30, 26, '#fff'); text(STAGE_NAMES[stage], 0, 34, 56, '#ffdf7a'); ctx.restore();
  ctx.globalAlpha = 1;
}

function draw() {
  fit();
  if (state === 'load') return drawLoad();
  if (state === 'select') return drawSelect();
  drawWorld();
  if (hold) drawHold();
  if (state === 'pause') overlay('พักเกม', TOUCH ? 'แตะจอเพื่อเล่นต่อ' : 'กด P หรือแตะจอเพื่อเล่นต่อ');
  if (state === 'over') overlay('พ่ายแพ้', `คะแนน ${score} • กด Enter เพื่อเกิดใหม่ต้นด่าน`);
  if (state === 'win') overlay('ผนึกฟ้าสำเร็จ!', `คะแนน ${score} • กด Enter เพื่อเล่นอีกครั้ง`);
}

let last = performance.now(), beat = 1 / 60;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = (now - last) / 1000; last = now;
  // เวลาต่อเฟรมแกว่งเล็กน้อยเสมอ ใช้ค่าเฉลี่ยเมื่อใกล้เคียง ภาพเลื่อนจึงนิ่ง
  if (Math.abs(raw - beat) < beat * 0.4) beat += (raw - beat) * 0.1; else if (raw < 0.1) beat += (raw - beat) * 0.02;
  const dt = Math.min(0.06, Math.abs(raw - beat) < beat * 0.4 ? beat : raw);
  // เครื่องช้าแบ่งคำนวณหลายก้าว เกมไม่กลายเป็นสโลว์โมชัน
  const n = Math.max(1, Math.ceil(dt / 0.018));
  for (let i = 0; i < n; i++) { update(dt / n); for (const k in pressed) delete pressed[k]; click = null; }
  draw(); syncUi(); tune(); watch(raw);
}

// เพลงตามสถานการณ์
function tune() {
  if (state === 'load') return;
  if (state === 'select') return music('title');
  if (state === 'over' || state === 'win') return music(null);
  music(bossAlive() && player.x > ARENA - 200 ? 'boss' : STAGES[stage]);
}

// วาดไม่ทันต่อเนื่อง 1.5 วินาทีให้ลดความละเอียดทีละขั้น ถ้าลดแล้วไม่เร็วขึ้นให้คืนค่าเดิมและเลิกลอง
const pace = { t: 0, n: 0, last: 0, off: false };
function watch(raw) {
  if (pace.off || state !== 'play' || hold || raw > 0.25) { pace.t = pace.n = 0; return; }
  pace.t += raw; pace.n++;
  if (pace.t < 1.5) return;
  const avg = pace.t / pace.n; pace.t = pace.n = 0;
  if (pace.last) { if (avg > pace.last * 0.92) { quality = pace.old; pace.off = true; } pace.last = 0; return; }
  if (avg > 0.0215 && quality > 0.5) { pace.last = avg; pace.old = quality; quality *= 0.75; }
}

// เปิดที่เก็บภาพในเครื่อง (sw.js) ตอบ true ถ้ามีครบทุกไฟล์แล้ว และลบภาพรุ่นเก่าทิ้ง
async function openStore(list) {
  if (!('serviceWorker' in navigator) || !window.caches || location.protocol === 'file:') return false;
  try {
    await navigator.serviceWorker.register('sw.js');
    // เปิดครั้งแรกรอให้ตัวเก็บพร้อมก่อนเริ่มโหลด ไม่งั้นไฟล์ช่วงแรกจะไม่ถูกเก็บ
    if (!navigator.serviceWorker.controller) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 2500))]);
    const c = await caches.open('hokwithi-assets'), want = new Set(list.map(p => new URL(url(p), location.href).href)), have = new Set();
    for (const q of await c.keys()) { if (want.has(q.url)) have.add(q.url); else if (q.url.includes('?h=')) c.delete(q); }
    return have.size === want.size;
  } catch { return false; } // โหมดส่วนตัวหรือพื้นที่เต็ม โหลดจากเน็ตตามเดิม
}

// เรียกจากท้าย touch.js เมื่อทุกสคริปต์พร้อม
async function boot() {
  document.fonts.load('500 20px Mitr', 'กA');
  requestAnimationFrame(loop);
  const all = allAssets(), local = await openStore(all);
  // มีภาพครบในเครื่องแล้ว: เตรียมแค่หน้าเลือกตัวละครแล้วเข้าเลย ที่เหลืออ่านจากเครื่องตามหลัง
  const first = local ? all.filter(p => /\/(idle|run)\.webp/.test(p) && p.includes('/heroes/') || p.includes('/bg/jian') || p.includes('/skills/')) : all;
  await Promise.all([loadAll(first), Offline ? renderSfx().catch(() => {}) : 0]);
  if (load.bad) toast(`โหลดภาพไม่สำเร็จ ${load.bad} ไฟล์ ลองรีเฟรชหน้า`);
  state = 'select';
  if (local) loadAll(all, 4, true);
}
