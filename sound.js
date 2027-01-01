'use strict';
// เสียงทั้งหมดสังเคราะห์ในเครื่องตอนเปิดเกม ไม่มีไฟล์เสียง ทำนองแต่งใหม่สำหรับเกมนี้
// เรนเดอร์ล่วงหน้าเป็น AudioBuffer นอกเธรดหลัก ตอนเล่นจึงไม่กินแรงเครื่อง
const RATE = 44100;
const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
const snd = { ctx: null, buf: {}, song: {}, at: {}, now: null, want: null, set: { mus: 0.6, sfx: 0.8, mute: false } };
try { Object.assign(snd.set, JSON.parse(localStorage.getItem('hokwithi.sound')) || {}); } catch { /* ใช้ค่าตั้งต้น */ }

// ---------- ชิ้นส่วนเสียง ----------
let hiss = null;
function noiseBuf(c) {
  if (!hiss) { hiss = new Float32Array(RATE * 2); for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1; }
  const b = c.createBuffer(1, hiss.length, RATE); b.getChannelData(0).set(hiss); return b;
}
// t เริ่ม, d ยาว, a ช่วงขึ้น, v ความดัง, f ไป f2 คือกวาดความถี่
function env(c, out, t, d, a, v) {
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  g.connect(out); return g;
}
function tone(c, out, f, d, { f2 = f, t = 0, a = 0.004, v = 0.3, type = 'sine', vib = 0 } = {}) {
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib * f, t + 0.3); l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d); }
  o.connect(env(c, out, t, d, a, v)); o.start(t); o.stop(t + d + 0.01);
}
function air(c, out, f, d, { f2 = f, t = 0, a = 0.005, v = 0.3, q = 1, type = 'bandpass' } = {}) {
  const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = noiseBuf(c); s.loop = true; b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(b).connect(env(c, out, t, d, a, v)); s.start(t, t * 0.7 % 1); s.stop(t + d + 0.01);
}
const bell = (c, o, f, d, v, t = 0) => { tone(c, o, f, d, { t, v }); tone(c, o, f * 2.76, d * 0.5, { t, v: v * 0.35 }); tone(c, o, f * 5.4, d * 0.2, { t, v: v * 0.15 }); };
const run = (c, o, list, gap, d, v, t = 0) => list.forEach((f, i) => bell(c, o, f, d, v, t + i * gap));
const thud = (c, o, v = 0.5, f = 150, t = 0) => tone(c, o, f, 0.16, { f2: 45, v, t });

