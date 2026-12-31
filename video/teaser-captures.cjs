/* Photos de l'app pour le teaser : node video/teaser-captures.cjs <dossier> */
const { chromium } = require('../tests/sans-accueil.cjs'), O = process.argv[2];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); p.on('pageerror', e => console.log('ERR', e.message)); p.setDefaultTimeout(6000);
  await p.addInitScript(() => { localStorage['hanaso-v1'] = JSON.stringify({ prof: 'siwis', cheer: false, streak: 7, best: 7, done: { l1: '2026-12-20', l2: '2026-12-22', l3: '2026-12-24', l4: '2026-12-28' }, prix: 'kimono', cadeaux: ['renard', 'ninja', 'kabuto'] }); });
  await p.goto('file://' + process.cwd() + '/hanaso-github/index.html'); await p.waitForSelector('main h1'); await p.evaluate(() => set({ last: day(), humeur: day(), vu: NOUV.id, news: NEWS.id })); await p.waitForTimeout(300); await p.screenshot({ path: O + '/accueil.png' });
  for (const s of [0, 1, 2]) { await p.evaluate(s => set({ ui: { lesson: 1, step: s, part: 0, run: true } }), s); await p.waitForTimeout(250); await p.screenshot({ path: `${O}/lecon${s}.png` }); }
  for (const t of ['parler', 'ecouter', 'lire']) { await p.evaluate(t => { set({ tab: t, ui: {} }); scrollTo(0, 0); }, t); await p.waitForTimeout(250); await p.screenshot({ path: `${O}/${t}.png` }); }
  await b.close(); })().catch(e => { console.log(e.message); process.exit(1); });
