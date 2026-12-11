// الإنترنت أولاً: يجلب أحدث نسخة دائماً، ويستخدم النسخة المحفوظة فقط عند انقطاع الإنترنت.
const CACHE = 'family-tasks-v11';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'reminders.js', 'weekly.js', 'facts.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const sameOrigin = new URL(req.url).origin === location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(sameOrigin ? new Request(req, { cache: 'no-cache' }) : req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    } catch (err) {
      const cached = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await cache.match('index.html'));
      if (cached) return cached;
      throw err;
    }
  })());
});

// ================= إشعارات التذكير (تصل من GitHub Actions) =================
function readState() {
  return new Promise(resolve => {
    const r = indexedDB.open('family-tasks', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => resolve(null);
    r.onsuccess = () => {
      try {
        const q = r.result.transaction('kv').objectStore('kv').get('state');
        q.onsuccess = () => resolve(q.result || null); q.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    };
  });
}
const pad2 = n => String(n).padStart(2, '0');
const toMin = t => { const [a, b] = String(t || '0:0').split(':').map(Number); return (a || 0) * 60 + (b || 0); };
function pendingNames(S) {
  const st = S.settings || {}, o = toMin(st.openTime || '19:00'), e = toMin(st.endTime || '03:00');
  const d = new Date(Date.now() - (e < o ? e : 0) * 60e3);
  const date = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()), wd = d.getDay();
  return (S.members || []).filter(m =>
    (S.tasks || []).some(t => t.active && t.assignees.includes(m.id) && t.days.includes(wd) && t.answers.length) &&
    S.records?.[date]?.[m.id]?.status !== 'done').map(m => m.name);
}
const joinNames = l => l.length <= 1 ? (l[0] || '') : l.slice(0, -1).join('، ') + ' و' + l[l.length - 1];

async function quietNotification() {
  // Chrome يشترط إظهار إشعار لكل رسالة؛ نظهره بصمت ونغلقه فوراً
  await self.registration.showNotification('حساب اليوم', { tag: 'reminder-quiet', silent: true });
  (await self.registration.getNotifications({ tag: 'reminder-quiet' })).forEach(n => n.close());
}

self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) { /* */ }
  e.waitUntil((async () => {
    const S = await readState();
    const i = data.i || 0, total = data.total || 1, last = total > 1 && i === total - 1;
    if (data.test) {
      return self.registration.showNotification('🔔 تجربة ناجحة', { body: 'إشعارات حساب اليوم تعمل حتى والبرنامج مغلق', tag: 'reminder', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'ar', dir: 'rtl' });
    }
    if (!S || S.settings?.remindersOn === false) return quietNotification();
    // البرنامج ظاهر على الشاشة: التذكير داخله يكفي
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.some(w => w.visibilityState === 'visible')) return quietNotification();
    const names = pendingNames(S);
    if (i > 0 && !names.length) return quietNotification();
    const title = i === 0 ? 'حان وقت حساب اليوم 🌙' : (last ? '⏰ تذكير أخير' : '⏰ تذكير');
    const body = i === 0 ? 'كل واحد يدخل على اسمه ويعبّئ حسابه' : 'لم يعبّئ حسابه بعد: ' + joinNames(names);
    return self.registration.showNotification(title, {
      body, tag: 'reminder', renotify: true, requireInteraction: true, vibrate: [300, 150, 300],
      icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', lang: 'ar', dir: 'rtl',
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (wins.length) return wins[0].focus();
    return self.clients.openWindow('./');
  })());
});
