'use strict';
// หน้าต่างกระเป๋า/สกิล แถบปุ่มลัด และข้อความแจ้งเตือน (DOM ซ้อนบน canvas)
const $ = id => document.getElementById(id);
const ui = { open: null, sel: null, stale: true };
const KEY_LABEL = ['1', '2', '3', '4', 'Q', 'E', 'R', 'U'];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const pic = src => `<img src="${url(src)}" alt="" draggable="false">`;

function toast(msg, color) {
  const t = el('div', 'toast'); t.textContent = msg; if (color) t.style.borderColor = color;
  $('toasts').append(t); while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
  setTimeout(() => t.remove(), 2600);
}

function openWin(tab) {
  if (state !== 'play' || player.hp <= 0) return;
  sfx('open'); ui.open = ui.open === tab ? null : tab; ui.sel = null; ui.stale = true;
  for (const k in keys) keys[k] = false;
}

// สิ่งที่เลือกอยู่ แปลงเป็นค่าที่ใส่ปุ่มลัดได้ (ของสวมใส่และสกิลติดตัวใส่ไม่ได้)
function hotOf(sel) {
  if (!sel) return null;
  if (sel.skill) { const s = SKILLS[player.hero.id].find(s => s.key === sel.skill); return s.kind !== 'pas' && skillLv(s.key) ? { skill: s.key } : null; }
  const it = sel.bag !== undefined && player.bag[sel.bag];
  return it && !it.slot ? { item: it.id } : null;
}

// ---------- ลากวางด้วยเมาส์หรือนิ้ว ----------
let drag = null;
function grab(node, sel, hot) {
  node.addEventListener('pointerdown', e => {
    if (e.button) return;
    drag = { sel, hot, x: e.clientX, y: e.clientY, node, ghost: null };
  });
}
addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) {
    const im = drag.node.querySelector('img');
    if (!im || !ui.open) { drag = null; return; }
    drag.ghost = im.cloneNode(); drag.ghost.className = 'ghost'; document.body.append(drag.ghost);
  }
  if (drag.ghost) { drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px'; }
});
function endDrag(e) {
  const d = drag; drag = null;
  if (!d || !d.ghost) return;
  d.ghost.remove(); ui.dropped = performance.now();
  if (e.type === 'pointercancel') return;
  const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-hot],[data-bag],[data-eq]');
  const { bag } = player;
  if (d.hot !== undefined) {
    // ลากจากแถบปุ่มลัด: วางบนช่องอื่น = ย้าย, วางที่ว่าง = เอาออก
    if (to?.dataset.hot !== undefined) setHot(+to.dataset.hot, player.hot[d.hot]); else setHot(d.hot, null);
  } else if (to?.dataset.hot !== undefined) {
    const h = hotOf(d.sel); h ? setHot(+to.dataset.hot, h) : toast('ใส่ปุ่มลัดได้เฉพาะยาและสกิลที่เรียนแล้ว');
  } else if (to?.dataset.eq !== undefined && d.sel.bag !== undefined) equip(d.sel.bag);
  else if (to?.dataset.bag !== undefined && d.sel.bag !== undefined) { const a = d.sel.bag, b = +to.dataset.bag; [bag[a], bag[b]] = [bag[b], bag[a]]; ui.sel = { bag: b }; dirty(); }
  else if (to?.dataset.bag !== undefined && d.sel.eq) unequip(d.sel.eq);
  ui.stale = true;
}
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
const justDropped = () => performance.now() - (ui.dropped || -999) < 80;

// แตะด้วยนิ้วที่สองขณะอีกนิ้วดันจอยอยู่ เบราว์เซอร์ไม่ส่ง click จึงต้องฟัง touchend เอง
// fn คืน false = ไม่ได้ใช้การแตะนี้ ปล่อยให้ click ทำงานตามปกติ
function onTap(b, fn) {
  b.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    if (b.contains(document.elementFromPoint(t.clientX, t.clientY)) && fn() !== false) e.preventDefault();
  });
}

