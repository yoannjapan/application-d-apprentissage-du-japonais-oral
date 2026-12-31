/* Garde l'application sur le téléphone, pour l'ouvrir sans internet.
   La version change à chaque mise à jour des fichiers. */
const V = 'hanaso-2cbab14231';
const FILES = [
  "./",
  "ecoute/oreille.js",
  "ecoute/relaxed/chibi_asr.js",
  "ecoute/relaxed/chibi_asr_bg.wasm",
  "ecoute/simd/chibi_asr.js",
  "ecoute/simd/chibi_asr_bg.wasm",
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
  "vendor/tailwind.js",
  "voix/depart.mp3",
  "voix/essai-60ca601699.mp3",
  "voix/profs.json",
  "voix/voix-b2d1d07c5f.mp3",
  "voix/voix.json"
];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(async f => {
  /* Les sons sont lourds : si le téléphone les a déjà, on ne les télécharge pas à nouveau. */
  const old = f.endsWith('.mp3') && await caches.match(f); if (old) return c.put(f, old);
  return c.add(new Request(f, f.endsWith('.mp3') ? {} : { cache: 'reload' }));
}))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('hanaso-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.includes('/installer/')) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
/* Les rappels (voir serveur/). L'iPhone exige d'afficher un message à chaque envoi reçu. */
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(m.titre || 'Hanasō', { body: m.texte || 'Ton chibi t’attend !', icon: 'icons/icon-192.png', lang: 'fr', tag: 'hanaso', renotify: true, data: { ouvre: m.ouvre || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  /* « ouvre » : la fenêtre à montrer. On la note dans un petit cache, que l'app lit en s'ouvrant ou en revenant. */
  const o = e.notification.data?.ouvre;
  e.waitUntil((async () => {
    if (o) await caches.open('ouvre').then(c => c.put('ouvre', new Response(JSON.stringify({ o, t: Date.now() })))).catch(() => {});
    const l = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => !c.url.includes('/installer/'));
    if (!l.length) return self.clients.openWindow(o ? './?ouvre=' + o : './');
    l[0].postMessage({ ouvre: o || '' }); return l[0].focus();
  })());
});
