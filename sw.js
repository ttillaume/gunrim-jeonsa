// 앱으로 설치했을 때 인터넷이 없어도 켜지게 합니다. 인터넷이 되면 늘 새 파일을 먼저 받습니다.
const NAME = 'gunrim-3';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  ...['data', 'maps', 'world', 'duel', 'blade', 'guns', 'drawings', 'art', 'audio', 'render', 'main'].map(n => `src/${n}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
// 같은 주소(github.io)의 다른 사이트 저장분은 건드리지 않고, 이 게임의 옛 저장분만 지웁니다.
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('gunrim-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !/^https?:/.test(e.request.url)) return;
  const mine = e.request.url.startsWith(self.location.origin); // 내 파일은 브라우저가 기억해 둔 옛것을 쓰지 않고 새것인지 늘 확인한다
  if (e.request.url.includes('version.json')) return;
  e.respondWith(fetch(e.request, mine ? { cache: 'no-cache' } : undefined)
    .then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(e.request, k))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