// ---------- แถบปุ่มลัด ----------
const hotEls = KEY_LABEL.map((k, i) => {
  const b = el('button', 'cell hot'); b.dataset.hot = i; b.tabIndex = -1; b.setAttribute('aria-label', 'ปุ่มลัด ' + k);
  b.addEventListener('pointerdown', () => {
    if (ui.open || state !== 'play') return;
    if (player.hot[i]) pressed[HOT_KEYS[i]] = true; // ผ่านทางเดียวกับคีย์บอร์ด กดระหว่างติดท่าจึงจำไว้ให้
  });
  // ช่องว่างบนจอสัมผัส แตะแล้วเปิดหน้าตั้งปุ่มของช่องนั้น
  onTap(b, () => { if (ui.open || state !== 'play' || player.hot[i]) return false; openWin('hot'); ui.slot = i; });
  b.addEventListener('click', () => {
    if (!ui.open || justDropped()) return;
    slotTap(i);
  });
  b.addEventListener('contextmenu', e => { e.preventDefault(); if (ui.open) setHot(i, null); });
  grab(b, null, i); $('hotbar').append(b);
  return b;
});
// แตะช่องหรือกดปุ่มนั้นขณะเปิดหน้าต่าง: ถ้าเลือกยา/สกิลค้างไว้ก็ใส่เลย ไม่งั้นเปิดหน้าตั้งปุ่มลัดของช่องนี้
function slotTap(i) {
  const h = ui.open !== 'hot' && hotOf(ui.sel);
  if (h) { setHot(i, h); toast(`ใส่ปุ่ม ${KEY_LABEL[i]} แล้ว`); } else { ui.open = 'hot'; ui.slot = i; ui.sel = null; }
  ui.stale = true;
}
function drawHotbar() {
  player.hot.forEach((h, i) => {
    const b = hotEls[i], s = h && h.skill && SKILLS[player.hero.id].find(s => s.key === h.skill);
    b.innerHTML = (h ? pic(s ? skillIcon(s) : `assets/items/${h.item}.webp`) : '') + `<i>${KEY_LABEL[i]}</i>` + (h && h.item ? `<b>${countItem(h.item)}</b>` : '') + '<u></u>';
    b.poor = undefined; b.classList.toggle('on', ui.open === 'hot' && ui.slot === i);
    b.classList.toggle('none', !h); b.classList.toggle('dim', !!h && !!h.item && !countItem(h.item));
  });
}
// เงาคูลดาวน์ แก้ DOM เฉพาะตอนค่าเปลี่ยน ไม่ให้เบราว์เซอร์จัดหน้าใหม่ทุกเฟรม
function tickHotbar() {
  player.hot.forEach((h, i) => {
    const e = hotEls[i], u = e.lastChild; if (!u) return;
    let k = 0, txt = '', poor = false;
    if (h && h.skill) { const s = SKILLS[player.hero.id].find(s => s.key === h.skill), cd = player.cd[h.skill] || 0; k = cd / s.cd; poor = player.sp < s.cost; if (cd > 1) txt = '' + Math.ceil(cd); }
    else if (h) k = player.potCd / 0.8;
    const top = (Math.round(Math.max(0, Math.min(1, k)) * 50) / 50).toFixed(2);
    if (u.v !== top) { u.v = top; u.style.transform = `scaleY(${top})`; }
    if (e.cdText !== txt || !u.nextSibling && txt) { e.cdText = txt; e.dataset.cd = txt; }
    if (e.poor !== poor) { e.poor = poor; e.classList.toggle('poor', poor); }
  });
}

// ---------- หน้าต่าง ----------
const statLine = (k, v, d) => `<div>${STAT_NAME[k]}<span>+${v}${k === 'crit' || k === 'spd' ? '%' : ''}${d ? ` <em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'}${Math.abs(d)}</em>` : ''}</span></div>`;
function act_(label, fn, cls = '') { const b = el('button', 'btn ' + cls, label); b.tabIndex = -1; b.onclick = () => { fn(); ui.stale = true; }; return b; }

