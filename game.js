'use strict';
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const W = 960, H = 540, FLOOR = 470, CELL = 192, PX = 96, PY = 166, LEVEL_W = 5200, GRAVITY = 2000;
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
const heroImg = (h, k) => img(`assets/heroes/${h.id}/${k}.png`);
const mobImg = (m, k) => img(`assets/monsters/${m.code}/${k}.png`);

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
let state = 'select', sel = 0, stage = 0, score = 0, cam = 0, shake = 0, clock = 0;
let player, mobs, platforms, shots, texts, drops;

function newPlayer(hero) {
  return { hero, x: 120, y: FLOOR, vx: 0, vy: 0, dir: 1, hp: 100, mp: 50, lv: 1, xp: 0, ground: true,
           clip: 'idle', t: 0, action: null, hitDone: new Set(), combo: 0, comboT: 0, inv: 0, drop: 0 };
}

function newMob(def, x, boss) {
  const hp = boss ? 240 + stage * 60 : 30 + stage * 10;
  return { def, x, y: FLOOR, dir: -1, home: x, boss, hp, max: hp, scale: boss ? 1.6 : 0.85,
           clip: 'idle', t: Math.random(), cool: 1, struck: false, kb: 0 };
}

function loadStage() {
  const defs = DATA.monsters.filter(m => m.region === STAGES[stage]);
  const wild = defs.filter(m => !m.boss), boss = defs.find(m => m.boss);
  mobs = [];
  wild.forEach((def, i) => { for (let j = 0; j < 2; j++) mobs.push(newMob(def, 600 + i * 300 + j * 1800, false)); });
  mobs.push(newMob(boss, LEVEL_W - 350, true));
  platforms = [];
  for (let x = 420, i = 0; x < LEVEL_W - 900; x += 430, i++) platforms.push({ x, y: FLOOR - (i % 3 === 1 ? 145 : 100), w: 210 });
  shots = []; texts = []; drops = []; cam = 0;
  Object.assign(player, { x: 120, y: FLOOR, vx: 0, vy: 0, action: null, ground: true, inv: 1 });
  player.hp = Math.min(100, player.hp + 40);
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
  p.action = name; p.clip = name; p.t = 0; p.hitDone = new Set(); p.fired = false;
  beep(mv.cost ? 700 : 320, mv.cost ? 0.3 : 0.07, 'sawtooth');
}

function damageMob(m, dmg, dir) {
  if (m.clip === 'defeat') return;
  dmg = Math.round(dmg * (1 + (player.lv - 1) * 0.12));
  m.hp -= dmg; m.kb = dir * (m.boss ? 60 : 220); shake = 0.1;
  say(m.x, m.y - 110 * m.scale, dmg, '#ffe066');
  beep(180, 0.1);
  if (m.hp <= 0) {
    m.clip = 'defeat'; m.t = 0;
    score += m.boss ? 1000 : 100;
    player.xp += m.boss ? 100 : 20;
    if (player.xp >= 100) {
      player.xp -= 100; player.lv++; player.hp = 100; player.mp = 100;
      say(player.x, player.y - 150, 'เลเวลอัป!', '#7f7'); beep(900, 0.4, 'triangle');
    }
    if (Math.random() < 0.35) drops.push({ x: m.x, y: m.y - 30, mp: Math.random() < 0.4 });
  } else if (!m.boss || m.clip !== 'attack') { m.clip = 'hit'; m.t = 0; }
}

function hurt(dmg, fromX) {
  const p = player;
  if (p.inv > 0) return;
  p.hp -= dmg; p.inv = 1; p.action = 'hit'; p.clip = 'hit'; p.t = 0;
  p.vx = p.x < fromX ? -260 : 260; p.vy = -250; p.ground = false; shake = 0.2;
  say(p.x, p.y - 130, '-' + dmg, '#f66'); beep(90, 0.25, 'sawtooth', 0.08);
  if (p.hp <= 0) { p.hp = 0; p.action = 'fall'; p.clip = 'fall'; p.t = 0; p.inv = 99; }
}