// ---------- เสียงเอฟเฟกต์ [ความยาว, วิธีสร้าง] ----------
const SFX = {
  ui: [0.09, (c, o) => tone(c, o, 900, 0.07, { f2: 1200, v: 0.18 })],
  open: [0.22, (c, o) => { tone(c, o, 520, 0.1, { v: 0.16 }); tone(c, o, 780, 0.14, { v: 0.16, t: 0.06 }); }],
  start: [0.9, (c, o) => run(c, o, [523, 659, 784, 1047], 0.08, 0.5, 0.2)],
  no: [0.2, (c, o) => { tone(c, o, 220, 0.08, { type: 'triangle', v: 0.25 }); tone(c, o, 185, 0.11, { type: 'triangle', v: 0.25, t: 0.08 }); }],
  step: [0.07, (c, o) => air(c, o, 420, 0.05, { f2: 180, v: 0.22 })],
  jump: [0.2, (c, o) => { tone(c, o, 300, 0.16, { f2: 620, v: 0.2, type: 'triangle' }); air(c, o, 900, 0.12, { f2: 1800, v: 0.07 }); }],
  land: [0.13, (c, o) => { thud(c, o, 0.3, 120); air(c, o, 500, 0.08, { f2: 150, v: 0.2 }); }],
  punch: [0.13, (c, o) => air(c, o, 700, 0.11, { f2: 1900, a: 0.03, v: 0.35, q: 1.5 })],
  kick: [0.18, (c, o) => air(c, o, 420, 0.16, { f2: 1300, a: 0.05, v: 0.42, q: 1.4 })],
  // อาวุธแต่ละอาชีพ
  w_jian: [0.3, (c, o) => { air(c, o, 1400, 0.18, { f2: 5200, a: 0.05, v: 0.34, q: 2 }); tone(c, o, 2600, 0.24, { f2: 2300, v: 0.05, t: 0.04 }); }],
  w_fan: [0.34, (c, o) => { air(c, o, 600, 0.3, { f2: 2600, a: 0.1, v: 0.35, q: 1 }); bell(c, o, 1568, 0.25, 0.06, 0.05); }],
  w_lotus: [0.6, (c, o) => { air(c, o, 400, 0.16, { f2: 1000, a: 0.05, v: 0.25 }); bell(c, o, 880, 0.5, 0.14, 0.04); }],
  w_rifle: [0.34, (c, o) => { air(c, o, 2600, 0.24, { f2: 260, a: 0.001, v: 0.6, q: 0.5 }); thud(c, o, 0.5, 190); }],
  w_shade: [0.24, (c, o) => { air(c, o, 2200, 0.09, { f2: 5200, a: 0.02, v: 0.3, q: 2 }); air(c, o, 2600, 0.1, { f2: 6000, a: 0.02, v: 0.3, q: 2, t: 0.09 }); }],
  w_tiger: [0.42, (c, o) => { tone(c, o, 165, 0.36, { f2: 250, a: 0.05, v: 0.16, type: 'sawtooth' }); tone(c, o, 247, 0.34, { f2: 370, a: 0.06, v: 0.08, type: 'sawtooth' }); }],
  hit: [0.17, (c, o) => { thud(c, o, 0.5, 210); air(c, o, 1700, 0.07, { f2: 500, a: 0.001, v: 0.35, q: 0.7 }); }],
  crit: [0.32, (c, o) => { thud(c, o, 0.6, 260); air(c, o, 3200, 0.12, { f2: 600, a: 0.001, v: 0.45, q: 0.6 }); bell(c, o, 1400, 0.26, 0.13, 0.01); }],
  finish: [0.3, (c, o) => { air(c, o, 500, 0.26, { f2: 3600, a: 0.08, v: 0.4, q: 1.2 }); tone(c, o, 180, 0.2, { f2: 420, v: 0.1, type: 'triangle' }); }],
  launch: [0.36, (c, o) => { air(c, o, 350, 0.32, { f2: 3200, a: 0.1, v: 0.4, q: 1.2 }); tone(c, o, 220, 0.3, { f2: 880, v: 0.14, type: 'triangle' }); }],
  combo: [0.7, (c, o) => run(c, o, [880, 1109, 1319, 1760], 0.05, 0.45, 0.14)],
  hurt: [0.3, (c, o) => { tone(c, o, 330, 0.24, { f2: 120, v: 0.3, type: 'triangle' }); thud(c, o, 0.4, 140); }],
  pop: [0.26, (c, o) => { tone(c, o, 480, 0.1, { f2: 980, v: 0.24 }); air(c, o, 900, 0.2, { f2: 3000, v: 0.14, t: 0.05 }); }],
  roar: [0.62, (c, o) => { tone(c, o, 95, 0.55, { f2: 58, a: 0.07, v: 0.3, type: 'sawtooth' }); air(c, o, 300, 0.5, { f2: 130, a: 0.06, v: 0.5, q: 0.8 }); }],
  bossdie: [1.6, (c, o) => { thud(c, o, 0.7, 180); thud(c, o, 0.6, 140, 0.25); air(c, o, 900, 1.3, { f2: 80, v: 0.4, q: 0.6 }); run(c, o, [392, 523, 659, 784], 0.11, 0.7, 0.16, 0.45); }],
  drop: [0.2, (c, o) => tone(c, o, 700, 0.16, { f2: 1300, v: 0.1 })],
  pick: [0.24, (c, o) => { bell(c, o, 1047, 0.12, 0.15); bell(c, o, 1568, 0.17, 0.15, 0.06); }],
  rare: [0.8, (c, o) => run(c, o, [784, 988, 1175, 1568], 0.07, 0.5, 0.14)],
  drink: [0.42, (c, o) => { for (let i = 0; i < 3; i++) tone(c, o, 300 + i * 70, 0.09, { f2: 560 + i * 90, v: 0.24, t: i * 0.09 }); bell(c, o, 1319, 0.16, 0.08, 0.25); }],
  equip: [0.34, (c, o) => { air(c, o, 3000, 0.06, { v: 0.25, a: 0.001, q: 2 }); bell(c, o, 740, 0.28, 0.16, 0.05); }],
  learn: [0.7, (c, o) => run(c, o, [659, 880, 1319], 0.07, 0.45, 0.15)],
  levelup: [1.7, (c, o) => { run(c, o, [523, 659, 784, 1047, 1319], 0.09, 0.9, 0.18); for (const f of [523, 659, 784]) tone(c, o, f, 1.1, { a: 0.1, v: 0.07, type: 'triangle', t: 0.45 }); }],
  gate: [1.3, (c, o) => { run(c, o, [440, 587, 880], 0.14, 0.9, 0.15); air(c, o, 300, 1, { f2: 2400, a: 0.4, v: 0.1 }); }],
  warp: [0.9, (c, o) => { tone(c, o, 220, 0.8, { f2: 1320, a: 0.1, v: 0.18 }); air(c, o, 400, 0.8, { f2: 5000, a: 0.3, v: 0.2 }); }],
  over: [1.7, (c, o) => [392, 349, 311, 262].forEach((f, i) => tone(c, o, f, i === 3 ? 0.9 : 0.35, { t: i * 0.24, v: 0.25, type: 'triangle', a: 0.02 }))],
  win: [2.4, (c, o) => { run(c, o, [523, 523, 659, 784, 1047], 0.15, 0.8, 0.18); for (const f of [523, 659, 784, 1047]) tone(c, o, f, 1.5, { a: 0.1, v: 0.08, type: 'triangle', t: 0.75 }); }],
  // สกิลตามชนิด
  s_slash: [0.5, (c, o) => { for (let i = 0; i < 3; i++) air(c, o, 1100 + i * 300, 0.15, { f2: 5400, a: 0.04, v: 0.3, q: 1.8, t: i * 0.07 }); tone(c, o, 880, 0.4, { f2: 1760, v: 0.07 }); }],
  s_nova: [0.8, (c, o) => { thud(c, o, 0.6, 170); air(c, o, 300, 0.6, { f2: 2400, a: 0.06, v: 0.3, q: 0.7 }); bell(c, o, 587, 0.7, 0.15, 0.03); }],
  s_rain: [0.9, (c, o) => { for (let i = 0; i < 6; i++) { tone(c, o, 1900 - i * 130, 0.22, { f2: 500, v: 0.08, t: i * 0.09 }); air(c, o, 2400, 0.1, { f2: 500, v: 0.16, t: 0.12 + i * 0.09 }); } }],
  s_bolt: [0.5, (c, o) => { tone(c, o, 1300, 0.3, { f2: 260, v: 0.15, type: 'sawtooth' }); air(c, o, 3200, 0.36, { f2: 500, a: 0.002, v: 0.3, q: 0.8 }); thud(c, o, 0.35, 180); }],
  s_dash: [0.42, (c, o) => air(c, o, 500, 0.38, { f2: 4200, a: 0.09, v: 0.5, q: 1 })],
  s_buff: [1, (c, o) => { run(c, o, [440, 554, 659, 880], 0.06, 0.7, 0.12); tone(c, o, 220, 0.8, { f2: 440, a: 0.2, v: 0.12, type: 'triangle' }); }],
  s_heal: [1.1, (c, o) => run(c, o, [659, 784, 988, 1319, 1568], 0.08, 0.7, 0.11)],
};

