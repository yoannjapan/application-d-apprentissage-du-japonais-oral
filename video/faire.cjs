/* Fabrique la vidéo verticale (1080 x 1920, 30 s) : node video/faire.cjs [dossier de travail] [temps,temps… pour des essais, ou -] [dossier de la voix] [vidéo]
   Avant : ./build.sh, node site/faire.cjs, python video/voix.py (musique), python video/voix2.py (voix) */
const { chromium } = require('playwright'), fs = require('fs'), { execFileSync } = require('child_process');
const O = process.argv[2] || 'captures/video', IPS = 30, D = 30, VX = process.argv[4] || 'video/sons', F = process.argv[5] || 'video/hanaso-30s.mp4', TEMPS = JSON.parse(fs.readFileSync(VX + '/temps.json')); fs.mkdirSync(O, { recursive: true });
const s = fs.readFileSync('hanaso-site/index.html', 'utf8'), svg = a => { const i = s.indexOf(a), j = s.indexOf('<svg', i); return s.slice(j, s.indexOf('</svg>', j) + 6); };
const faces = JSON.parse(s.match(/const FACES = (\{.*\});/)[1]), DES = { fuji: svg('<section class="hero">'), vagues: svg('id="inscription"'), chibi: svg('<div class="stack side">'), ...faces };
(async () => {
  const b = await chromium.launch(), essais = process.argv[3] && process.argv[3] !== '-' && process.argv[3].split(',').map(Number), t0 = Date.now(); let i = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage(); p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto(`file://${process.cwd()}/video/scene.html`); await p.evaluate(([d, b]) => pret(d, b), [DES, TEMPS]);
    while (i < (essais ? essais.length : IPS * D)) { const n = i++; await p.evaluate(t => image(t), essais ? essais[n] : n / IPS); await p.screenshot({ path: `${O}/${essais ? 'e' : 'i'}${String(n).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); } }));
  await b.close(); console.log('images', i, Math.round((Date.now() - t0) / 1000) + ' s'); if (essais) return;
  /* son : [fichier, départ en secondes, volume] */
  const A = [...[.6, 5, 13.1, 17.7, 22.5, 26.4].map((t, k) => [`${VX}/v${k}.wav`, t, 1.15]), ['hanaso-site/sons/phrase.mp3', 8.7, 1], ['hanaso-site/sons/mot2.mp3', 10.6, 1], ['video/sons/musique.wav', 0, .2]];
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', IPS, '-i', `${O}/i%04d.jpg`, ...A.flatMap(a => ['-i', a[0]]), '-filter_complex', A.map((a, k) => `[${k + 1}:a]aresample=48000,volume=${a[2]},adelay=${a[1] * 1000}:all=1[a${k}]`).join(';') + ';' + A.map((_, k) => `[a${k}]`).join('') + `amix=inputs=${A.length}:normalize=0:duration=longest,loudnorm=I=-15:TP=-1.5:LRA=9,aresample=48000,atrim=0:${D}[a]`, '-map', '0:v', '-map', '[a]', '-t', D, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-movflags', '+faststart', F], { stdio: 'inherit' });
  console.log('Prêt : ' + F);
})();