// ---------- อัปเดต ----------
function updatePlayer(dt) {
  const p = player, c = p.hero.clips;
  p.t += dt; p.inv -= dt; p.comboT -= dt; p.drop -= dt;
  p.mp = Math.min(100, p.mp + 5 * dt);
  const dead = p.hp <= 0, busy = dead || p.action === 'hit';
  const move = busy ? 0 : (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);

  if (!busy && !p.action) {
    if (pressed.KeyJ) {
      p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0; p.comboT = 0.7;
      act(['jab', 'cross', 'uppercut'][p.combo]);
    } else if (pressed.KeyK) act(p.ground ? 'kick' : 'airKick');
    else if (pressed.KeyL) act('attack');
    else if (pressed.KeyU) act('A1');
  }
  const jump = pressed.Space || pressed.ArrowUp || pressed.KeyW;
  if (!busy && jump && p.ground) {
    if ((keys.ArrowDown || keys.KeyS) && p.y < FLOOR) { p.drop = 0.25; p.y += 2; }
    else { p.vy = -780; beep(420, 0.1, 'triangle'); }
    p.ground = false;
  }

  if (move && !p.action) p.dir = move;
  if (p.action !== 'hit') p.vx = move * (p.action && p.ground ? 60 : 290);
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
    if (next !== p.clip) { p.clip = next; p.t = 0; }
  }
}

function updateMob(m, dt) {
  const p = player, clip = m.def.clips[m.clip];
  m.t += dt; m.cool -= dt;
  m.x += m.kb * dt; m.kb *= Math.pow(0.002, dt);
  const done = m.t * clip.fps >= clip.n;
  if (m.clip === 'defeat') { if (done) m.gone = true; return; }
  if (m.clip === 'hit') { if (done) { m.clip = 'idle'; m.t = 0; } return; }

  const dx = p.x - m.x, reach = 65 * m.scale + 20, sameLevel = Math.abs(p.y - m.y) < 70 * m.scale;
  if (m.clip === 'attack') {
    if (!m.struck && m.t * clip.fps >= 4) {
      m.struck = true;
      if (dx * m.dir > -20 && Math.abs(dx) < reach + 25 && sameLevel) hurt((m.boss ? 18 : 8) + stage * 2, m.x);
    }
    if (done) { m.clip = 'idle'; m.t = 0; m.cool = m.boss ? 0.9 : 1.4; }
    return;
  }
  let next = 'idle';
  if (p.hp > 0 && Math.abs(dx) < (m.boss ? 500 : 320)) {
    m.dir = Math.sign(dx) || 1;
    if (Math.abs(dx) < reach) {
      if (m.cool <= 0 && sameLevel) { m.clip = 'attack'; m.t = 0; m.struck = false; return; }
    } else { next = 'move'; m.x += m.dir * (m.boss ? 100 : 75 + stage * 8) * dt; }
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
    s.x += s.dir * 650 * dt; s.life -= dt;
    const m = mobs.find(m => m.clip !== 'defeat' && Math.abs(m.x - s.x) < 45 * m.scale && Math.abs(m.y - 50 * m.scale - s.y) < 60 * m.scale);
    if (m) { damageMob(m, 14, s.dir); s.life = 0; }
  }
  for (const d of drops) {
    d.y = Math.min(FLOOR - 16, d.y + 150 * dt);
    if (Math.abs(d.x - player.x) < 40 && Math.abs(d.y - (player.y - 40)) < 60) {
      d.got = true;
      if (d.mp) player.mp = Math.min(100, player.mp + 40); else player.hp = Math.min(100, player.hp + 25);
      say(d.x, d.y - 40, d.mp ? '+MP' : '+HP', d.mp ? '#8cf' : '#7f7'); beep(760, 0.15, 'triangle');
    }
  }
  for (const t of texts) { t.y -= 45 * dt; t.life -= dt; }
  const boss = mobs.some(m => m.boss);
  mobs = mobs.filter(m => !m.gone); shots = shots.filter(s => s.life > 0);
  drops = drops.filter(d => !d.got); texts = texts.filter(t => t.life > 0);
  if (boss && !mobs.some(m => m.boss)) { say(player.x, player.y - 170, 'ประตูเปิดแล้ว! ไปทางขวาสุด', '#ffe066'); beep(600, 0.6, 'triangle'); }
  if (!mobs.some(m => m.boss) && player.x > LEVEL_W - 90 && player.y === FLOOR) {
    score += 500;
    if (++stage >= STAGES.length) { stage = STAGES.length - 1; state = 'win'; }
    else loadStage();
  }
  cam = Math.max(0, Math.min(LEVEL_W - W, player.x - W * 0.42));
}

