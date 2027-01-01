'use strict';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 960, H = 540, FLOOR = 470, CELL = 192, SRC = 384, HERO_SCALE = 0.92, PX = 96, PY = 166, LEVEL_W = 6200, GRAVITY = 2000;
// กล้องมองกว้าง 2 เท่าของจอ ตัวละครจึงสูงราว 12% ของความสูงจอ
const ZOOM = 0.5, VW = W / ZOOM, VH = H / ZOOM, SKY = FLOOR - 1400, ARENA = LEVEL_W - 1700;
// ระยะพื้นดินใต้เท้าที่เห็นบนจอ จอสัมผัสเผื่อที่ให้ปุ่มไม่บังตัวละคร
const BOTTOM = matchMedia('(pointer:coarse)').matches ? 220 : 140;
const STAGES = ['jian', 'fan', 'rifle', 'tiger', 'shade', 'lotus'];
const STAGE_NAMES = ['ยอดกระบี่เมฆา', 'เวหาดารา', 'อรุณสมุทร', 'โอเอซิสเขี้ยวทอง', 'จันทร์เร้นพิภพ', 'อารามบัวพันไพร'];
// อาชีพที่ใช้ปุ่ม L ยิงกระสุน (ที่เหลือฟันระยะประชิด)
const RANGED = { fan: '#b6a0ff', rifle: '#ffd25a', shade: '#ff7188', lotus: '#ffcd78' };

// ---------- โหลดภาพ ----------
const images = {};
function img(path) {
  if (!images[path]) { images[path] = new Image(); images[path].src = path; }
  return images[path];
}
const heroImg = (h, k) => img(`assets/heroes/${h.id}/${k}.webp`);
const mobImg = (m, k) => img(`assets/monsters/${m.code}/${k}.webp`);
const sceneImg = k => img(`assets/scenery/${STAGES[stage]}/${k}.webp`);
// โหลดล่วงหน้า กันภาพหายตอนเปลี่ยนท่าหรือเปลี่ยนด่าน
function preload() {
  for (const k in player.hero.clips) heroImg(player.hero, k);
  for (const m of mobs) for (const k in m.def.clips) mobImg(m.def, k);
  for (const k of ['ground', 'island240', 'island480', 'island840', 'rope', 'deco0', 'deco1', 'deco2']) sceneImg(k);
}

// ---------- เสียง ----------
let audio;
function beep(freq, dur = 0.08, type = 'square', vol = 0.04) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq / 2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
}

// ---------- อินพุต ----------
const keys = {}, pressed = {};
function down(code) {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if (!keys[code]) pressed[code] = true;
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
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
});

// ---------- สถานะเกม ----------
let state = 'select', sel = 0, stage = 0, score = 0, cam = 0, camY = 0, shake = 0, clock = 0;
let player, mobs, respawns, ropes, platforms, shots, texts, drops, decos, dust = [], slashes = [], sparks = [];

function newPlayer(hero) {
  return { hero, x: 120, y: FLOOR, vx: 0, vy: 0, dir: 1, hp: 100, mp: 50, lv: 1, xp: 0, ground: true,
           clip: 'idle', t: 0, action: null, hitDone: new Set(), combo: 0, comboT: 0, inv: 0, drop: 0, rope: null, ropeCool: 0 };
}

// area = ช่วงที่มอนสเตอร์ตัวนั้นเดินได้ (บนชานหรือบนพื้น)
function newMob(def, x, boss, area) {
  const hp = boss ? 240 + stage * 60 : 30 + stage * 10;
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

  shots = []; texts = []; drops = []; dust = []; slashes = []; sparks = [];
  decos = [];
  for (let x = 70, i = 0; x < LEVEL_W - 200; x += 210 + (i * 67) % 150, i++) {
    // ใต้ชานเตี้ยวางได้แค่ของเตี้ย ต้นไม้และโคมจะได้ไม่ทะลุชาน
    const k = platforms.some(f => f.y > FLOOR - 220 && x > f.x - 90 && x < f.x + f.w + 90) ? 1 : i % 3;
    decos.push({ x, y: FLOOR, k, s: (k ? 1.7 : 2.3) + (i * 37 % 30) / 100 });
  }
  platforms.forEach((f, i) => { if (f.w > 300) decos.push({ x: f.x + f.w * (i % 2 ? 0.16 : 0.84), y: f.y, k: 1 + i % 2, s: 1.5 }); });
  Object.assign(player, { x: 120, y: FLOOR, vx: 0, vy: 0, action: null, ground: true, inv: 1, rope: null });
  player.hp = Math.min(100, player.hp + 40);
  moveCamera(1);
  preload();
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
  player = newPlayer(DATA.heroes[sel]);
  stage = 0; score = 0;
  loadStage();
  state = 'play';
}

