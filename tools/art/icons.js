// ไอคอนไอเทมและสกิล ขนาด 64 px ใช้เส้นและเฉดชุดเดียวกับตัวละคร
const { unify, mix, p, o, g, op, seq, star, gem, line, ink, gold, milk, white } = require('./heroes');
const { SKILLS } = require('../../skills');
const TIER = ['#aeb8cf', '#6fce92', '#62aef5', '#b880f5', '#ff8452', '#ffce45'];
const WOOD = '#a5683f', HERO = { jian: '#4fd3b8', fan: '#a98cff', lotus: '#ffbf5c', rifle: '#ff9550', shade: '#ff6480', tiger: '#9fd858' };
const out = [], add = (id, draw) => out.push({ id, w: 64, h: 64, draw: () => unify(g(32, 32, draw())) });

const flask = (c, r, big) => g(0, big ? 4 : 6, p(`M-5 -18V-10Q-${r + 2} -5 -${r} 8Q-${r - 3} 18 0 18Q${r - 3} 18 ${r} 8Q${r + 2} -5 5 -10V-18Z`, '#e4f4ff', ink, 2) +
  p(`M-${r - 2} 1Q-4 -3 0 1T${r - 2} 1Q${r + 1} 15 0 16Q-${r + 1} 15 -${r - 2} 1Z`, c) + p('M-7 -24Q0 -27 7 -24L6 -17H-6Z', WOOD, ink, 2) + op(.8, o(-r * .45, 4, 2.6, 5, white)) + (big ? star(3, 8, 6, white) + line(-6, -14, 6, -14, gold, 3) : ''));
add('items/hp1', () => flask('#ff5468', 14)); add('items/hp2', () => flask('#ff3355', 19, true));
add('items/sp1', () => flask('#4f9dff', 14)); add('items/sp2', () => flask('#3478f6', 19, true));
add('items/elix', () => flask('#ffc12e', 19, true) + star(20, -18, 7, gold, ink));

const WEAPON = {
  jian: c => g(0, 0, p('M-4 10L-5 -22Q0 -32 5 -22L4 10Z', c, ink, 2) + op(.7, p('M-2 8V-22L0 -26V8Z', white)) + p('M-12 8Q0 13 12 8Q13 14 8 14H-8Q-13 14 -12 8Z', gold, ink, 2) + p('M-3 14H3V24Q0 27 -3 24Z', WOOD, ink, 2) + gem(0, 11, 5, c), 40),
  fan: c => g(0, 12, seq(6, i => g(0, 0, p('M0 0L-6 -34Q0 -40 6 -34Z', i % 2 ? c : mix(c, '#ffffff', .4), ink, 1.8), i * 24 - 60)) + o(0, 0, 5, 5, gold, ink), 0, .8),
  lotus: c => g(0, 0, p('M-2.5 -14H2.5V29Q0 31 -2.5 29Z', WOOD, ink, 2) + o(0, -18, 11, 11, null, mix(gold, '#3b2040', .5), 7) + o(0, -18, 11, 11, null, gold, 4) + gem(0, -18, 8, c), 28),
  rifle: c => g(0, 2, p('M-27 2Q-24 -5 -12 -5H28V1H2L-3 8H-8L-8 2Q-18 3 -24 11Q-29 9 -27 2Z', WOOD, ink, 2) + p('M-10 -9H29Q31 -6 29 -3H-10Z', c, ink, 2) + p('M-4 -14H10V-10H-4Z', gold, ink, 1.6), -28),
  shade: c => seq(2, i => g(0, 0, p('M-3 4H3V26Q0 28 -3 26Z', WOOD, ink, 2) + p('M-4 6Q-6 -24 20 -22Q6 -14 5 6Z', c, ink, 2) + op(.6, p('M-1 2Q0 -16 13 -19Q3 -12 2 2Z', white)), i ? 24 : -24, i ? 1 : -1, 1)),
  tiger: c => p('M-22 18Q-27 12 -20 8Q2 6 6 -20L24 -12Q20 20 -18 20Z', c, ink, 2) + o(15, -17, 11, 6, gold, ink) + o(15, -17, 7, 3.3, '#7a3a30') + line(-9, 7, -5, 18, gold, 3.4) + line(3, -1, 13, 6, gold, 3.4),
};
TIER.forEach((c, t) => {
  for (const h in WEAPON) add(`items/weapon-${h}-${t}`, () => WEAPON[h](c));
  const trim = t > 2 ? gold : mix(c, '#ffffff', .55);
  add(`items/hat-${t}`, () => p('M-18 6Q-20 -20 0 -21Q20 -20 18 6Z', c, ink, 2) + p('M-26 6Q0 -3 26 6Q28 15 20 14Q0 7 -20 14Q-28 15 -26 6Z', trim, ink, 2) + gem(0, -3, 8, c) + (t > 3 ? star(0, -23, 8, gold, ink) : ''));
  add(`items/armor-${t}`, () => p('M-10 -22Q0 -15 10 -22L25 -14Q28 -4 20 -1L16 -4Q16 12 20 22Q0 28 -20 22Q-16 12 -16 -4L-20 -1Q-28 -4 -25 -14Z', c, ink, 2) + p('M-10 -22Q0 -4 10 -22L14 -20Q2 2 -14 -20Z', trim, ink, 1.4) + line(-16, 8, 16, 8, '#8a4a3a', 5) + gem(0, 8, 6, gold) + p('M-19 20Q0 25 19 20', null, gold, 2));
  add(`items/gloves-${t}`, () => seq(2, i => g(i ? 11 : -11, i ? 3 : -3, p('M-9 -8Q0 -12 9 -8L10 8Q11 20 0 20Q-11 20 -10 8Z', c, ink, 2) + p('M-10 -14Q0 -18 10 -14L10 -6Q0 -10 -10 -6Z', trim, ink, 2) + p('M8 2Q17 0 15 9Q12 14 8 11Z', c, ink, 2), i ? 10 : -10, i ? 1 : -1, 1)));
  add(`items/boots-${t}`, () => seq(2, i => g(i ? 8 : -9, i ? 4 : -3, p('M-9 -18Q0 -22 8 -18L7 2Q20 2 19 13H-9Q-12 2 -9 -18Z', c, ink, 2) + p('M-10 -19Q0 -24 9 -19L8 -11Q0 -15 -10 -11Z', trim, ink, 1.8) + p('M-10 11H19Q20 17 14 17H-7Q-11 17 -10 11Z', '#8a4a3a', ink, 1.6))));
  add(`items/ring-${t}`, () => o(0, 8, 15, 14, null, mix(gold, '#3b2040', .5), 10) + o(0, 8, 15, 14, null, t > 2 ? gold : '#e3dff0', 6) + gem(0, -11, 15, c) + star(13, -20, 5, white));
});

