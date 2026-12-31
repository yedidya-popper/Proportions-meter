// בכל שינוי באחד הקבצים יש להעלות את מספר הגרסה (v1 -> v2)
const PREFIX = 'mad-yachas-';
const CACHE = PREFIX + 'v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map(async url => {
      // 'reload' עוקף את מטמון ה-HTTP, כדי לא לשמור קובץ ישן
      let res = await fetch(url, { cache: 'reload' });
      if (!res.ok) throw new Error(url + ' ' + res.status);
      // דפדפן לא מקבל תשובה שעברה הפניה (redirect) עבור טעינת דף
      if (res.redirected) res = new Response(res.body, { status: res.status, headers: res.headers });
      await cache.put(url, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // מוחקים רק מטמונים של האפליקציה הזו
    await Promise.all(keys
      .filter(k => k.startsWith(PREFIX) && k !== CACHE)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Cache-First: קודם מהמטמון, ורק אם אין - מהרשת
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch (err) {
      if (request.mode === 'navigate') return cache.match('./index.html');
      throw err;
    }
  })());
});
