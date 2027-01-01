/* Dresse la liste de tout ce que l'app dit en japonais : texte, lecture attendue, blocs, personnage. */
const { chromium } = require('playwright'), fs = require('fs');
const map = { 'react.production': 'react/umd/react.production.min.js', 'react-dom': 'react-dom/umd/react-dom.production.min.js', lucide: 'lucide-react/dist/umd/lucide-react.min.js', 'htm.umd': 'htm/dist/htm.umd.js', '@tailwindcss': '@tailwindcss/browser/dist/index.global.js' };
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.route(/cdnjs|jsdelivr/, r => { const k = Object.keys(map).find(k => r.request().url().includes(k)); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('node_modules/' + map[k]) }); });
  await p.route(/fonts\.g/, r => r.abort());
  await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForSelector('main h1');
  const src = [...fs.readFileSync('index.html', 'utf8').matchAll(/<\$\{(?:Fr|FrBtn)\} t=("[^"]*"|\$\{[^}]*\})/g)].flatMap(m => m[1].match(/"[^"]*"|'[^']*'/g) || []).map(x => x.slice(1, -1));
  const out = await p.evaluate(src => {
    const all = {}, add = (t, r, who = 'Yumi') => { if (!t) return; if (!all[t]) all[t] = { t, r: r || null, who, k: LINES[t] ? LINES[t].map(x => x.c === 'p' && SAYP[x.j] || reading(x.j)) : null }; else if (r && !all[t].r) all[t].r = r; };
    const j = (x, who) => add(plain(x), reading(x), who), line = (l, who) => { add(text(l), l.t.map(t => t.c === 'p' && SAYP[t.j] || reading(t.j)).join(''), who); };
    /* dialogues d'abord : chacun garde sa voix */
    for (const s of SCENES) { const me = s.who === 'Ken' ? 'Yumi' : 'Ken'; for (const t of s.turns) { line(t.q, s.who); if (t.build) line(t.build, me); (t.opts || []).forEach(o => j(o[0], me)); j(t.alt[0], me); if (t.extra) [].concat(t.extra).forEach(x => typeof x === 'string' && !x.includes('/') && j(x, me)); } }
    const walk = (x, k) => { if (!x) return; if (Array.isArray(x)) return x.forEach(v => walk(v, k)); if (typeof x === 'object') { if (x.t && x.fr !== undefined) { line(x, k); x.t.forEach(t => add(t.c === 'p' && SAYP[t.j] || plain(t.j), t.c === 'p' && SAYP[t.j] || reading(t.j))); return walk(x.fr); } return Object.values(x).forEach(v => walk(v, k)); }
      if (typeof x !== 'string') return; if (/[ぁ-ヶ一-龯]/.test(x)) { if (!/[a-zà-ÿ|]/i.test(x.replace(/\[[^\]]*\]/g, ''))) j(x); if (/[\[|]/.test(x)) return; frParts(x).concat(frParts(x, 1)).filter(y => y[1] === 'ja').forEach(y => add(y[0])); } };
    LESSONS.forEach(l => l.dia.forEach(d => line(d[1], d[0] === 'Yumi' ? 'Yumi' : 'Ken')));
    for (const b of BASES) for (const x of b.p) { [x.bien, ...(x.t || [])].forEach(v => v && frParts(v, 1).filter(y => y[1] === 'ja').forEach(y => add(y[0]))); (x.mot || []).forEach(m => m[0].length > 1 && add(plain(m[0]), reading(m[0]))); if (x.l) line(x.l); if (x.blocs) line(x.blocs); }
    [LESSONS, SCENES, EXPR, REG, KANJI, CHEERS].forEach(x => walk(x)); THEMES.forEach(t => t.m.forEach(m => add(plain(m[0]), reading(m[0])))); src.forEach(x => walk(x));
    for (const r of [...HIRA, ...KATA].flat()) if (r) { const [c, , tip] = r.split('/'); add(toKata(c).replace('ヲ', 'オ')); frParts(tip || '').filter(y => y[1] === 'ja').forEach(y => add(y[0])); }
    PAIRS.forEach(q => { walk(q.tip); q.k.forEach(k => { add(toKata(k[0])); walk(k[3]); }); });
    [...VOICED, ...YOON].flatMap(r => r.split(' ')).forEach(x => add(toKata(x.split('/')[0])));
    add('こんにちは'); [PRIX.j, [NOUVS.fete.j[0].replace('|', ''), NOUVS.fete.j[1]], HUMEUR.q, ...HUMEUR.l].forEach(h => j(h[0])); return Object.values(all);
  }, src);
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); await b.close();
  console.log(out.length, 'textes,', out.filter(x => x.who === 'Ken').length, 'pour Ken,', out.filter(x => /[一-龯]/.test(x.t) && !x.r).map(x => x.t).join(' '));
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