function itemCell(it, sel, data) {
  const c = el('button', 'cell'), on = ui.sel && ((sel.bag !== undefined && ui.sel.bag === sel.bag) || (sel.eq && ui.sel.eq === sel.eq));
  c.tabIndex = -1; Object.assign(c.dataset, data); c.classList.toggle('on', !!on);
  if (it) {
    c.innerHTML = pic(itemIcon(it)) + (it.n > 1 ? `<b>${it.n}</b>` : ''); c.title = itemName(it);
    if (it.slot) { c.style.borderColor = RARITY[it.rar].color; if (player.lv < TIER_LV[it.tier]) c.classList.add('dim'); }
    grab(c, sel);
  }
  c.onclick = () => { if (justDropped()) return; ui.sel = it ? sel : null; ui.stale = true; };
  return c;
}
// ใช้ dblclick กับปุ่มที่ถูกวาดใหม่ไม่ได้ จึงจับที่กรอบใหญ่แทน
$('win').addEventListener('dblclick', e => {
  const c = e.target.closest('[data-bag],[data-eq]'); if (!c) return;
  if (c.dataset.eq) unequip(c.dataset.eq);
  else { const i = +c.dataset.bag, it = player.bag[i]; if (it) it.slot ? equip(i) : useItem(it.id); }
  ui.stale = true;
});

// แท็บย่อยในกระเป๋า แยกตามประเภทไอเทม
const BAG_TABS = [
  ['all', 'ทั้งหมด', () => true], ['weapon', 'อาวุธ', it => it.slot === 'weapon'],
  ['armor', 'ชุดเกราะ', it => ['hat', 'armor', 'gloves', 'boots'].includes(it.slot)], ['ring', 'แหวน', it => it.slot === 'ring'], ['use', 'ยา', it => !it.slot],
];
ui.bagTab = 'all';

function drawBag(body) {
  const p = player, s = stats(), left = el('div', 'col eqcol'), grid = el('div', 'grid'), info = el('div', 'col info');
  const eq = el('div', 'eq');
  for (const k in SLOTS) { const c = itemCell(p.eq[k], { eq: k }, { eq: k }); if (!p.eq[k]) c.innerHTML = `<small>${SLOTS[k]}</small>`; eq.append(c); }
  left.append(el('h3', '', 'สวมใส่'), eq, el('div', 'stats', `<div>เลเวล<span>${p.lv}</span></div><div>พลังโจมตี<span>${s.atk}</span></div><div>ป้องกัน<span>${s.def}</span></div><div>HP สูงสุด<span>${s.hp}</span></div><div>SP สูงสุด<span>${s.sp}</span></div><div>คริติคอล<span>${s.crit}%</span></div><div>ความเร็ว<span>+${s.spd}%</span></div>`));
  const fits = BAG_TABS.find(t => t[0] === ui.bagTab)[2], tabs = el('div', 'bagtabs');
  for (const [k, n, f] of BAG_TABS) {
    const c = p.bag.filter(it => it && f(it)).length;
    tabs.append(act_(`${n}<small>${c}</small>`, () => { ui.bagTab = k; if (ui.sel && ui.sel.bag !== undefined) ui.sel = null; }, 'mini' + (ui.bagTab === k ? ' on' : '')));
  }
  // แท็บย่อยโชว์ของที่ตรงประเภทก่อน ตามด้วยช่องว่างจริงของกระเป๋า
  const order = [...p.bag.keys()].filter(i => ui.bagTab === 'all' || (p.bag[i] && fits(p.bag[i])));
  if (ui.bagTab !== 'all') order.push(...[...p.bag.keys()].filter(i => !p.bag[i]));
  for (const i of order) grid.append(itemCell(p.bag[i], { bag: i }, { bag: i }));
  const mid = el('div', 'col'); mid.append(el('h3', '', `กระเป๋า ${p.bag.filter(Boolean).length}/${BAG_SIZE}`), tabs, grid);
  const q = ui.sel, it = q && (q.eq ? p.eq[q.eq] : p.bag[q.bag]);
  if (!it) info.append(el('p', 'hint', 'แตะไอเทมเพื่อดูรายละเอียด<br><br>แตะ 2 ครั้ง = ใช้หรือสวมใส่<br>ลากยาไปวางบนปุ่มลัดด้านล่างได้'));
  else {
    info.append(el('div', 'big', pic(itemIcon(it))), el('h3', '', itemName(it)));
    if (it.slot) {
      const cur = q.eq ? null : p.eq[it.slot], ks = [...new Set([...Object.keys(it.stats), ...Object.keys(cur ? cur.stats : {})])];
      info.append(el('div', 'rar', `<span style="background:${RARITY[it.rar].color}">${RARITY[it.rar].name}</span> ${SLOTS[it.slot]} · Lv.${TIER_LV[it.tier]}`));
      info.append(el('div', 'stats', ks.map(k => statLine(k, it.stats[k] || 0, q.eq ? 0 : (it.stats[k] || 0) - (cur ? cur.stats[k] || 0 : 0))).join('')));
      info.append(q.eq ? act_('ถอดออก', () => { if (unequip(q.eq)) ui.sel = null; }) : act_('สวมใส่', () => { if (equip(q.bag)) ui.sel = { eq: it.slot }; }));
    } else {
      info.append(el('p', '', `${USABLE[it.id].desc}<br>มีอยู่ ${countItem(it.id)} ขวด`), act_('ใช้', () => useItem(it.id)), el('p', 'hint', 'แตะช่องปุ่มลัดด้านล่างเพื่อใส่ยานี้'));
    }
    // กดครั้งแรกถามยืนยัน กันทิ้งของพลาด
    if (!q.eq) info.append(act_(q.sure ? 'ยืนยันทิ้ง' : 'ทิ้ง', () => { if (q.sure) { p.bag[q.bag] = null; ui.sel = null; dirty(); } else ui.sel = { ...q, sure: true }; }, 'red'));
  }
  body.append(left, mid, info);
}