// ---------- เพลง ----------
// ตัวเลข = ลำดับโน้ตในบันไดเสียง (5 ขึ้นไปคือช่วงเสียงถัดไป), - ลากเสียง, . เงียบ; ช่องละครึ่งจังหวะ 8 ช่องต่อห้อง
// เล่นเป็น A A B A, bass คือโน้ตฐานของแต่ละห้อง (หน่วยครึ่งเสียงจาก root)
const PENTA = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10], NIGHT = [0, 2, 3, 7, 8], DUNE = [0, 1, 4, 7, 8];
const SONGS = {
  title: { bpm: 84, root: 60, scale: PENTA, lead: 'flute', drum: 0, A: '4---3-2-|5---4---|2-3-4-3-|2---....', B: '5-6-7---|6-5-4---|3-4-5-3-|2---0---', bass: [0, 5, 9, 7, 5, 7, 9, 7] },
  jian: { bpm: 108, root: 62, scale: PENTA, lead: 'flute', drum: 1, A: '2-4-5-4-|3-2-0---|2-3-4-6-|5---4-3-', B: '7---6-5-|4-5-6---|5-4-3-2-|3-4-2---', bass: [0, 9, 5, 7, 5, 9, 2, 7] },
  fan: { bpm: 92, root: 65, scale: PENTA, lead: 'bell', drum: 1, A: '4-.5.7-.|6-.4.5--|2-.4.5-.|3-.2.0--', B: '7-9-8-7-|5-7-6---|4-6-5-4-|3-2-4---', bass: [0, 9, 5, 7, 9, 5, 2, 7] },
  rifle: { bpm: 122, root: 57, scale: PENTA, lead: 'pluck', drum: 2, A: '0.2.4.5.|4-2-4---|3.4.5.3.|2-0-2---', B: '5.5.7.5.|4-5-6---|5.4.3.2.|3-2-0---', bass: [0, 0, 5, 7, 9, 5, 2, 7] },
  tiger: { bpm: 104, root: 62, scale: DUNE, lead: 'pluck', drum: 3, A: '0-1-2-1-|3---2-1-|0-1-2-3-|2-1-0---', B: '5---4-3-|4-3-2---|3-2-1-2-|1---0---', bass: [0, 0, 8, 1, 0, 8, 1, 0] },
  shade: { bpm: 88, root: 57, scale: NIGHT, lead: 'bell', drum: 1, A: '4-..3-..|2---1-0-|2-..4-..|3------.', B: '7---6-5-|6-..4---|5-4-3-2-|1---0---', bass: [0, 8, 3, 7, 8, 5, 3, 7] },
  lotus: { bpm: 96, root: 60, scale: PENTA, lead: 'flute', drum: 1, A: '2---3-4-|5-4-3---|4---5-7-|6-5-4---', B: '8---7-5-|7-6-4---|5-4-2-3-|4-3-2---', bass: [9, 5, 0, 7, 9, 5, 2, 7] },
  boss: { bpm: 138, root: 57, scale: MINOR, lead: 'brass', drum: 4, A: '0-0-3-2-|4---3-2-|0-0-3-4-|5-4-3---', B: '7---5-4-|5---4-3-|4-3-2-3-|2-1-0---', bass: [0, 0, 8, 10, 3, 8, 5, 7] },
};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const INST = {
  flute: (c, o, f, t, d) => { tone(c, o, f, d * 1.15, { t, a: 0.05, v: 0.17, vib: 0.006 }); tone(c, o, f * 2, d, { t, a: 0.06, v: 0.035 }); air(c, o, f * 2, d * 0.5, { t, a: 0.03, v: 0.025, q: 3 }); },
  bell: (c, o, f, t, d) => bell(c, o, f, Math.max(0.9, d * 1.6), 0.15, t),
  pluck: (c, o, f, t, d) => { tone(c, o, f, 0.55, { t, v: 0.2, type: 'triangle' }); tone(c, o, f * 2, 0.25, { t, v: 0.07 }); tone(c, o, f * 3, 0.1, { t, v: 0.05 }); },
  brass: (c, o, f, t, d) => { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1700; l.connect(o); tone(c, l, f, d * 1.05, { t, a: 0.025, v: 0.1, type: 'sawtooth' }); tone(c, l, f * 1.006, d * 1.05, { t, a: 0.025, v: 0.08, type: 'sawtooth' }); tone(c, o, f / 2, d, { t, a: 0.02, v: 0.09, type: 'triangle' }); },
};
// จังหวะ 8 ช่อง: k กลองใหญ่, t กลองกลาง, h เครื่องเคาะเบา
const DRUMS = ['........', 'k..hk.h.', 'k.hkk.ht', 'k.tkh.tt', 'khkhkhtt'];
function drum(c, o, x, t) {
  if (x === 'k') tone(c, o, 130, 0.22, { f2: 42, t, v: 0.3 });
  if (x === 't') tone(c, o, 230, 0.16, { f2: 130, t, v: 0.16 });
  if (x === 'h') air(c, o, 6500, 0.05, { t, v: 0.06, a: 0.001, type: 'highpass' });
}