function say(x, y, msg, color = '#fff') { texts.push({ x, y, msg, color, life: 0.8 }); }

// ---------- การต่อสู้ ----------
// hit = เฟรมที่ดาเมจออก, reach = ระยะด้านหน้า
const MOVES = {
  jab:      { dmg: 8,  reach: 75,  hit: 3, fps: 24 },
  cross:    { dmg: 10, reach: 80,  hit: 3, fps: 22 },
  uppercut: { dmg: 15, reach: 85,  hit: 3, fps: 20 },
  kick:     { dmg: 14, reach: 95,  hit: 3, fps: 18 },
  airKick:  { dmg: 16, reach: 95,  hit: 2, fps: 16 },
  attack:   { dmg: 18, reach: 130, hit: 3, fps: 18 },
  A1:       { dmg: 45, reach: 260, hit: 4, fps: 14, cost: 25 },
};

function act(name) {
  const p = player, mv = MOVES[name];
  if (mv.cost) {
    if (p.mp < mv.cost) return say(p.x, p.y - 140, 'MP ไม่พอ', '#8cf');
    p.mp -= mv.cost;
    say(p.x, p.y - 160, p.hero.clips.A1.name, p.hero.color);
    p.inv = Math.max(p.inv, 0.6);
  }
  p.action = name; p.clip = name; p.t = 0; p.hitDone = new Set(); p.fired = false; p.swung = false;
  beep(mv.cost ? 700 : 320, mv.cost ? 0.3 : 0.07, 'sawtooth');
}

function damageMob(m, dmg, dir) {
  if (m.clip === 'defeat') return;
  dmg = Math.round(dmg * (1 + (player.lv - 1) * 0.12));
  m.hp -= dmg; m.kb = dir * (m.boss ? 60 : 220); shake = 0.1;
  say(m.x, m.y - 115 * m.scale, dmg, '#ffe066');
  beep(180, 0.1);
  sparks.push({ x: m.x - dir * 12, y: m.y - 50 * m.scale, life: 0.25, r: m.boss ? 46 : 34, a: Math.random() * 6 });
  m.flash = 0.12;
  if (m.hp <= 0) {
    m.clip = 'defeat'; m.t = 0;
    if (!m.boss) respawns.push({ m, t: 9 });
    score += m.boss ? 1000 : 100;
    player.xp += m.boss ? 100 : 20;
    if (player.xp >= needXp()) {
      player.xp -= needXp(); player.lv++; player.hp = 100; player.mp = 100;
      say(player.x, player.y - 150, 'เลเวลอัป!', '#7f7'); beep(900, 0.4, 'triangle');
    }
    if (Math.random() < 0.35) drops.push({ x: m.x, y: m.y - 30, floor: m.y, mp: Math.random() < 0.4 });
  } else if (!m.boss || m.clip !== 'attack') { m.clip = 'hit'; m.t = 0; }
}

function hurt(dmg, fromX) {
  const p = player;
  if (p.inv > 0) return;
  p.hp -= dmg; p.inv = 1; p.action = 'hit'; p.clip = 'hit'; p.t = 0;
  p.vx = p.x < fromX ? -260 : 260; p.vy = -250; p.ground = false; p.rope = null; p.ropeCool = 0.4; shake = 0.2;
  say(p.x, p.y - 130, '-' + dmg, '#f66'); beep(90, 0.25, 'sawtooth', 0.08);
  if (p.hp <= 0) { p.hp = 0; p.action = 'fall'; p.clip = 'fall'; p.t = 0; p.inv = 99; }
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
  else if (pressed.Space) { off(); p.vy = move ? -520 : 0; p.dir = move || p.dir; p.clip = 'jump'; beep(420, 0.1, 'triangle'); }
}

