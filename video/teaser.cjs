/* Fabrique le teaser vertical sans paroles (1080 x 1920, 15 s) : ./build.sh, python video/teaser-musique.py, puis
   node video/teaser.cjs <dossier des captures> <dossier de travail> [temps,temps… pour des essais, ou « monter » pour refaire seulement le montage]
   BIENTOT=1 devant la commande : la version « Ça arrive bientôt » ; SUIVRE=1 : la même, puis « Suis l’aventure » (18,3 s, musique : teaser-musique.py suivre)
   PHOTO=<image carrée> met un portrait à la fin ; SORTIE=<vidéo> choisit où l'écrire (hors du dépôt, qui est public) */
const { chromium } = require('../tests/sans-accueil.cjs'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const I = path.resolve(process.argv[2]), O = process.argv[3], monter = process.argv[4] === 'monter', essais = monter ? null : process.argv[4]?.split(',').map(Number), IPS = 30, FIN = process.env.SUIVRE ? 'suivre' : process.env.BIENTOT ? 'bientot' : '', D = FIN === 'suivre' ? 55 / 3 : 15, F = process.env.SORTIE || `video/hanaso-teaser-${FIN || '15s'}.mp4`; fs.mkdirSync(O, { recursive: true });
(async () => { if (monter) return montage(); const b = await chromium.launch(), a = await b.newPage(); await a.goto(`file://${process.cwd()}/hanaso-github/index.html`); await a.waitForSelector('main h1');
  const dess = await a.evaluate(async () => { const rendu = async e => { const d = document.createElement('div'); document.body.append(d); const r = ReactDOM.createRoot(d); r.render(e); await new Promise(f => setTimeout(f, 60)); const s = d.querySelector('svg'); s.removeAttribute('class'); s.style.cssText = 'width:100%;height:auto;display:block'; const h = d.innerHTML; r.unmount(); return h; };
    const c = x => rendu(html`<${Chibi} c=${{ ...CH0, ...x }} pose="bras" joy cls="x"/>`), chibis = []; for (const x of [{ tenue: 'kimono' }, { extra: 'renard', tenue: 'happi' }, { tenue: 'ninja' }, { extra: 'kabuto' }]) chibis.push(await c(x));
    return { chibis, fuji: await rendu(html`<svg viewBox="0 0 1200 360">${SCN.parcours()}</svg>`), vagues: await rendu(html`<${Foot}/>`) }; });
  if (process.env.PHOTO) dess.photo = 'data:image/jpeg;base64,' + fs.readFileSync(process.env.PHOTO, 'base64');
  let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.log('ERR', e.message)); await p.route('**/video/I/*', r => r.fulfill({ path: path.join(I, path.basename(r.request().url())) })); await p.goto(`file://${process.cwd()}/video/teaser.html${FIN && '?' + FIN}`); await p.evaluate(d => pret(d), dess);
    while (i < (essais ? essais.length : IPS * D)) { const n = i++; await p.evaluate(t => image(t), essais ? essais[n] : n / IPS); await p.screenshot({ path: `${O}/${essais ? 'e' : 'i'}${String(n).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); } }));
  await b.close(); console.log('images', i); if (!essais) montage();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
function montage() {
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', IPS, '-i', `${O}/i%04d.jpg`, '-i', FIN === 'suivre' ? 'video/sons/teaser-suivre.wav' : 'video/sons/teaser.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000', '-t', D, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', F], { stdio: 'inherit' }); console.log('Prêt : ' + F);
}