// ---------- วาดภาพ ----------
function sprite(image, frame, x, y, dir, scale = 1) {
  if (!image.complete || !image.naturalWidth) return;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(dir * scale, scale);
  ctx.drawImage(image, frame * CELL, 0, CELL, CELL, -PX, -PY, CELL, CELL);
  ctx.restore();
}

function text(msg, x, y, size = 18, color = '#fff', align = 'center') {
  ctx.font = `bold ${size}px system-ui, "Noto Sans Thai", sans-serif`;
  ctx.textAlign = align; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#101425';
  ctx.strokeText(msg, x, y); ctx.fillStyle = color; ctx.fillText(msg, x, y);
}

// ภาพฉากแต่ละไฟล์มี 2 ช่อง: บน = เมือง, ล่าง = ทุ่ง
function background(id, offset, panel) {
  const image = img(`assets/bg/${id}.jpg`);
  ctx.fillStyle = '#27345c'; ctx.fillRect(0, 0, W, H);
  if (!image.complete || !image.naturalWidth) return;
  const half = image.naturalHeight / 2, bw = image.naturalWidth * H / half;
  // สลับกลับด้านทุกแผ่นเพื่อให้รอยต่อเนียน
  for (let i = Math.floor(offset / bw); i * bw - offset < W; i++) {
    ctx.save(); ctx.translate(i * bw - offset, 0);
    if (i % 2) { ctx.translate(bw, 0); ctx.scale(-1, 1); }
    ctx.drawImage(image, 0, panel * half, image.naturalWidth, half, 0, 0, bw + 1, H);
    ctx.restore();
  }
}

function ledge(x, y, w, h, color) {
  ctx.fillStyle = '#4a4258'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x - 4, y - 4, w + 8, 14);
  ctx.fillStyle = '#0003';
  for (let i = 12; i < w - 20; i += 46) ctx.fillRect(x + i, y + 22, 26, 6);
}

function bar(x, y, w, v, max, color) {
  ctx.fillStyle = '#101425'; ctx.fillRect(x - 2, y - 2, w + 4, 14);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, v) / max, 10);
}

