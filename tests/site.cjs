/* Vérifie hanaso-site/ : affichage, sons, inscription fermée puis ouverte. */
const { chromium } = require('./sans-accueil.cjs'), http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html': 'text/html', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' }, out = process.argv[2] || 'captures'; let ouvert = false;
(async () => {
  const srv = http.createServer((q, r) => { let c = ''; if (q.method === 'POST') { q.on('data', d => c += d); return q.on('end', () => { console.log('reçu :', q.url, decodeURIComponent(c)); r.end('merci'); }); }
    const f = path.join('hanaso-site', q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { console.log('404', q.url); r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', T[path.extname(f)] || 'text/plain'); r.end(ouvert && f.endsWith('.html') ? fs.readFileSync(f, 'utf8').replace("INSCRIPTION = ''", "INSCRIPTION = '/serve/essai'") : fs.readFileSync(f)); }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
  await Promise.all([[1280, 800, 'light'], [1280, 800, 'dark'], [720, 900, 'light'], [360, 760, 'light'], [360, 760, 'dark']].map(async ([w, h, colorScheme]) => { const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('request', r => r.url().startsWith(url) || r.url().startsWith('data:') || console.log('EXTERNE', r.url()));
    await p.goto(url); await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode(); } await document.fonts.ready; }); const o = await p.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width)); if (o > 0) console.log('OVERFLOW', w, o);
    await p.screenshot({ path: `${out}/site-${w}-${colorScheme}.png`, fullPage: true }); }));
  const p = await b.newPage({ viewport: { width: 390, height: 800 } }); p.setDefaultTimeout(5000); await p.goto(url);
  const sons = fs.readdirSync('hanaso-site/sons'); console.log('sons :', JSON.stringify(await p.evaluate(async l => { const c = new AudioContext(), r = {}; for (const f of l) { const d = await c.decodeAudioData(await (await fetch('sons/' + f)).arrayBuffer()); r[f] = [+d.duration.toFixed(1), +d.getChannelData(0).reduce((a, x) => Math.max(a, x), 0).toFixed(2)]; } return r; }, sons)));
  await p.click('#mots button >> nth=1'); console.log('mot :', await p.innerText('#dit')); console.log('fermée :', await p.isVisible('#bientot'), await p.isDisabled('#envoyer'));
  ouvert = true; await p.goto(url); console.log('ouverte :', !(await p.isVisible('#bientot'))); console.log('case cochée d’avance :', await p.isChecked('#nouvelles'));
  await p.click('#envoyer'); console.log('vide refusé :', p.url() === url); await p.fill('#prenom', 'Léa'); await p.fill('#email', 'lea@example.com'); await p.check('#nouvelles'); await p.click('#envoyer'); await p.waitForURL('**/serve/essai');
  await b.close(); srv.close();
})();