const KIND = { slash: 'โจมตีด้านหน้า', nova: 'โจมตีรอบตัว', rain: 'ถล่มพื้นที่ด้านหน้า', bolt: 'ยิงทะลุเป้าหมาย', dash: 'พุ่งโจมตี', buff: 'เสริมพลัง', heal: 'ฟื้นฟู', pas: 'ติดตัว' };
function skillText(s, lv) {
  const v = skillVal(s, lv);
  if (s.kind === 'pas') return s.stat === 'hp' ? `HP สูงสุด +${v}` : `SP สูงสุด +${v}, ฟื้น SP +${(lv * 0.4).toFixed(1)}/วิ`;
  if (s.kind === 'buff') return `${s.stat === 'atk' ? 'พลังโจมตี' : 'ป้องกัน'} +${v}% นาน ${s.time} วิ`;
  if (s.kind === 'heal') return `ฟื้น HP ${v}%`;
  return `ดาเมจ ${v}%${s.hits * (s.count || 1) > 1 ? ` × ${s.hits * (s.count || 1)} ครั้ง` : ''}`;
}
function drawSkills(body) {
  const p = player, list = el('div', 'sklist'), info = el('div', 'col info'), all = SKILLS[p.hero.id];
  for (const s of all) {
    const lv = skillLv(s.key), lock = p.lv < s.req, row = el('div', 'skill' + (lock ? ' dim' : '') + (ui.sel && ui.sel.skill === s.key ? ' on' : ''));
    row.innerHTML = pic(skillIcon(s)) + `<div><strong>${s.name}</strong><small>${lock ? `ปลดล็อกเลเวล ${s.req}` : `${KIND[s.kind]} · Lv.${lv}/${s.max}`}</small></div>`;
    row.onclick = () => { if (justDropped()) return; ui.sel = { skill: s.key }; ui.stale = true; };
    if (lv && s.kind !== 'pas') grab(row, { skill: s.key });
    const up = act_('+', () => { ui.sel = { skill: s.key }; learn(s.key); }, 'plus'); up.disabled = lock || p.pts < 1 || lv >= s.max; up.setAttribute('aria-label', 'อัป ' + s.name);
    const click = up.onclick; up.onclick = e => { e.stopPropagation(); click(); };
    row.append(up); list.append(row);
  }
  const s = ui.sel && all.find(s => s.key === ui.sel.skill);
  info.append(el('div', 'pts', `แต้มสกิล <b>${p.pts}</b>`));
  if (!s) info.append(el('p', 'hint', 'ได้ 2 แต้มทุกครั้งที่เลเวลอัป<br><br>กด + เพื่ออัปสกิล<br>ลากสกิลไปวางบนปุ่มลัดด้านล่างได้'));
  else {
    const lv = skillLv(s.key);
    info.append(el('div', 'big', pic(skillIcon(s))), el('h3', '', s.name));
    if (s.cost) info.append(el('p', '', `ใช้ SP ${s.cost} · คูลดาวน์ ${s.cd} วิ`));
    info.append(el('p', '', `<b>${lv ? 'ตอนนี้' : 'ยังไม่ได้เรียน'}</b>${lv ? '<br>' + skillText(s, lv) : ''}`));
    if (lv < s.max) info.append(el('p', 'next', `<b>เลเวล ${lv + 1}</b><br>${skillText(s, lv + 1)}`));
    if (lv && s.kind !== 'pas') info.append(el('p', 'hint', 'แตะช่องปุ่มลัดด้านล่างเพื่อใส่สกิลนี้'));
  }
  body.append(list, info);
}