async function renderSong(id) {
  const s = SONGS[id], step = 30 / s.bpm, form = [s.A, s.A, s.B, s.A].map(x => x.split('|')), len = 16 * 8 * step, tail = 2.5;
  const c = new Offline(2, Math.ceil((len + tail) * RATE), RATE), dry = c.createGain(), wet = c.createGain(), rev = c.createConvolver();
  const ir = c.createBuffer(2, RATE * 1.8, RATE);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  rev.buffer = ir; wet.gain.value = 0.3; dry.connect(c.destination); wet.connect(rev).connect(c.destination);
  const bus = (pan, send) => { const g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = pan; g.connect(p); p.connect(dry); const w = c.createGain(); w.gain.value = send; p.connect(w).connect(wet); return g; };
  const lead = bus(0.08, 1), harp = bus(-0.35, 0.8), low = bus(0, 0.15), hit = bus(0.12, 0.3);
  const note = n => s.root + s.scale[n % 5] + 12 * Math.floor(n / 5);
  form.flat().forEach((bar, b) => {
    const t0 = b * 8 * step, base = s.root - 24 + s.bass[(b >= 8 && b < 12 ? 4 : 0) + b % 4];
    for (let i = 0; i < 8; i++) {
      const x = bar[i], t = t0 + i * step;
      if (x !== '-' && x !== '.') { let n = 1; while (bar[i + n] === '-') n++; INST[s.lead](c, lead, hz(note(+x)), t, n * step); }
      // พิณคลอ: ไล่โน้ตฐาน คู่ห้า คู่แปด สลับขึ้นลง
      const a = [12, 19, 24, 19, 31, 24, 19, 24][i]; if (b > 3 || i % 2 === 0) tone(c, harp, hz(base + a), 0.5, { t, v: 0.055, type: 'triangle' });
      drum(c, hit, b < 2 && s.drum < 4 ? '.' : DRUMS[s.drum][i], t);
    }
    for (const [i, n] of s.drum > 1 ? [[0, 2.6], [3, 1], [4, 2.6], [6, 1.6]] : [[0, 4.5], [4, 3.5]]) tone(c, low, hz(base + (i === 6 ? 7 : 0)), n * step, { t: t0 + i * step, v: 0.22, type: 'triangle', a: 0.012 });
  });
  const r = await c.startRendering(), n = Math.round(len * RATE), out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: RATE });
  let peak = 0, sum = 0;
  // เอาหางเสียงที่เลยท้ายเพลงไปซ้อนต้นเพลง วนแล้วไม่สะดุด
  for (let k = 0; k < 2; k++) { const a = r.getChannelData(k), d = out.getChannelData(k); d.set(a.subarray(0, n)); for (let i = n; i < a.length; i++) d[i - n] += a[i]; for (let i = 0; i < n; i++) { peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; } }
  for (let k = 0; k < 2; k++) { const d = out.getChannelData(k), g = Math.min(0.95 / peak, 0.09 / Math.sqrt(sum / n / 2)); // ทุกเพลงดังเฉลี่ยเท่ากัน
    for (let i = 0; i < n; i++) d[i] *= g; }
  return out;
}