function drawWorld() {
  const p = player, color = DATA.heroes.find(h => h.id === STAGES[stage]).color;
  background(STAGES[stage], cam * 0.35, cam > LEVEL_W - W * 2 ? 0 : 1);
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
  ctx.translate(-Math.round(cam), 0);
  ledge(cam - 10, FLOOR, W + 20, H - FLOOR, color);
  for (const f of platforms) ledge(f.x, f.y, f.w, 26, color);
  const cleared = !mobs.some(m => m.boss);
  ctx.fillStyle = cleared ? `rgba(255,230,110,${0.6 + Math.sin(clock * 6) * 0.25})` : '#0007';
  ctx.beginPath(); ctx.ellipse(LEVEL_W - 60, FLOOR - 65, 38, 65, 0, 0, Math.PI * 2); ctx.fill();
  for (const m of mobs) {
    if (Math.abs(m.x - cam - W / 2) > W) continue;
    const c = m.def.clips[m.clip], f = Math.floor(m.t * c.fps);
    sprite(mobImg(m.def, m.clip), m.clip === 'idle' || m.clip === 'move' ? f % c.n : Math.min(f, c.n - 1), m.x, m.y, m.dir, m.scale);
    if (m.clip !== 'defeat' && !m.boss && m.hp < m.max) bar(m.x - 25, m.y - 105, 50, m.hp, m.max, '#f55');
  }
  const pc = p.hero.clips[p.clip];
  const fps = MOVES[p.clip]?.fps ?? (p.clip === 'hit' ? 16 : p.clip === 'fall' ? 10 : pc.fps);
  let frame = Math.floor(p.t * fps);
  frame = p.clip === 'idle' || p.clip === 'run' ? frame % pc.n : Math.min(frame, pc.n - 1);
  if (p.hp <= 0 || p.inv <= 0 || p.action || Math.floor(clock * 14) % 2) sprite(heroImg(p.hero, p.clip), frame, p.x, p.y, p.dir);
  for (const s of shots) {
    ctx.fillStyle = s.color; ctx.shadowColor = s.color; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 16, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }
  if (p.action === 'A1') {
    ctx.strokeStyle = p.hero.color; ctx.lineWidth = 6; ctx.globalAlpha = Math.max(0, 1 - p.t * 1.7);
    ctx.beginPath(); ctx.ellipse(p.x, p.y - 55, p.t * 450, p.t * 220, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  }
  for (const d of drops) text(d.mp ? '◆' : '♥', d.x, d.y, 30, d.mp ? '#6cf' : '#f66');
  for (const t of texts) text(t.msg, t.x, t.y, 20, t.color);
  ctx.restore();

  bar(20, 20, 220, p.hp, 100, '#f45b69'); bar(20, 40, 220, p.mp, 100, '#4aa8ff'); bar(20, 60, 220, p.xp, 100, '#ffd25a');
  text(`${p.hero.name}  Lv.${p.lv}`, 20, 95, 16, p.hero.color, 'left');
  text(`ด่าน ${stage + 1}/6  ${STAGE_NAMES[stage]}`, W / 2, 30);
  text(`คะแนน ${score}`, W - 20, 30, 18, '#fff', 'right');
  const boss = mobs.find(m => m.boss);
  if (boss && Math.abs(boss.x - p.x) < 600) { text(boss.def.name, W / 2, 62, 16, '#ffb'); bar(W / 2 - 200, 72, 400, boss.hp, boss.max, '#e0475b'); }
  if (stage === 0 && p.x < 700) text('←→ วิ่ง   Space กระโดด   J หมัด   K เตะ   L อาวุธ   U สกิล   P พัก', W / 2, 130, 16);
}

function drawSelect() {
  background('jian', 0, 0);
  ctx.fillStyle = '#0a0e2099'; ctx.fillRect(0, 0, W, H);
  text('หกวิถีผนึกฟ้า', W / 2, 75, 46, '#ffe8ab');
  text('เลือกตัวละคร (←→ แล้วกด Enter หรือแตะ 2 ครั้ง)', W / 2, 112, 18);
  DATA.heroes.forEach((h, i) => {
    const x = 105 + i * 150, on = i === sel, clip = on ? 'run' : 'idle';
    ctx.fillStyle = on ? h.color + '55' : '#0006'; ctx.fillRect(x - 70, 140, 140, 250);
    if (on) { ctx.strokeStyle = h.color; ctx.lineWidth = 4; ctx.strokeRect(x - 70, 140, 140, 250); }
    sprite(heroImg(h, clip), Math.floor(clock * h.clips[clip].fps) % 8, x, 310, 1, on ? 1.15 : 1);
    text(h.name, x, 345, 17, h.color); text(h.job, x, 372, 15);
  });
  text('▶ เริ่มเกม', W / 2, 455, 30, '#ffe066');
  text('J หมัดคอมโบ • K เตะ • L อาวุธ • U สกิล (ใช้ MP) • ↓+Space ลงจากชาน', W / 2, 505, 15);
}

function overlay(title, sub) {
  ctx.fillStyle = '#0a0e20bb'; ctx.fillRect(0, 0, W, H);
  text(title, W / 2, H / 2 - 10, 48, '#ffe8ab'); text(sub, W / 2, H / 2 + 35, 20);
}

function draw() {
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