// หน้าตั้งปุ่มลัด: เลือกปุ่มทางซ้าย แล้วเลือกสิ่งที่จะใส่ทางขวา
ui.slot = 0;
function drawHot(body) {
  const p = player, left = el('div', 'col slots'), grid = el('div', 'slotgrid'), list = el('div', 'sklist picks'), cur = p.hot[ui.slot], same = h => cur && cur.skill === h.skill && cur.item === h.item;
  p.hot.forEach((h, i) => {
    const s = h && h.skill && SKILLS[p.hero.id].find(s => s.key === h.skill), b = el('button', 'slot' + (i === ui.slot ? ' on' : ''), `<i>${KEY_LABEL[i]}</i>${h ? pic(s ? skillIcon(s) : `assets/items/${h.item}.webp`) : '<em>ว่าง</em>'}<small>${h ? (s ? s.name : USABLE[h.item].name) : ''}</small>`);
    b.tabIndex = -1; b.dataset.hot = i; b.onclick = () => { if (justDropped()) return; ui.slot = i; ui.stale = true; sfx('ui'); };
    if (h) grab(b, null, i); grid.append(b);
  });
  const out = act_('เอาออกจากปุ่ม ' + KEY_LABEL[ui.slot], () => setHot(ui.slot, null), 'red'); out.disabled = !cur;
  left.append(el('h3', '', '1. เลือกปุ่ม'), grid, out);
  const add = (h, icon, name, note, dim) => {
    const at = p.hot.findIndex(x => x && x.skill === h.skill && x.item === h.item), r = el('div', 'skill' + (same(h) ? ' on' : '') + (dim ? ' dim' : ''), pic(icon) + `<div><strong>${name}</strong><small>${note}</small></div>` + (at >= 0 ? `<b class="badge">${KEY_LABEL[at]}</b>` : ''));
    r.onclick = () => { if (!same(h)) { setHot(ui.slot, h); sfx('equip'); } ui.stale = true; }; list.append(r);
  };
  for (const s of SKILLS[p.hero.id]) if (s.kind !== 'pas' && skillLv(s.key)) add({ skill: s.key }, skillIcon(s), s.name, `สกิล · Lv.${skillLv(s.key)}`);
  for (const k in USABLE) { const n = countItem(k); add({ item: k }, `assets/items/${k}.webp`, USABLE[k].name, `${USABLE[k].desc} · มี ${n}`, !n); }
  const right = el('div', 'col grow'); right.append(el('h3', '', `2. เลือกสกิลหรือยาที่จะใส่ปุ่ม ${KEY_LABEL[ui.slot]}`), list);
  body.append(left, right);
}

