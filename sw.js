'use strict';
// เก็บภาพเกมไว้ในเครื่องผู้เล่น เปิดครั้งต่อไปไม่ต้องโหลดจากเน็ต
// ภาพ: ใช้ของในเครื่องก่อน ชื่อไฟล์มีรหัสเนื้อหา (?h=) ภาพเปลี่ยนเมื่อไรได้ของใหม่เอง
// โค้ด: ถามเซิร์ฟเวอร์ก่อนเสมอ เน็ตหลุดค่อยใช้ของในเครื่อง
const ART = 'hokwithi-assets', CODE = 'hokwithi-code';
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/assets/')) {
    u.searchParams.delete('retry');
    e.respondWith((async () => {
      const c = await caches.open(ART), hit = await c.match(u.href);
      if (hit) return hit;
      const r = await fetch(u.href);
      if (r.status === 200) e.waitUntil(c.put(u.href, r.clone()).catch(() => {}));
      return r;
    })());
  } else {
    e.respondWith((async () => {
      const c = await caches.open(CODE);
      try {
        const r = await fetch(u.href, { cache: 'no-cache' });
        if (r.status === 200) e.waitUntil(c.put(u.href, r.clone()).catch(() => {}));
        return r;
      } catch (err) { const hit = await c.match(u.href); if (hit) return hit; throw err; }
    })());
  }
});
