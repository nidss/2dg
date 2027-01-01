'use strict';
// ตารางสกิลของทุกอาชีพ ชื่อ A1–A6 มาจากชุดสไปรต์
// kind: slash ฟันด้านหน้า, nova รอบตัว, rain ถล่มด้านหน้า, bolt ยิงทะลุ, dash พุ่ง, buff เสริมพลัง, heal ฟื้นชีวิต, pas ติดตัว
// pct = ความแรงต่อครั้ง (% ของพลังโจมตี) ที่เลเวล 1, up = เพิ่มต่อเลเวล
const SK = (key, name, req, kind, o) => ({ key, name, req, kind, max: 10, clip: key, hits: 1, ...o });
const PASSIVES = [
  SK('P1', 'กายาศิลา', 1, 'pas', { stat: 'hp', pct: 18, up: 18 }),
  SK('P2', 'ลมปราณไหลเวียน', 2, 'pas', { stat: 'sp', pct: 8, up: 8 }),
];
const SKILLS = {
  jian: [
    SK('A1', 'ผ่าเงาธารา', 1, 'slash', { pct: 190, up: 18, reach: 230, cost: 12, cd: 1.2 }),
    SK('A2', 'เกล็ดย้อนฟ้า', 2, 'buff', { stat: 'def', pct: 30, up: 5, time: 20, cost: 18, cd: 24 }),
    SK('A3', 'สามคมกลางเมฆ', 4, 'slash', { pct: 95, up: 9, hits: 3, reach: 210, cost: 18, cd: 2.5 }),
    SK('A4', 'คลื่นแยกสมุทร', 7, 'bolt', { pct: 260, up: 24, size: 3, cost: 24, cd: 3.5 }),
    SK('A5', 'กระจกสะท้อนคม', 10, 'buff', { stat: 'atk', pct: 20, up: 4, time: 20, cost: 26, cd: 26 }),
    SK('A6', 'มังกรหยกผ่าสวรรค์', 13, 'nova', { pct: 130, up: 12, hits: 5, reach: 420, cost: 48, cd: 12 }),
  ],
  fan: [
    SK('A1', 'พัดฝนดาว', 1, 'rain', { pct: 70, up: 7, hits: 3, reach: 190, cost: 13, cd: 1.3 }),
    SK('A2', 'เหมันต์เจ็ดชั้น', 2, 'nova', { pct: 200, up: 19, reach: 270, cost: 18, cd: 3 }),
    SK('A3', 'บ่อดาราดับ', 4, 'rain', { pct: 60, up: 6, hits: 6, reach: 230, cost: 22, cd: 4 }),
    SK('A4', 'อัสนีขานนาม', 7, 'rain', { pct: 300, up: 27, hits: 1, reach: 240, cost: 26, cd: 3.5 }),
    SK('A5', 'ด้ายผ่าราตรี', 10, 'bolt', { pct: 320, up: 29, size: 2, cost: 28, cd: 4 }),
    SK('A6', 'บัญชาฟ้าดาราถล่ม', 13, 'rain', { pct: 105, up: 10, hits: 8, reach: 430, cost: 55, cd: 13 }),
  ],
  lotus: [
    SK('A1', 'แสงลอดลูกประคำ', 1, 'bolt', { pct: 180, up: 17, size: 2, cost: 12, cd: 1.3 }),
    SK('H1', 'ธาราเมตตา', 2, 'heal', { clip: 'cast', pct: 25, up: 4, cost: 22, cd: 9 }),
    SK('A2', 'ระฆังตัดมาร', 4, 'nova', { pct: 240, up: 22, reach: 290, cost: 20, cd: 3 }),
    SK('B1', 'เกราะกลีบบัว', 7, 'buff', { clip: 'cast', stat: 'def', pct: 40, up: 6, time: 22, cost: 24, cd: 26 }),
    SK('A3', 'พันกรประทับบัว', 10, 'slash', { pct: 85, up: 8, hits: 8, reach: 280, cost: 42, cd: 9 }),
  ],
  rifle: [
    SK('A1', 'นัดประทับชาด', 1, 'bolt', { pct: 190, up: 18, size: 1.5, cost: 12, cd: 1.1 }),
    SK('A2', 'นัดทะลวงผา', 2, 'bolt', { pct: 230, up: 21, size: 2, cost: 17, cd: 2.2 }),
    SK('A3', 'ถีบเมฆถอยยิง', 4, 'dash', { pct: 220, up: 20, back: true, cost: 18, cd: 3 }),
    SK('A4', 'กระสุนปูพรมเพลิง', 7, 'rain', { pct: 75, up: 7, hits: 5, reach: 290, cost: 27, cd: 4.5 }),
    SK('A5', 'ปลอกทองคืนเสียง', 10, 'buff', { stat: 'atk', pct: 22, up: 4, time: 20, cost: 26, cd: 26 }),
    SK('A6', 'หงส์เพลิงทะลวงตะวัน', 13, 'bolt', { pct: 720, up: 62, size: 4.2, cost: 50, cd: 12 }),
  ],
  shade: [
    SK('A1', 'ขนกาทาบเงา', 1, 'bolt', { pct: 75, up: 7, count: 3, size: 1.2, cost: 12, cd: 1.1 }),
    SK('A2', 'ลอดเงาสังหาร', 2, 'dash', { pct: 210, up: 20, cost: 16, cd: 2.4 }),
    SK('A3', 'โซ่เกี่ยววิญญาณ', 4, 'slash', { pct: 220, up: 20, reach: 380, pull: true, cost: 19, cd: 3 }),
    SK('A4', 'กงจักรคืนรัง', 7, 'bolt', { pct: 280, up: 25, size: 2.6, cost: 25, cd: 3.4 }),
    SK('A5', 'บานสะพรั่งโลหิต', 10, 'nova', { pct: 95, up: 9, hits: 4, reach: 300, cost: 32, cd: 6 }),
    SK('A6', 'ราตรีผ่าจันทร์ดับ', 13, 'dash', { pct: 140, up: 13, hits: 5, cost: 48, cd: 11 }),
  ],
  tiger: [
    SK('A1', 'ห่วงเขี้ยวล่า', 1, 'nova', { pct: 180, up: 17, reach: 250, cost: 13, cd: 1.5 }),
    SK('A2', 'พยัคฆ์ข้ามผา', 2, 'dash', { pct: 210, up: 20, cost: 16, cd: 2.6 }),
    SK('A3', 'กรงเล็บผ่าศิลา', 4, 'slash', { pct: 130, up: 12, hits: 2, reach: 220, cost: 18, cd: 2.4 }),
    SK('A4', 'เขาคำรามไพร', 7, 'buff', { stat: 'atk', pct: 20, up: 4, time: 22, cost: 24, cd: 26 }),
    SK('A5', 'เขี้ยวคู่ปิดทาง', 10, 'slash', { pct: 120, up: 11, hits: 4, reach: 260, cost: 30, cd: 5 }),
    SK('A6', 'ราชันพยัคฆ์สะท้านขุนเขา', 13, 'nova', { pct: 125, up: 12, hits: 6, reach: 430, cost: 50, cd: 13 }),
  ],
};
for (const k in SKILLS) SKILLS[k].push(...PASSIVES);
if (typeof module !== 'undefined') module.exports = { SKILLS };
