/* Garde l'application sur le téléphone, pour l'ouvrir sans internet.
   La version change à chaque mise à jour des fichiers. */
const V = 'hanaso-4ce1a1a728';
const FILES = [
  "./",
  "fonts/lexend.woff2",
  "fonts/mplus-400.woff2",
  "fonts/mplus-500.woff2",
  "fonts/mplus-700.woff2",
  "fonts/mplus-800.woff2",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "index.html",
  "manifest.webmanifest",
  "vendor/htm.umd.js",
  "vendor/lucide-react.min.js",
  "vendor/react-dom.production.min.js",
  "vendor/react.production.min.js",
  "vendor/tailwind.js"
];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('hanaso-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