const LOUD = { ui: 0.2, open: 0.2, step: 0.1, jump: 0.24, land: 0.22, punch: 0.3, kick: 0.34, drop: 0.16, hit: 0.5, crit: 0.62, hurt: 0.5, pick: 0.26, no: 0.28, bossdie: 0.7, w_rifle: 0.55, s_nova: 0.6, s_bolt: 0.55 };
async function renderSfx() {
  await Promise.all(Object.keys(SFX).map(async k => {
    const [d, fn] = SFX[k], c = new Offline(1, Math.ceil(d * RATE), RATE); fn(c, c.destination); const b = await c.startRendering(), x = b.getChannelData(0);
    // ปรับระดับให้ทุกเสียงดังพอดีกัน
    let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v)); const g = (LOUD[k] || 0.4) / pk; for (let i = 0; i < x.length; i++) x[i] *= g;
    snd.buf[k] = b;
  }));
}

// ---------- เล่นเสียง ----------
// เบราว์เซอร์ให้เปิดเสียงได้หลังผู้เล่นกดครั้งแรกเท่านั้น
function unlock() {
  if (!snd.ctx) {
    const c = snd.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }), lim = c.createDynamicsCompressor();
    lim.threshold.value = -12; lim.ratio.value = 6; lim.release.value = 0.15; lim.connect(c.destination);
    snd.mus = c.createGain(); snd.sfx = c.createGain(); snd.mus.connect(lim); snd.sfx.connect(lim); applyVol(); music(snd.want, true);
  }
  if (snd.ctx.state !== 'running' && !document.hidden) snd.ctx.resume().catch(() => {});
}
for (const e of ['pointerup', 'keydown', 'touchend']) addEventListener(e, unlock);
document.addEventListener('visibilitychange', () => { if (snd.ctx) document.hidden ? snd.ctx.suspend() : snd.ctx.resume().catch(() => {}); });

