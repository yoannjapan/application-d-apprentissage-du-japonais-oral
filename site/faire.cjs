/* Fabrique le site de présentation dans hanaso-site/ : dessins, captures et sons viennent de l'app.
   Lancer ./build.sh avant, puis : node site/faire.cjs   (il faut ffmpeg) */
const { chromium } = require('playwright'), fs = require('fs'), { execFileSync } = require('child_process');
const O = 'hanaso-site', A = 'hanaso-github';
for (const d of ['images', 'polices', 'sons']) fs.mkdirSync(`${O}/${d}`, { recursive: true });
/* sons découpés dans les fichiers de l'app */
const cut = (f, at, n, o) => { const h = fs.openSync(f, 'r'), b = Buffer.alloc(n); fs.readSync(h, b, 0, n, at); fs.closeSync(h); fs.writeFileSync(`${O}/sons/${o}.mp3`, b); };
const V = JSON.parse(fs.readFileSync('voix/voix.json')), P = JSON.parse(fs.readFileSync('voix/profs.json'));
const ja = (t, o, lent) => { const x = V.t[t]; if (!x) throw Error('son absent : ' + t); cut('voix/' + V.f, x[0] + (lent ? x[1] : 0), lent ? x[2] : x[1], o); };
ja('海に行きたいです。', 'phrase'); ja('海に行きたいです。', 'phrase-lent', true); ['海', 'に', '行きたいです'].forEach((t, i) => ja(V.t[t] ? t : t + '。', 'mot' + i));
ja('すみません。ここ、いいですか。', 'yumi'); ja('ねえ、週末、ひま？', 'ken');
for (const p of ['siwis', 'jessica', 'pierre']) cut('voix/' + P.essai, ...P[p].e, p);
for (const f of ['lexend', 'mplus-500', 'mplus-800']) fs.copyFileSync(`${A}/fonts/${f}.woff2`, `${O}/polices/${f}.woff2`);
for (const f of ['OFL-Lexend.txt', 'OFL-MPLUSRounded1c.txt']) fs.copyFileSync(`${A}/fonts/${f}`, `${O}/polices/${f}`);
fs.copyFileSync(`${A}/icons/icon-192.png`, `${O}/images/icone.png`); fs.copyFileSync('LICENSE', `${O}/LICENSE`); fs.writeFileSync(`${O}/.nojekyll`, '');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 750 }, deviceScaleFactor: 2, colorScheme: 'light' }); p.setDefaultTimeout(8000);
  await p.addInitScript(() => { try { localStorage['hanaso-v1'] = JSON.stringify({ prof: 'tel', news: 'vu', cheer: false }); } catch {} });
  await p.goto(`file://${process.cwd()}/${A}/index.html`); await p.waitForSelector('main h1'); await p.waitForTimeout(700);
  await p.evaluate(() => { set({ news: NEWS.id, cheer: false }); });
  const svg = await p.evaluate(() => { const S = C => { const d = document.createElement('div'); ReactDOM.createRoot(d).render(C); return new Promise(r => setTimeout(() => r(d.innerHTML.replace(/ class="(?!jp)[^"]*"/g, '')), 60)); };
    return Promise.all([S(html`<${Scenery} k="parcours"/>`), S(html`<${Foot}/>`), S(html`<${Chibi} c=${CH0} pose="bras" joy/>`), S(html`<${Face} who="Yumi"/>`), S(html`<${Face} who="Ken"/>`), ...PROFS.map(x => S(html`<${Chibi} c=${x.c || CH0}/>`))]); });
  const [fuji, vagues, chibi, yumi, ken, siwis, jessica, pierre] = svg, F = { yumi, ken, siwis, jessica, pierre };
  let s = fs.readFileSync('site/modele.html', 'utf8');
  for (const [a, x] of [['<!--FUJI-->', fuji], ['<!--VAGUES-->', vagues], ['<!--CHIBI-->', chibi], ['/*FACES*/{}', JSON.stringify(F).replace(/<\//g, '<\\/')]]) { if (s.split(a).length !== 2 || !x) throw Error(a); s = s.replace(a, () => x); }
  fs.writeFileSync(`${O}/index.html`, s);
  const cap = async (n, ui, sel) => { await p.evaluate(ui); await p.waitForTimeout(400); await p.locator(sel).first().evaluate(e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 80)); await p.waitForTimeout(200); await p.screenshot({ path: `${O}/images/${n}.png` }); };
  await cap('parcours', () => set({ tab: 'parcours', focus: false, ui: { lesson: 0, step: 2, run: true } }), 'main b.text-mute');
  await cap('parler', () => set({ tab: 'parler', focus: true, ui: { scene: 'c1', t_c1: 4, ok_c1: 0 } }), 'main');
  await cap('lire', () => set({ tab: 'lire', focus: false, ui: {} }), 'main');
  await b.close(); for (const n of ['parcours', 'parler', 'lire']) execFileSync('convert', [`${O}/images/${n}.png`, '-colors', '200', `PNG8:${O}/images/${n}.png`]);
  console.log('Prêt : ' + O + '/');
})();