const GLYPH = {
  slash: (c, n) => seq(Math.min(3, n), i => g(0, (i - (Math.min(3, n) - 1) / 2) * 12, p('M-22 10Q0 8 21 -16Q14 14 -22 10Z', white, ink, 1.6))),
  nova: c => seq(8, i => g(0, 0, p('M-4 -9Q0 -28 4 -9Z', i % 2 ? white : gold, ink, 1.5), i * 45)) + o(0, 0, 9, 9, white, ink, 1.8),
  rain: c => seq(3, i => g(-13 + i * 13, -5 + i % 2 * 12, line(-5, -16, 0, -4, white, 3) + star(0, 2, 9, gold, ink))),
  bolt: c => p('M-24 0Q-6 -3 4 -11Q24 -8 24 0Q24 8 4 11Q-6 3 -24 0Z', white, ink, 1.8) + o(10, 0, 7, 6, gold),
  dash: c => p('M2 -18L24 0L2 18L6 5H-8V-5H6Z', white, ink, 1.8) + line(-24, -9, -10, -9, white, 3) + line(-26, 0, -14, 0, white, 3) + line(-24, 9, -10, 9, white, 3),
  buffdef: c => p('M0 -22Q10 -16 20 -16Q22 10 0 23Q-22 10 -20 -16Q-10 -16 0 -22Z', white, ink, 2) + star(0, -1, 12, gold, ink),
  buffatk: c => p('M0 -23L17 -4H8V5H-8V-4H-17Z', white, ink, 2) + p('M-8 10H8V19H-8Z', gold, ink, 2),
  heal: c => p('M-6 -20H6V-6H20V6H6V20H-6V6H-20V-6H-6Z', white, ink, 2) + o(0, 0, 5, 5, '#ff7f9a'),
  pashp: c => p('M0 20C-34 -4 -18 -28 0 -11C18 -28 34 -4 0 20Z', '#ff6b81', ink, 2) + op(.7, o(-9, -8, 4, 5, white)),
  passp: c => p('M0 -23Q6 -10 15 2Q19 20 0 21Q-19 20 -15 2Q-6 -10 0 -23Z', '#58b4ff', ink, 2) + op(.7, o(-6, 5, 3.5, 6, white)),
};
for (const h in SKILLS) for (const s of SKILLS[h]) add(`skills/${h}-${s.key}`, () => {
  const c = s.kind === 'pas' ? '#8d7bb8' : HERO[h], big = s.req >= 13;
  return p('M-27 -18Q-27 -28 -17 -28H17Q27 -28 27 -18V18Q27 28 17 28H-17Q-27 28 -27 18Z', big ? mix(c, '#7a2fd0', .45) : c, ink, 2) + op(.35, o(-4, -14, 19, 9, white)) +
    g(0, 0, GLYPH[s.kind + (['buff', 'pas'].includes(s.kind) ? s.stat : '')](c, s.hits), 0, big ? .95 : .84) + (big ? star(20, -20, 7, gold, ink) : '');
});
module.exports = out;