function applyVol() {
  const s = snd.set; try { localStorage.setItem('hokwithi.sound', JSON.stringify(s)); } catch { /* ไม่เซฟก็เล่นได้ */ }
  if (!snd.ctx) return;
  const t = snd.ctx.currentTime;
  snd.mus.gain.setTargetAtTime(s.mute ? 0 : s.mus * s.mus * 0.9, t, 0.03); snd.sfx.gain.setTargetAtTime(s.mute ? 0 : s.sfx * s.sfx * 1.1, t, 0.02);
}

function sfx(name, vol = 1, spread = 0.05) {
  const c = snd.ctx, b = snd.buf[name]; if (!c || !b || snd.set.mute || c.state !== 'running') return;
  // เสียงเดียวกันชิดกันเกินไปให้ข้าม กันดังซ้อนตอนโดนหลายตัวพร้อมกัน
  if (c.currentTime - (snd.at[name] ?? -1) < 0.045) return;
  snd.at[name] = c.currentTime;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = 1 + (Math.random() * 2 - 1) * spread; g.gain.value = vol; s.connect(g).connect(snd.sfx); s.start();
}

async function music(id, force) {
  if (snd.want === id && !force) return;
  snd.want = id; const c = snd.ctx; if (!c) return;
  const old = snd.now; snd.now = null;
  if (old) { old.g.gain.setTargetAtTime(0, c.currentTime, 0.25); old.s.stop(c.currentTime + 1.5); }
  if (!id) return;
  let b = snd.song[id];
  if (!b) { b = await renderSong(id); const keep = ['title', 'boss', id]; for (const k in snd.song) if (!keep.includes(k)) delete snd.song[k]; snd.song[id] = b; }
  if (snd.want !== id || snd.now) return; // เปลี่ยนเพลงไปแล้วระหว่างรอเรนเดอร์
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, c.currentTime); g.gain.setTargetAtTime(1, c.currentTime, 0.3);
  s.connect(g).connect(snd.mus); s.start(); snd.now = { s, g, id };
}
