import re,subprocess,hashlib,pathlib,json
G=pathlib.Path('hanaso-github'); s=open('index.html').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
# polices : seulement les signes utiles
ch=set(s)|{chr(c) for c in range(0x3040,0x3100)}|{chr(c) for c in range(0x20,0x7f)}|set('、。！？ー〜「」…')
open('chars.txt','w').write(''.join(sorted(c for c in ch if c>=' ')))
ps=[subprocess.Popen(['pyftsubset',f'src-fonts/{n}.ttf','--text-file=chars.txt','--flavor=woff2','--layout-features=*',f'--output-file={G}/fonts/{o}.woff2']) for n,o in [('Regular','mplus-400'),('Medium','mplus-500'),('Bold','mplus-700'),('ExtraBold','mplus-800')]]
ps.append(subprocess.Popen(['pyftsubset','src-fonts/Lexend.ttf','--unicodes=U+0020-024F,U+2000-206F,U+20AC','--flavor=woff2',f'--output-file={G}/fonts/lexend.woff2']))
assert all(p.wait()==0 for p in ps)
faces="@font-face{font-family:Lexend;font-weight:100 900;font-display:swap;src:url(fonts/lexend.woff2) format('woff2')}\n"+''.join(f"@font-face{{font-family:'M PLUS Rounded 1c';font-weight:{w};font-display:swap;src:url(fonts/mplus-{w}.woff2) format('woff2')}}\n" for w in (400,500,700,800))
s=re.sub(r'<meta name="claude:search" content="[^"]*">','<meta name="description" content="Hanasō : apprendre le japonais oral, en français, avec une lecture facilitée.">',s)
s=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>','''<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Hanasō"><meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#FAF8F5" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#211F26" media="(prefers-color-scheme: dark)">''',s)
r('content="width=device-width,initial-scale=1"','content="width=device-width,initial-scale=1,viewport-fit=cover"')
r('<style>\n/* Couleurs','<style>\n'+faces+'/* Encoche et barre du bas de l’iPhone */\nbody{padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)}\n@media(max-width:767px){nav[aria-label=Onglets]{padding-bottom:calc(6px + env(safe-area-inset-bottom))!important}#root>div:not(.plein){padding-bottom:calc(4.6rem + env(safe-area-inset-bottom))!important}}\nbutton{-webkit-tap-highlight-color:transparent;touch-action:manipulation}\n/* Couleurs')
s=re.sub(r'https://cdn[^"]*/([^/"]+\.js)',lambda m:'vendor/'+('tailwind.js' if m.group(1)=='index.global.js' else m.group(1)),s)
r('</body>','''<script>
/* Mises à jour : au démarrage, la nouvelle version s'affiche toute seule.
   Pendant l'utilisation, un bouton la propose pour ne pas couper une leçon. */
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, had = !!sw.controller; let cache = 0, t0 = Date.now(), reg, used = false, force = false;
  addEventListener('pointerdown', e => { if (!e.target.closest('#accueil')) used = true; }, true);
  sw.addEventListener('controllerchange', () => {
    if (!had) return;
    if (force || (!used && Date.now() - t0 < 20000)) return location.reload();
    if (document.getElementById('maj')) return;
    const b = document.createElement('button'); b.id = 'maj'; b.textContent = 'Nouvelle version : toucher pour voir';
    b.style.cssText = 'position:fixed;z-index:50;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top));min-height:56px;padding:8px 16px;border:3px solid #2B2730;border-radius:16px;background:#FFD11A;color:#2B2730;font-weight:600;font-family:inherit;font-size:1.0625rem';
    b.onclick = () => location.reload(); document.body.append(b);
  });
  const check = () => reg && reg.update().catch(() => {});
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; check(); }).catch(() => {});
  /* De retour après 5 minutes : comme un nouveau démarrage, la nouvelle version s'affiche toute seule */
  document.addEventListener('visibilitychange', () => { if (document.hidden) return cache = Date.now(); if (cache && Date.now() - cache > 3e5) { used = false; t0 = Date.now(); } cache = 0; check(); });
  window.hanasoUpdate = async () => {
    if (document.getElementById('maj')) { location.reload(); return 'Je l’installe…'; }
    try { force = true; const r = await reg.update(); if (r.installing || r.waiting) { setTimeout(() => { force = false; }, 60000); return 'Nouvelle version trouvée. Je l’installe…'; } force = false; return 'Tu as déjà la dernière version.'; }
    catch { force = false; return 'Impossible de vérifier. Vérifie ta connexion internet.'; }
  };
}
</script>
</body>''')
assert 'https://' not in re.sub(r'http://www.w3.org\S*|https://www.instagram.com/|https://[\w.-]+\.workers\.dev','',s),re.findall(r'https://\S{0,60}',s)
(G/'index.html').write_text(s)
(G/'manifest.webmanifest').write_text(json.dumps({"name":"Hanasō, japonais oral","short_name":"Hanasō","description":"Apprendre le japonais oral, avec une lecture facilitée.","lang":"fr","id":"./","start_url":"./","scope":"./","display":"standalone","background_color":"#FAF8F5","theme_color":"#FAF8F5","icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},ensure_ascii=False,indent=2))
(G/'.nojekyll').write_text('')
for n in ('LICENSE','LICENCES-TIERCES.txt'): (G/n).write_text(open(n).read())
import shutil
(G/'voix').mkdir(exist_ok=True)
for p in (G/'voix').iterdir(): p.unlink()
for p in [pathlib.Path('voix/voix.json'),pathlib.Path('voix/profs.json'),*pathlib.Path('voix').glob('*.mp3')]: shutil.copy(p,G/'voix')
shutil.rmtree(G/'ecoute',ignore_errors=True); shutil.copytree('ecoute',G/'ecoute')
shutil.copytree('installer',G/'installer',dirs_exist_ok=True)   # page d'installation : jamais gardée hors ligne
if pathlib.Path('annonces.json').exists(): shutil.copy('annonces.json',G)
files=sorted(str(p.relative_to(G)) for p in G.rglob('*') if p.is_file() and p.suffix in('.html','.js','.woff2','.png','.webmanifest','.json','.mp3','.wasm') and p.name not in('sw.js','annonces.json') and not p.name.startswith('prof-') and 'installer' not in p.parts)   # voix des professeurs : téléchargées au choix
v=hashlib.sha256(b''.join((G/f).read_bytes() for f in files)).hexdigest()[:10]
(G/'sw.js').write_text(f'''/* Garde l'application sur le téléphone, pour l'ouvrir sans internet.
   La version change à chaque mise à jour des fichiers. */
const V = 'hanaso-{v}';
const FILES = {json.dumps(['./']+files,indent=2)};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(async f => {{
  /* Les sons sont lourds : si le téléphone les a déjà, on ne les télécharge pas à nouveau. */
  const old = f.endsWith('.mp3') && await caches.match(f); if (old) return c.put(f, old);
  return c.add(new Request(f, f.endsWith('.mp3') ? {{}} : {{ cache: 'reload' }}));
}}))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('hanaso-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.includes('/installer/')) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, {{ ignoreSearch: true }})).then(r => r || fetch(e.request)));
}});
/* Les rappels (voir serveur/). L'iPhone exige d'afficher un message à chaque envoi reçu. */
self.addEventListener('push', e => {{
  let m = {{}}; try {{ m = e.data.json(); }} catch {{}}
  e.waitUntil(self.registration.showNotification(m.titre || 'Hanasō', {{ body: m.texte || 'Ton chibi t’attend !', icon: 'icons/icon-192.png', lang: 'fr', tag: 'hanaso', renotify: true, data: {{ ouvre: m.ouvre || '' }} }}));
}});
self.addEventListener('notificationclick', e => {{
  e.notification.close();
  /* « ouvre » : la fenêtre à montrer. On la note dans un petit cache, que l'app lit en s'ouvrant ou en revenant. */
  const o = e.notification.data?.ouvre;
  e.waitUntil((async () => {{
    if (o) await caches.open('ouvre').then(c => c.put('ouvre', new Response(JSON.stringify({{ o, t: Date.now() }})))).catch(() => {{}});
    const l = (await self.clients.matchAll({{ type: 'window', includeUncontrolled: true }})).filter(c => !c.url.includes('/installer/'));
    if (!l.length) return self.clients.openWindow(o ? './?ouvre=' + o : './');
    l[0].postMessage({{ ouvre: o || '' }}); return l[0].focus();
  }})());
}});
''')
(G/'README.md').write_text('''# Hanasō 話そう

Une application pour apprendre le **japonais oral**, en français, avec une lecture facilitée.

## L'installer sur iPhone

1. Ouvre l'adresse du site dans **Safari**.
2. Touche **Partager**, puis **Sur l'écran d'accueil**.
3. Touche **Ajouter**.

Après la première ouverture, elle marche sans internet.

## La mettre en ligne

Dans ce dépôt : **Settings**, **Pages**, puis **Deploy from a branch**, branche `gh-pages`, dossier `/ (root)`.

## Bon à savoir

- La progression reste sur l'appareil. Si tu actives les rappels, un serveur garde une adresse technique, tes choix, ton fuseau horaire, ton dernier jour d'activité et ta série. Ni nom, ni e-mail. Le bouton « Ça m'intéresse » envoie seulement un numéro tiré au hasard.
- Les voix japonaises sont enregistrées dans l'app (VOICEVOX:冥鳴ひまり et VOICEVOX:玄野武宏). Les voix françaises aussi : Siwis (Kokoro, corpus SIWIS), Jessica et Pierre (Piper, corpus UPMC). Seule la voix choisie est téléchargée. Au micro, la voix est vérifiée sur l'appareil : elle n'est envoyée nulle part. Le modèle d'écoute (18 Mo) est téléchargé au premier usage.
- Cette branche est fabriquée par `build.sh`, dans la branche `main`. Ne la modifie pas à la main.

## Droits d'auteur

© 2026 YoannJapan. Tous droits réservés. Copie, modification et réutilisation interdites sans accord écrit : voir `LICENSE`.
Les outils et polices de tiers gardent leurs licences : voir `LICENCES-TIERCES.txt`.
''')
