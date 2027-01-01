// พื้น ชานลอย และของตกแต่งประจำภูมิภาค ใช้เฉดและเส้นขอบชุดเดียวกับตัวละคร
const { unify, mix, p, o, g, op, seq, star, gem, line, flower, ink, gold, milk, white } = require('./heroes');
const { sin, cos, PI, abs } = Math;
// สุ่มแบบคงที่ เพื่อให้ render ซ้ำแล้วได้ภาพเดิม
const rnd = n => { const v = sin(n * 91.7 + 13.3) * 4375.5; return v - Math.floor(v); };
const R = {
  jian:  { turf: '#86cf4f', soil: '#a9a3bd', stone: '#c9c5d6' },
  fan:   { turf: '#f4d8ff', soil: '#9c86dc', stone: '#bda9f2' },
  rifle: { turf: '#ffe6ab', soil: '#cf8f62', stone: '#e8b283' },
  tiger: { turf: '#ffd27a', soil: '#cf8055', stone: '#e6a273' },
  shade: { turf: '#4fd3a2', soil: '#5d4699', stone: '#7c62bd' },
  lotus: { turf: '#9ad94a', soil: '#9a6d4b', stone: '#bd8d66' },
};
const TOP = 20; // ระดับที่เท้าเหยียบในภาพ

// ขอบหญ้าหยดโค้งมน ไล่จาก x0 ถึง x1 คาบละ period
function turf(x0, x1, c, period) {
  const n = Math.round((x1 - x0) / 20), w = (x1 - x0) / n;
  let d = `M${x0} ${TOP + 2}Q${x0} ${TOP - 4} ${x0 + 6} ${TOP - 4}H${x1 - 6}Q${x1} ${TOP - 4} ${x1} ${TOP + 2}`;
  let hi = '';
  for (let i = n; i > 0; i--) {
    const k = ((i % period) + period) % period, dep = 12 + rnd(k + 3) * 13, a = x0 + i * w, b = a - w;
    d += `V${TOP + 8}C${a} ${TOP + dep + 6} ${b} ${TOP + dep + 6} ${b} ${TOP + 8}`;
  }
  for (let i = 0; i < n; i++) {
    const k = i % period, x = x0 + (i + .5) * w;
    if (k % 2 === 0) hi += o(x, TOP + 2, 7, 2, mix(c, '#ffffff', .5));
    if (k % 3 === 1) hi += p(`M${x - 6} ${TOP - 3}Q${x - 7} ${TOP - 10} ${x - 10} ${TOP - 12}Q${x - 3} ${TOP - 11} ${x - 1} ${TOP - 4}Q${x} ${TOP - 13} ${x + 5} ${TOP - 15}Q${x + 3} ${TOP - 8} ${x + 5} ${TOP - 3}Z`, c, ink, 1.6);
  }
  return p(d + 'Z', c, ink, 2) + op(.8, hi);
}
function pebbles(n, x0, w, y0, h, c, seed) {
  return seq(n, i => {
    const x = x0 + (i + .5) * w / n + (rnd(i + seed) - .5) * 14, y = y0 + rnd(i * 3 + seed) * h, r = 9 + rnd(i * 7 + seed) * 9;
    return op(.8, o(x, y, r * 1.35, r, c)) + op(.5, o(x - r * .3, y - r * .4, r * .6, r * .28, white));
  });
}
function ground(r) {
  const c = R[r];
  // วาดซ้ำ 3 คาบ แล้วให้กรอบภาพตัดเหลือคาบกลาง รอยต่อจึงเนียน
  return g(0, 0, p('M-50 22H530V260H-50Z', c.soil) + op(.35, p('M-240 84Q-180 72 -120 84T0 84T120 84T240 84T360 84T480 84T600 84V260H-240Z', mix(c.soil, '#3a1740', .5))) +
    seq(3, k => g((k - 1) * 480, 0, pebbles(7, 0, 480, 54, 50, c.stone, 5) + pebbles(6, 0, 480, 130, 90, mix(c.stone, c.soil, .4), 17))) + op(.28, p('M-120 30H600V46Q540 54 480 46T360 46T240 46T120 46T0 46T-120 46Z', '#3a1740')) +
    turf(-480, 960, c.turf, 24));
}
// ชานลอยกว้าง w: ผิวบนเรียบ ใต้ชานเป็นก้อนหินมนต่อกัน ตื้นที่ปลายและลึกตรงกลาง
function island(r, w) {
  const c = R[r], a = 20, b = a + w, n = Math.max(3, Math.round(w / 85)), step = (w - 24) / n;
  const depth = k => TOP + 30 + sin((k + .5) / n * PI) * 22 + rnd(k + n) * 16;
  const bottom = lift => { let d = ''; for (let k = n - 1; k >= 0; k--) { const x = a + 12 + k * step, y = depth(k) - lift; d += `C${x + step} ${y + 8} ${x} ${y + 8} ${x} ${TOP + 24 - lift * .3}`; } return d; };
  const body = `M${a + 2} ${TOP}Q${a - 2} ${TOP + 22} ${a + 12} ${TOP + 24}L${b - 12} ${TOP + 24}Q${b + 2} ${TOP + 22} ${b - 2} ${TOP}Z`;
  const rocks = `M${a + 12} ${TOP + 18}H${b - 12}V${TOP + 24}${bottom(0)}Z`;
  return unify(p(rocks, c.soil, ink, 2) + p(body, c.soil) + op(.35, p(`M${a + 14} ${TOP + 12}H${b - 14}V${TOP + 20}${bottom(16)}Z`, c.stone)) +
    pebbles(Math.round(w / 60), a + 24, w - 48, TOP + 26, 8, c.stone, 9) + turf(a, b, c.turf, 11));
}
// เชือกปีน ต่อแนวตั้งได้ทุก 60 px มีปมไม้เป็นขั้น
function rope(r) {
  const c = mix(R[r].soil, '#ffe2a8', .55);
  return unify(p('M14 -40Q18 -25 14 -10T14 20T14 50T14 80T14 110V120H20V110Q24 95 20 80T20 50T20 20T20 -10T20 -40Z', c, ink, 1.8) +
    seq(4, i => g(17, -15 + i * 30, o(0, 0, 8, 5, mix(R[r].turf, '#8a5a48', .35), ink, 1.8) + o(-2, -1.5, 3, 1.4, white))));
}

