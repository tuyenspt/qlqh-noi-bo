/* Service worker: (1) lưu giao diện để mở nhanh/ngoại tuyến; (2) nhận thông báo đẩy từ máy chủ.
   Không lưu dữ liệu API trong bộ nhớ đệm. */
importScripts('config.js');
const VERSION = 'qlqh-shell-v3';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'config.js', 'theme.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'logo-256.png', 'badge-96.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      // API Apps Script và trang ngoài: đi thẳng ra mạng

  // Trang chính: ưu tiên mạng, lỗi thì dùng bản đã lưu
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => {
      const copy = r.clone(); caches.open(VERSION).then((c) => c.put('index.html', copy)); return r;
    }).catch(() => caches.match('index.html')));
    return;
  }
  // Tệp tĩnh: dùng bản lưu ngay, đồng thời cập nhật ngầm
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((r) => {
        if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return r;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

/* ---------------- thông báo đẩy ---------------- */
/* Mã đăng nhập được trang chép vào IndexedDB để service worker đọc khi có thông báo. */
function idb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('qlqh', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
function kvGet(k) {
  return idb().then((db) => new Promise((ok) => {
    const q = db.transaction('kv').objectStore('kv').get(k);
    q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined);
  })).catch(() => undefined);
}
function kvSet(k, v) {
  return idb().then((db) => new Promise((ok) => {
    const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k);
    t.oncomplete = () => ok(); t.onerror = () => ok();
  })).catch(() => undefined);
}

const GENERIC = { title: 'Cổng nội bộ Vụ QLQH', body: 'Có cập nhật về văn bản. Mở ứng dụng để xem.', url: './?tab=docs', tag: 'qlqh-daily' };

async function fetchMessage() {
  const cfg = self.APP_CONFIG || {};
  const sess = await kvGet('session');
  if (!cfg.API_URL || !sess || !sess.token || (sess.exp && sess.exp < Date.now())) return GENERIC;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
    const r = await fetch(cfg.API_URL, {
      method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'notify', token: sess.token }), signal: ctl.signal
    });
    clearTimeout(t);
    const j = await r.json();
    if (j && j.renewed) await kvSet('session', { token: j.renewed.token, exp: j.renewed.exp });
    if (j && j.ok && j.title) return { title: j.title, body: j.body || '', url: j.url || './?tab=docs', tag: j.tag || 'qlqh-daily' };
  } catch (e) { /* mất mạng: dùng nội dung chung */ }
  return GENERIC;
}

self.addEventListener('push', (e) => {
  e.waitUntil(fetchMessage().then((m) => self.registration.showNotification(m.title, {
    body: m.body, icon: 'icon-192.png', badge: 'badge-96.png', tag: m.tag, renotify: true,
    data: { url: m.url }, lang: 'vi'
  })));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) {
        return c.focus().then(() => c.postMessage({ type: 'navigate', url: target }));
      }
    }
    return self.clients.openWindow(target);
  }));
});

/* Khi trình duyệt tự đổi địa chỉ nhận thông báo, báo cho trang đăng ký lại */
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil(self.clients.matchAll({ includeUncontrolled: true }).then((list) => list.forEach((c) => c.postMessage({ type: 'resubscribe' }))));
});