function updatePlayer(dt) {
  const p = player, c = p.hero.clips;
  p.t += dt; p.inv -= dt; p.comboT -= dt; p.drop -= dt;
  p.mp = Math.min(100, p.mp + 5 * dt);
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
    if (pressed.KeyJ) {
      p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0; p.comboT = 0.7;
      act(['jab', 'cross', 'uppercut'][p.combo]);
    } else if (pressed.KeyK) act(p.ground ? 'kick' : 'airKick');
    else if (pressed.KeyL) act('attack');
    else if (pressed.KeyU) act('A1');
  }
  if (!busy && pressed.Space && p.ground) {
    if (dn && p.y < FLOOR) { p.drop = 0.25; p.y += 2; }
    else { p.vy = -780; beep(420, 0.1, 'triangle'); }
    p.ground = false;
  }

  if (move && !p.action) p.dir = move;
  if (p.action !== 'hit') p.vx = move * (p.action && p.ground ? 60 : 280);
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
    const mv = MOVES[p.action];
    const fps = mv ? mv.fps : p.action === 'fall' ? 10 : 16;
    const frame = Math.floor(p.t * fps), n = c[p.action].n;
    if (mv && frame >= mv.hit - 1 && !p.swung) {
      p.swung = true;
      const gun = p.action === 'attack' && RANGED[p.hero.id];
      if (!gun && p.action !== 'A1') slashes.push({ kind: p.action, dir: p.dir, life: 0.22, max: 0.22 });
    }
    if (mv && frame >= mv.hit && frame <= mv.hit + 2) {
      if (p.action === 'attack' && RANGED[p.hero.id]) {
        if (!p.fired) { p.fired = true; shots.push({ x: p.x + p.dir * 60, y: p.y - 60, dir: p.dir, life: 0.8, color: RANGED[p.hero.id] }); }
      } else {
        for (const m of mobs) {
          const dx = (m.x - p.x) * p.dir, dy = Math.abs((m.y - 50 * m.scale) - (p.y - 60));
          const both = p.action === 'A1' && Math.abs(dx) < mv.reach; // สกิลโจมตีรอบตัว
          if (!p.hitDone.has(m) && (both || (dx > -20 && dx < mv.reach + 30 * m.scale)) && dy < (p.action === 'A1' ? 170 : 90)) {
            p.hitDone.add(m); damageMob(m, mv.dmg, Math.sign(m.x - p.x) || p.dir);
          }
        }
      }
    }
    if (frame >= n) {
      if (p.action === 'fall') { if (p.t > 1.5) state = 'over'; }
      else p.action = null;
    }
  }
  if (!p.action) {
    const next = !p.ground ? 'jump' : move ? 'run' : 'idle';
    if (p.clip === 'jump' && next !== 'jump') puffs(p.x, p.y, 5);
    if (next !== p.clip) { p.clip = next; p.t = 0; }
    if (next === 'run' && (p.step = (p.step || 0) + dt) > 0.16) { p.step = 0; puffs(p.x - p.dir * 18, p.y, 1); }
  }
}