// ---------- ของตกแต่ง จุดวางอยู่กึ่งกลางด้านล่างของภาพ ----------
const puff = (pts, c) => seq(pts.length, i => o(...pts[i], pts[i][2] * .9, c, ink, 2)) + seq(pts.length, i => o(pts[i][0], pts[i][1], pts[i][2] - 2, pts[i][2] * .9 - 2, c)) +
  op(.5, seq(pts.length, i => o(pts[i][0] - pts[i][2] * .25, pts[i][1] - pts[i][2] * .4, pts[i][2] * .5, pts[i][2] * .25, mix(c, '#ffffff', .6))));
const trunk = (c, h) => p(`M-10 0Q-4 ${-h * .5} -8 ${-h}H9Q5 ${-h * .5} 13 0Q2 3 -10 0Z`, c, ink, 2) + op(.5, p(`M-3 -4Q1 ${-h * .5} -2 ${-h + 4}`, null, mix(c, '#3a1740', .4), 2));
// ทรงพุ่มใบ: วงนอกหยัก + ช่อใบเล็กไล่จากเงาล่างไปสว่างบน
const canopy = c => {
  const ring = seq(13, i => { const a = i * PI * 2 / 13, r = 12 + rnd(i + 2) * 4; return o(cos(a) * 42, -84 + sin(a) * 27, r, r * .92, c, ink, 2); });
  const leaves = seq(34, i => {
    const a = i * 2.4, d = Math.sqrt((i + .5) / 34), x = cos(a) * 46 * d, y = -84 + sin(a) * 31 * d, up = (-y - 84) / 31;
    return g(x, y, p('M-8 1Q-6 -7 0 -6Q7 -7 8 1Q4 5 0 2Q-4 5 -8 1Z', up > .1 ? mix(c, '#fff3b0', .16 + up * .3) : mix(c, '#5b2a86', .1 - up * .2)), (rnd(i) - .5) * 50);
  });
  return ring + o(0, -84, 46, 31, c) + op(.8, leaves);
};
const bush = c => puff([[-26, -14, 17], [26, -13, 16], [0, -22, 23]], c);
const crystal = (x, r, c, a) => g(x, 0, p('M-9 0Q-13 -24 -2 -44Q0 -48 3 -44Q13 -24 9 0Q0 4 -9 0Z', c, ink, 2) + op(.6, p('M-5 -6Q-8 -24 0 -40Q-2 -22 -1 -6Z', white)), a, r);
const shroom = (x, r, c) => g(x, 0, p('M-6 0Q-4 -14 -6 -24H6Q4 -14 7 0Q0 3 -6 0Z', milk, ink, 2) + p('M-25 -20Q-24 -46 0 -47Q24 -46 25 -20Q0 -12 -25 -20Z', c, ink, 2) + o(-9, -32, 5, 4, milk) + o(8, -36, 4, 3, milk) + o(12, -25, 3, 2, milk), 0, r);
const lamp = (c, post) => p('M-4 0Q-2 -40 -3 -74H4Q3 -40 5 0Z', post, ink, 2) + p('M0 -74Q16 -84 26 -72', null, post, 4) + o(26, -52, 13, 15, c, ink, 2) + o(22, -56, 4, 6, '#fff6c8') + p('M17 -66Q26 -70 35 -66', null, gold, 4) + p('M18 -39Q26 -36 34 -39', null, gold, 4);
const DECO = {
  jian: [() => trunk('#8a5a48', 62) + canopy('#f2683f'), () => bush('#6fbf4b') + g(-14, -24, flower(0, 0, 9, '#ffd25a')) + g(16, -18, flower(0, 0, 8, '#ff8a70')), () => lamp('#5fdcc0', '#8a5a48')],
  fan: [() => trunk('#a07ab8', 60) + canopy('#f7a8e0'), () => bush('#e6c6ff') + star(-12, -26, 9, gold, ink) + star(18, -20, 7, gold, ink), () => lamp('#ffd769', '#8d78cf')],
  rifle: [() => p('M-9 0Q-2 -40 12 -78L22 -74Q12 -38 11 0Q0 4 -9 0Z', '#b87a50', ink, 2) + seq(6, i => g(18, -78, p('M0 0Q20 -24 50 -6Q54 2 50 12Q30 0 0 6Z', i % 2 ? '#5fbf6a' : '#7ad077', ink, 2), [-175, -130, -80, -40, 0, 35][i])) + o(12, -70, 7, 7, '#a65f3d', ink) + o(24, -68, 7, 7, '#a65f3d', ink), () => p('M-20 -4Q-26 -22 -20 -40Q0 -46 20 -40Q26 -22 20 -4Q0 3 -20 -4Z', '#c07a48', ink, 2) + p('M-23 -13Q0 -6 23 -13M-23 -32Q0 -26 23 -32', null, gold, 4) + o(0, -41, 19, 5, '#e0a06a', ink), () => crystal(-14, .7, '#ffe3ee', -22) + crystal(14, .8, '#ffd0e0', 20) + crystal(0, 1.1, '#fff0f6', 0)],
  tiger: [() => p('M-11 0Q-15 -50 -10 -82Q0 -96 10 -82Q15 -50 11 0Q0 4 -11 0Z', '#6cba62', ink, 2) + p('M-11 -34Q-32 -32 -32 -58Q-24 -68 -18 -58Q-18 -48 -11 -50Z M11 -44Q34 -42 32 -70Q24 -80 18 -70Q20 -58 11 -60Z', '#6cba62', ink, 2) + op(.5, line(-3, -76, -3, -10, '#d8f0a0', 2) + line(4, -76, 4, -10, '#d8f0a0', 2)) + g(0, -90, flower(0, 0, 11, '#ff7f9a')), () => p('M-16 -2Q-28 -16 -16 -32Q-12 -38 -14 -44H14Q12 -38 16 -32Q28 -16 16 -2Q0 4 -16 -2Z', '#d9784a', ink, 2) + o(0, -45, 15, 5, '#8a4a3a', ink) + p('M-22 -20Q0 -12 22 -20', null, gold, 4), () => lamp('#ffb04a', '#a66a44')],
  shade: [() => trunk('#6b3f6e', 62) + canopy('#e0529a'), () => shroom(-18, .8, '#57d9cf') + shroom(14, 1.15, '#43c5e0'), () => crystal(-14, .8, '#b57bff', -24) + crystal(15, .75, '#d79bff', 22) + crystal(0, 1.25, '#c98bff', 0)],
  lotus: [() => trunk('#8a5f42', 66) + canopy('#62b848'), () => seq(7, i => g(0, -8, p('M0 0Q-14 -20 0 -38Q14 -20 0 0Z', i % 2 ? '#ffb3cc' : '#ffd6e4', ink, 1.8), (i - 3) * 27)) + o(0, -6, 30, 7, '#6cc060', ink) + o(0, -14, 8, 6, gold, ink), () => lamp('#ffd25a', '#7a5a40')],
};
const out = [];
for (const r of Object.keys(R)) {
  out.push({ id: r + '/ground', w: 480, h: 240, draw: () => ground(r) });
  for (const w of [240, 480, 840]) out.push({ id: `${r}/island${w}`, w: w + 40, h: 110, draw: () => island(r, w) });
  out.push({ id: r + '/rope', w: 34, h: 60, draw: () => rope(r) });
  DECO[r].forEach((fn, i) => out.push({ id: `${r}/deco${i}`, w: 160, h: 160, draw: () => unify(g(80, 152, fn())) }));
}
module.exports = out;