function drawWin() {
  const w = $('win'), at = w.querySelector('.sklist')?.scrollTop || 0;
  w.hidden = !ui.open; if (!ui.open) return;
  const head = el('div', 'head'), body = el('div', 'body');
  for (const [k, n] of [['bag', 'กระเป๋า / สวมใส่'], ['skill', `สกิล${player.pts ? ` (${player.pts})` : ''}`], ['hot', 'ตั้งปุ่มลัด']]) head.append(act_(n, () => { ui.open = k; ui.sel = null; }, 'tab' + (ui.open === k ? ' on' : '')));
  const x = act_('✕', () => { ui.open = null; }, 'x'); x.setAttribute('aria-label', 'ปิด'); head.append(x);
  ({ bag: drawBag, skill: drawSkills, hot: drawHot })[ui.open](body);
  w.replaceChildren(head, body);
  const l = w.querySelector('.sklist'); if (l) l.scrollTop = at;
}

for (const [id, tab] of [['mBag', 'bag'], ['mSkill', 'skill'], ['mHot', 'hot']]) { $(id).onclick = () => openWin(tab); onTap($(id), () => openWin(tab)); }
// ---------- เสียง ----------
for (const k of ['mus', 'sfx']) {
  const r = $('v_' + k); r.value = snd.set[k] * 100;
  r.oninput = () => { snd.set[k] = r.value / 100; snd.set.mute = false; applyVol(); showMute(); };
  r.onchange = () => { sfx('pick'); r.blur(); };
}
function showMute() { $('mute').textContent = snd.set.mute ? 'เปิดเสียง' : 'ปิดเสียง'; }
function toggleMute() { snd.set.mute = !snd.set.mute; applyVol(); showMute(); toast(snd.set.mute ? 'ปิดเสียงแล้ว' : 'เปิดเสียงแล้ว'); }
$('mute').onclick = toggleMute; showMute();
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat) toggleMute(); });

$('quit').onclick = () => { isDirty = true; save(); state = 'select'; };
$('wipe').onclick = () => { const h = DATA.heroes[sel]; if (confirm(`ลบข้อมูลของ ${h.name} แล้วเริ่มใหม่ตั้งแต่เลเวล 1?`)) { localStorage.removeItem(SAVE(h.id)); } };
// ไม่ให้ปุ่ม DOM ค้างโฟกัส ไม่งั้น Space จะไปกดปุ่มแทนการกระโดด
$('ui').addEventListener('click', e => { document.activeElement?.blur(); if (e.target.closest('.btn,#win .cell,.skill:not(.picks .skill)')) sfx('ui'); });

function syncUi() {
  const ds = $('wrap').dataset;
  if (ds.state !== state) { ds.state = state; ui.stale = true; if (state !== 'play') ui.open = null; }
  const veil = hold && !hold.out ? '1' : ''; if (ds.veil !== veil) ds.veil = veil;
  if (state === 'select') { $('wipe').hidden = !readSaveCached(DATA.heroes[sel].id); return; }
  if (!player || state === 'load') return;
  if (ui.stale && !(drag && drag.ghost)) { ui.stale = false; drawHotbar(); drawWin(); syncPad(); $('mSkill').classList.toggle('new', player.pts > 0); $('mSkill').dataset.n = player.pts; }
  tickHotbar();
}
// อ่านเซฟหน้าเลือกตัวละครไม่ต้องทุกเฟรม
const saveCache = { t: -1, v: {} };
function readSaveCached(id) {
  if (clock - saveCache.t > 0.4 || clock < saveCache.t) { saveCache.t = clock; for (const h of DATA.heroes) saveCache.v[h.id] = readSave(h.id); }
  return saveCache.v[id];
}