function updateMob(m, dt) {
  const p = player, clip = m.def.clips[m.clip];
  m.t += dt; m.cool -= dt; m.flash = (m.flash || 0) - dt;
  m.age += dt; m.x += m.kb * dt; m.kb *= Math.pow(0.002, dt);
  m.x = Math.max(m.area.l, Math.min(m.area.r, m.x));
  const done = m.t * clip.fps >= clip.n;
  if (m.clip === 'defeat') { if (done) m.gone = true; return; }
  if (m.clip === 'hit') { if (done) { m.clip = 'idle'; m.t = 0; } return; }

  const dx = p.x - m.x, reach = 65 * m.scale + 20, sameLevel = Math.abs(p.y - m.y) < 70 * m.scale;
  const inArea = p.x > m.area.l - 80 && p.x < m.area.r + 80;
  if (m.clip === 'attack') {
    if (!m.struck && m.t * clip.fps >= 4) {
      m.struck = true;
      if (dx * m.dir > -20 && Math.abs(dx) < reach + 25 && sameLevel) hurt((m.boss ? 18 : 8) + stage * 2, m.x);
    }
    if (done) { m.clip = 'idle'; m.t = 0; m.cool = m.boss ? 0.9 : 1.4; }
    return;
  }
  let next = 'idle';
  if (p.hp > 0 && inArea && Math.abs(p.y - m.y) < (m.boss ? 400 : 160) && Math.abs(dx) < (m.boss ? 900 : 380)) {
    m.dir = Math.sign(dx) || 1;
    if (Math.abs(dx) < reach) {
      if (m.cool <= 0 && sameLevel) { m.clip = 'attack'; m.t = 0; m.struck = false; return; }
    } else { next = 'move'; m.x += m.dir * (m.boss ? 130 : 75 + stage * 8) * dt; }
  } else {
    // เดินลาดตระเวนรอบจุดเกิด
    if (Math.abs(m.x - m.home) > 110) m.dir = Math.sign(m.home - m.x);
    next = 'move'; m.x += m.dir * 40 * dt;
  }
  if (next !== m.clip) { m.clip = next; m.t = 0; }
}

function update(dt) {
  clock += dt; shake -= dt;
  const go = pressed.Enter || pressed.Space || pressed.KeyJ;
  if (state === 'select') {
    if (pressed.ArrowLeft) sel = (sel + 5) % 6;
    if (pressed.ArrowRight) sel = (sel + 1) % 6;
    if (click && click.y > 130 && click.y < 400) { const i = Math.floor((click.x - 30) / 150); if (i >= 0 && i < 6) { if (i === sel) start(); sel = i; } }
    else if (go || (click && click.y >= 400)) start();
    return;
  }
  if (state !== 'play') {
    if (state === 'pause') { if (pressed.KeyP || pressed.Escape || click) state = 'play'; return; }
    if (go || click) state = 'select';
    return;
  }
  if (pressed.KeyP || pressed.Escape) { state = 'pause'; return; }

  updatePlayer(dt);
  for (const m of mobs) updateMob(m, dt);
  for (const s of shots) {
    s.x += s.dir * 900 * dt; s.life -= dt;
    const m = mobs.find(m => m.clip !== 'defeat' && Math.abs(m.x - s.x) < 45 * m.scale && Math.abs(m.y - 50 * m.scale - s.y) < 60 * m.scale);
    if (m) { damageMob(m, 14, s.dir); s.life = 0; }
  }
  for (const d of drops) {
    d.y = Math.min(d.floor - 20, d.y + 150 * dt);
    if (Math.abs(d.x - player.x) < 40 && Math.abs(d.y - (player.y - 40)) < 60) {
      d.got = true;
      if (d.mp) player.mp = Math.min(100, player.mp + 40); else player.hp = Math.min(100, player.hp + 25);
      say(d.x, d.y - 40, d.mp ? '+MP' : '+HP', d.mp ? '#8cf' : '#7f7'); beep(760, 0.15, 'triangle');
    }
  }
  for (const t of texts) { t.y -= 45 * dt; t.life -= dt; }
  for (const d of dust) { d.x += d.vx * dt; d.y -= 18 * dt; d.r += 10 * dt; d.life -= dt; }
  for (const s of slashes) s.life -= dt;
  for (const s of sparks) s.life -= dt;
  dust = dust.filter(d => d.life > 0); slashes = slashes.filter(s => s.life > 0); sparks = sparks.filter(s => s.life > 0);
  const boss = bossAlive();
  mobs = mobs.filter(m => !m.gone);
  for (const r of respawns) if ((r.t -= dt) <= 0 && boss) mobs.push(newMob(r.m.def, r.m.home, false, r.m.area));
  respawns = respawns.filter(r => r.t > 0); shots = shots.filter(s => s.life > 0);
  drops = drops.filter(d => !d.got); texts = texts.filter(t => t.life > 0);
  if (boss && !bossAlive()) { say(player.x, player.y - 190, 'ประตูเปิดแล้ว! ไปขวาสุดแล้วกด ↑', '#ffe066'); beep(600, 0.6, 'triangle'); }
  if (!bossAlive() && player.hp > 0 && Math.abs(player.x - (LEVEL_W - 110)) < 60 && player.y === FLOOR && (pressed.ArrowUp || pressed.KeyW)) {
    score += 500;
    if (++stage >= STAGES.length) { stage = STAGES.length - 1; state = 'win'; }
    else loadStage();
  }
  moveCamera(1 - Math.pow(0.002, dt));
}

