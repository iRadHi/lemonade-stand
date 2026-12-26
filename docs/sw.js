// שומר את המשחק במכשיר כדי שיעבוד בלי אינטרנט. הגרסה ורשימת הקבצים מתמלאות בבנייה (vite.config.js)
const PREFIX = 'lemonade-stand-', CACHE = PREFIX + '45dea500f3', FILES = ["./","icon-180.png","icon-192.png","icon-512.png","manifest.webmanifest","assets/index-Bg3-Kulg.js","assets/index-CLeutOK6.css","assets/rubik-hebrew-wght-normal-BIkpbuMU.woff2","assets/rubik-latin-wght-normal-CnQIisVs.woff2"];
// reload: עוקף עותק ישן שהדפדפן שמר בעצמו
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// מוחקים רק גרסאות ישנות של המשחק הזה. באותה כתובת יש עוד אתרים
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// הדף עצמו: קודם מהרשת, כדי לקבל עדכונים. אם אין רשת או שהיא איטית, מהמכשיר
async function page(req) {
  const saved = await (await caches.open(CACHE)).match('./', { ignoreVary: true });
  const net = fetch(req).then(r => (r.ok ? r : saved || r));
  if (!saved) return net;
  return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(() => r(saved), 3000))]);
}
async function file(req) {
  const c = await caches.open(CACHE), hit = await c.match(req, { ignoreVary: true }); if (hit) return hit;
  const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
}
self.addEventListener('fetch', e => {
  const { request: req } = e;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith(req.mode === 'navigate' ? page(req) : file(req));
});