// ---------- วาดภาพ ----------
// ขยาย canvas ตามความละเอียดจอจริง ภาพจึงคมบนมือถือและจอ 2K
function fit() {
  const k = Math.max(1, Math.min(2, cv.clientWidth * devicePixelRatio / W));
  if (cv.width !== Math.round(W * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.imageSmoothingQuality = 'high';
}
const ready = i => i.complete && i.naturalWidth;

function sprite(image, frame, x, y, dir, scale = 1, sy = scale) {
  if (!ready(image)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * scale, sy);
  ctx.drawImage(image, frame * SRC, 0, SRC, SRC, -PX, -PY, CELL, CELL);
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
function background(id, offset, panel, alpha = 1, lift = 0) {
  const image = img(`assets/bg/${id}.jpg`);
  if (alpha >= 1) { ctx.fillStyle = '#8fb4e8'; ctx.fillRect(0, 0, W, H); }
  if (!ready(image) || alpha <= 0) return;
  const half = image.naturalHeight / 2, bh = H * 1.16, bw = image.naturalWidth * bh / half, by = -(bh - H) * (1 - lift);
  ctx.globalAlpha = Math.min(1, alpha);
  // สลับกลับด้านทุกแผ่นเพื่อให้รอยต่อเนียน
  for (let i = Math.floor(offset / bw); i * bw - offset < W; i++) {
    ctx.save(); ctx.translate(i * bw - offset, 0);
    if (i % 2) { ctx.translate(bw, 0); ctx.scale(-1, 1); }
    ctx.drawImage(image, 0, panel * half + 1, image.naturalWidth, half - 2, 0, by, bw + 1, bh);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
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
  const R = big ? 82 : kick ? 64 : 40, up = s.kind === 'uppercut';
  ctx.save(); ctx.translate(p.x + s.dir * (big ? 22 : 30), p.y - (up ? 72 : 48)); ctx.scale(s.dir, 1);
  ctx.rotate((up ? -1.3 : -0.5) + k * 0.9); ctx.globalAlpha = 1 - k * k;
  const g = ctx.createRadialGradient(0, 0, R * 0.45, 0, 0, R);
  g.addColorStop(0, '#fff0'); g.addColorStop(0.65, p.hero.color + 'aa'); g.addColorStop(0.9, '#fffffff0'); g.addColorStop(1, p.hero.color);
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
  if (open) { ctx.shadowColor = '#fff2a0'; ctx.shadowBlur = 30; }
  ctx.lineWidth = 15; ctx.strokeStyle = '#3b2040'; ctx.beginPath(); ctx.ellipse(0, 0, 42, 64, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0; ctx.lineWidth = 11; ctx.strokeStyle = open ? '#ffcf5a' : '#a79ab8'; ctx.stroke();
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

function heart(x, y, color, mp) {
  const s = 1 + Math.sin(clock * 5 + x) * 0.07;
  ctx.save(); ctx.translate(x, y + Math.sin(clock * 3 + x) * 3); ctx.scale(s * 1.4, s * 1.4); ctx.beginPath();
  if (mp) { ctx.moveTo(0, -17); ctx.bezierCurveTo(4, -8, 13, 0, 11, 7); ctx.bezierCurveTo(9, 17, -9, 17, -11, 7); ctx.bezierCurveTo(-13, 0, -4, -8, 0, -17); }
  else { ctx.moveTo(0, 13); ctx.bezierCurveTo(-26, -3, -14, -21, 0, -9); ctx.bezierCurveTo(14, -21, 26, -3, 0, 13); }
  ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#3b2040'; ctx.lineJoin = 'round'; ctx.stroke();
  blob(-5, -4, 3, 4, '#ffffffc0'); ctx.restore();
}

function drawWorld() {
  const p = player, id = STAGES[stage], x0 = Math.floor(cam / 480) * 480, lift = 1 - (camY - SKY) / (FLOOR + BOTTOM - VH - SKY);
  const seen = (x, r = 0) => x + r > cam - 40 && x - r < cam + VW + 40;
  background(id, cam * ZOOM * 0.3, 1, 1, lift);
  background(id, cam * ZOOM * 0.3, 0, (cam - (ARENA - VW)) / 500, lift); // ค่อย ๆ เปลี่ยนเป็นฉากเมืองใกล้บอส
  // หมอกจางแยกฉากหลังออกจากตัวละคร
  ctx.fillStyle = vgrad(0, H, '#ffffff22', stage === 4 ? '#9a7cff40' : '#fff4e070'); ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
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
  portal(LEVEL_W - 110, FLOOR, !bossAlive());
  for (let x = x0; x < cam + VW + 20; x += 480) if (ready(sceneImg('ground'))) ctx.drawImage(sceneImg('ground'), x, FLOOR - 17, 480.5, 240);

  for (const m of mobs) {
    if (!seen(m.x, 200)) continue;
    ctx.globalAlpha = Math.min(1, m.age * 2);
    const c = m.def.clips[m.clip], f = Math.floor(m.t * c.fps), loop = m.clip === 'idle' || m.clip === 'move';
    if (m.clip !== 'defeat') blob(m.x, m.y + 1, 38 * m.scale, 7 * m.scale, '#3b204044');
    if (m.flash > 0) ctx.filter = 'brightness(1.6)';
    sprite(mobImg(m.def, m.clip), loop ? f % c.n : Math.min(f, c.n - 1), m.x, m.y + 2, m.dir, m.scale);
    ctx.filter = 'none';
    if (m.clip !== 'defeat' && !m.boss && m.hp < m.max) bar(m.x - 42, m.y - 118, 84, m.hp, m.max, '#ff9aa4', '#ee4560', 10);
    ctx.globalAlpha = 1;
  }

  for (const d of dust) blob(d.x, d.y, d.r, d.r * 0.8, `rgba(255,250,240,${d.life * 1.6})`);
  // เงาฉายลงพื้นหรือชานที่อยู่ใต้เท้า
  let gy = FLOOR;
  for (const f of platforms) if (p.x > f.x - 10 && p.x < f.x + f.w + 10 && f.y >= p.y - 1) gy = Math.min(gy, f.y);
  const far = Math.max(0.45, 1 - (gy - p.y) / 260); if (!p.rope) blob(p.x, gy + 1, 30 * far, 6 * far, '#3b204055');
  if (p.action === 'A1') {
    const k = p.t * 1.7;
    for (const r of [1, 0.72]) {
      ctx.globalAlpha = Math.max(0, 1 - k) * r; ctx.strokeStyle = r === 1 ? p.hero.color : '#fff'; ctx.lineWidth = 16 * r * Math.max(0.1, 1 - k);
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 50, p.t * 440 * r, p.t * 210 * r, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const pc = p.hero.clips[p.clip];
  const fps = MOVES[p.clip]?.fps ?? (p.clip === 'hit' ? 16 : p.clip === 'fall' ? 10 : pc.fps);
  let frame = Math.floor(p.t * fps);
  frame = ['idle', 'run', 'climb'].includes(p.clip) ? frame % pc.n : Math.min(frame, pc.n - 1);
  // ยืดหดเล็กน้อยตามความเร็วแนวดิ่ง ให้ดูนุ่ม
  const st = p.ground || p.rope ? 0 : Math.max(-0.05, Math.min(0.06, -p.vy / 12000));
  ctx.globalAlpha = p.hp > 0 && p.inv > 0 && p.action !== 'A1' && Math.floor(clock * 14) % 2 ? 0.45 : 1;
  sprite(heroImg(p.hero, p.clip), frame, p.x, p.y + 2, p.dir, HERO_SCALE * (1 - st), HERO_SCALE * (1 + st));
  ctx.globalAlpha = 1;
  // ป้ายชื่อใต้เท้า
  ctx.font = '500 24px Mitr, sans-serif'; ctx.textAlign = 'center';
  const nw = ctx.measureText(p.hero.name).width + 24;
  round(p.x - nw / 2, p.y + 14, nw, 32, 16, '#3b2040b0'); ctx.fillStyle = '#fff'; ctx.fillText(p.hero.name, p.x, p.y + 38);
  for (const s of slashes) slash(s, p);
  for (const s of shots) {
    const g = ctx.createLinearGradient(s.x - s.dir * 60, 0, s.x, 0); g.addColorStop(0, s.color + '00'); g.addColorStop(1, s.color);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s.x - s.dir * 60, s.y); ctx.quadraticCurveTo(s.x, s.y - 14, s.x + s.dir * 6, s.y); ctx.quadraticCurveTo(s.x, s.y + 14, s.x - s.dir * 60, s.y); ctx.fill();
    blob(s.x, s.y, 11, 9, s.color); blob(s.x + s.dir * 2, s.y - 1, 6, 5, '#fff');
  }
  for (const s of sparks) spark(s);
  for (const d of drops) heart(d.x, d.y, d.mp ? '#55b8ff' : '#ff6b81', d.mp);
  for (const t of texts) { ctx.globalAlpha = Math.min(1, t.life * 3); text(t.msg, t.x, t.y, typeof t.msg === 'number' ? 46 : 34, t.color); }
  ctx.globalAlpha = 1;
  ctx.restore();
  petals();
  drawHud();
}

function drawHud() {
  const p = player, pill = 'rgba(255,250,240,.9)', dark = '#3b2040';
  ctx.save(); ctx.scale(0.8, 0.8);
  round(12, 12, 292, 84, 26, pill, dark);
  // รูปหน้าตัวละครในวงกลม
  ctx.save(); ctx.beginPath(); ctx.arc(54, 54, 33, 0, 7); ctx.fillStyle = p.hero.color; ctx.fill(); ctx.clip();
  sprite(heroImg(p.hero, 'idle'), 0, 50, 126, 1, 0.84); ctx.restore();
  ctx.beginPath(); ctx.arc(54, 54, 33, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = dark; ctx.stroke();
  round(28, 78, 52, 20, 10, '#ffcf5a', dark, 2.5); text('Lv.' + p.lv, 54, 93, 13, '#fff');
  ctx.font = '500 16px Mitr, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = dark; ctx.fillText(p.hero.name + ' · ' + p.hero.job, 98, 33);
  bar(100, 42, 188, p.hp, 100, '#ff9aa4', '#ee4560'); bar(100, 61, 188, p.mp, 100, '#9adcff', '#3f93ee'); bar(100, 80, 188, p.xp, needXp(), '#fff0a0', '#ffb52e', 6);
  ctx.restore();
  minimap(pill, dark);
  const boss = mobs.find(m => m.boss);
  if (boss && p.x > ARENA - 200) { text(boss.def.name, W / 2, 28, 17, '#ffe9a8'); bar(W / 2 - 180, 37, 360, boss.hp, boss.max, '#ff9aa4', '#d8324f', 12); }
  if (stage === 0 && p.x < 900) {
    text('←→ วิ่ง   Space กระโดด   ↑↓ ปีนเชือก   ↓+Space ลงจากชาน', W / 2, 100, 15);
    text('J หมัด   K เตะ   L อาวุธ   U สกิล   P พัก', W / 2, 122, 15);
  }
}

// แผนที่ย่อ: ชาน เชือก มอนสเตอร์ บอส ประตู และตัวผู้เล่น
function minimap(pill, dark) {
  const w = 216, x = W - w - 10, y = 30, h = 54, sx = (w - 16) / LEVEL_W, sy = (h - 10) / (FLOOR - SKY + 40);
  const X = v => x + 8 + v * sx, Y = v => y + h - 6 - (FLOOR - v) * sy;
  round(x, 8, w, h + 28, 14, pill, dark, 2.5);
  ctx.font = '500 11.5px Mitr, sans-serif'; ctx.fillStyle = dark; ctx.textAlign = 'left'; ctx.fillText(`${stage + 1}/6 ${STAGE_NAMES[stage]}`, x + 10, 24);
  ctx.textAlign = 'right'; ctx.fillText(`${score}`, x + w - 10, 24);
  round(x + 5, y, w - 10, h, 9, '#4a3a68');
  ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 1; ctx.strokeRect(X(cam), Y(camY), VW * sx, Math.min(VH * sy, y + h - Y(camY)));
  ctx.fillStyle = '#ffd98a'; for (const r of ropes) ctx.fillRect(X(r.x) - 0.4, Y(r.top), 0.9, (r.base - r.top) * sy);
  ctx.fillStyle = '#9fe08a'; ctx.fillRect(X(0), Y(FLOOR), LEVEL_W * sx, 2); for (const f of platforms) ctx.fillRect(X(f.x), Y(f.y), f.w * sx, 1.6);
  for (const m of mobs) if (m.clip !== 'defeat') blob(X(m.x), Y(m.y) - 2, m.boss ? 3.6 : 1.5, m.boss ? 3.6 : 1.5, m.boss ? '#ff5470' : '#ffa08a');
  blob(X(LEVEL_W - 110), Y(FLOOR) - 3, 2.4, 3.4, bossAlive() ? '#a79ab8' : '#8fe8ff');
  blob(X(player.x), Y(player.y) - 2.5, 3.4, 3.4, '#fff'); blob(X(player.x), Y(player.y) - 2.5, 2.3, 2.3, '#ffc928');
}

function drawSelect() {
  background('jian', 0, 0, 1, 0.5);
  ctx.fillStyle = vgrad(0, H, '#fff6e055', '#6a4bc0aa'); ctx.fillRect(0, 0, W, H);
  text('หกวิถีผนึกฟ้า', W / 2, 76, 54, '#ffdf7a');
  text('เลือกตัวละคร (←→ แล้วกด Enter หรือแตะ 2 ครั้ง)', W / 2, 114, 18);
  DATA.heroes.forEach((h, i) => {
    const x = 105 + i * 150, on = i === sel, clip = on ? 'run' : 'idle', y = on ? 134 : 142;
    round(x - 68, y, 136, 252, 24, on ? vgrad(y, y + 252, '#fffdf4', h.color) : '#fffaf0b8', on ? '#3b2040' : '#3b204088', on ? 4 : 3);
    blob(x, 312, 38, 8, '#3b204033');
    sprite(heroImg(h, clip), Math.floor(clock * h.clips[clip].fps) % 8, x + 3, 312, 1, on ? 1.04 : 0.9);
    text(h.name, x, 349, 19, on ? '#fff' : h.color); text(h.job, x, 374, 14);
  });
  const b = 1 + Math.sin(clock * 4) * 0.03;
  ctx.save(); ctx.translate(W / 2, 443); ctx.scale(b, b); round(-110, -30, 220, 56, 28, vgrad(-30, 26, '#ffe38a', '#ff9f43'), '#3b2040', 4); text('เริ่มเกม', 0, 8, 28); ctx.restore();
  text('J หมัด • K เตะ • L อาวุธ • U สกิล • Space กระโดด • ↑↓ ปีนเชือก • ↑ เข้าประตู', W / 2, 508, 15);
}

function overlay(title, sub) {
  ctx.fillStyle = '#3b204088'; ctx.fillRect(0, 0, W, H);
  round(W / 2 - 270, H / 2 - 90, 540, 160, 36, '#fffaf0f2', '#3b2040', 4);
  text(title, W / 2, H / 2, 50, '#ffcf5a');
  ctx.font = '500 19px Mitr, sans-serif'; ctx.fillStyle = '#3b2040'; ctx.fillText(sub, W / 2, H / 2 + 42);
}

function draw() {
  fit();
  if (state === 'select') return drawSelect();
  drawWorld();
  if (state === 'pause') overlay('พักเกม', 'กด P หรือแตะจอเพื่อเล่นต่อ');
  if (state === 'over') overlay('พ่ายแพ้', `คะแนน ${score} • กด Enter เพื่อเริ่มใหม่`);
  if (state === 'win') overlay('ผนึกฟ้าสำเร็จ!', `คะแนน ${score} • กด Enter เพื่อเล่นอีกครั้ง`);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  update(dt); draw();
  for (const k in pressed) delete pressed[k];
  click = null;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
