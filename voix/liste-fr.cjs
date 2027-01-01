/* Dresse la liste de tout ce que l'app lit en français (bouton oreille et encouragements). */
const { chromium } = require('playwright'), fs = require('fs');
const map = { 'react.production': 'react/umd/react.production.min.js', 'react-dom': 'react-dom/umd/react-dom.production.min.js', lucide: 'lucide-react/dist/umd/lucide-react.min.js', 'htm.umd': 'htm/dist/htm.umd.js', '@tailwindcss': '@tailwindcss/browser/dist/index.global.js' };
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.route(/cdnjs|jsdelivr/, r => { const k = Object.keys(map).find(k => r.request().url().includes(k)); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('node_modules/' + map[k]) }); });
  await p.route(/fonts\.g/, r => r.abort());
  await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForSelector('main h1');
  const s = fs.readFileSync('index.html', 'utf8');
  /* phrases écrites dans les pages : t="…", t=${x ? '…' : '…'}, et le texte des bandeaux */
  const src = [...s.matchAll(/<\$\{Fr(?:Btn)?\} t=("[^"]*"|\$\{[^}]*\})/g)].flatMap(m => m[1].match(/"[^"]*"|'[^']*'/g) || []).map(x => x.slice(1, -1)).concat([...s.matchAll(/<\$\{Head\}[^>]*?(?:\$\{[^}]*\})?[^>]*>([^<$]+)<\/\/>/g)].map(m => m[1]));
  const out = await p.evaluate(src => {
    const all = new Set(), add = (t, part) => t && frParts(t, part).forEach(x => x[1] === 'fr' && all.add(x[0]));
    src.filter(t => t.length > 1).forEach(t => add(t));
    ['Inconnus, travail, commerces, personnes plus âgées. Dans le doute, choisis le poli.', 'Amis, famille, enfants. Attends que l’autre commence, ou demande.'].forEach(t => add(t));
    for (const l of LESSONS) { l.why.forEach(t => add(t, 1)); add(l.oral, 1); add(l.casual.fr); l.ex.forEach(x => add(x.fr)); l.words.forEach(w => { add(w[2]); add(w[3]); }); l.dia.forEach(d => add(d[1].fr)); }
    for (const c of SCENES) { add(c.sub); for (const t of c.turns) { add(t.q.fr); add(t.alt[2]); if (t.build) add(t.build.fr); add(t.note, 1); (t.opts || []).forEach(o => { add(o[2]); add(o[4], 1); add('« ' + o[2] + ' ». ' + o[4]); }); } }
    Object.values(MOTS).flat().forEach(m => { add(m[2]); add(m[3]); add(m[4]); });
    EXPR.forEach(e => { add(e[2]); add(e[3]); }); REG.forEach(r => add(r[5])); KANJI.forEach(k => { add(k[3]); add(k[6]); });
    [...HIRA, ...KATA].flat().forEach(r => r && add(r.split('/').slice(2).join('/')));
    for (const b of BASES) for (const x of b.p) { [x.q, x.bien, ...(x.t || []), ...(x.o || []), ...(x.mot || []).map(m => m[2]), x.l?.fr, x.blocs?.fr].forEach(v => v && add(v, 1)); }
    [BETA, ...Object.values(BASE), ...LESSONS.map(l => BUTS[l.id])].forEach(v => add(v));
    Object.values(JEU).forEach(v => add(v)); THEMES.forEach(t => t.m.forEach(m => { add(m[2]); add(m[3]); }));
    Object.values(DICO).forEach(d => add(d[1])); [...NEWS.neuf, ...NEWS.maj, NEWS.tous, ...AIDE.map(a => a[2]), ...Object.values(MIC), ...Object.values(AVIS), ...Object.values(TEST), ...Object.values(NOUVS).flatMap(n => [n.intro, ...n.l.map(x => x[1])]), HUMEUR.q[2], HUMEUR.aide, ...Object.values(SERIE), PRIX.t, PRIX.k, PRIX.but, ...CADEAUX.flatMap(x => [x.t, x.d, x.but]), ...HUMEUR.l.flatMap(x => [x[2], x[6]])].forEach(x => add(x));
    PAIRS.forEach(q => { add(q.tip); q.k.forEach(k => add(k[3])); }); Object.values(CHEERS).flat().forEach(c => all.add(c[2]));
    return [...all];
  }, src);
  /* les anciens textes gardent leur numéro : seuls les nouveaux sont à fabriquer */
  try { const old = JSON.parse(fs.readFileSync('voix/profs.json', 'utf8')).textes; out.splice(0, out.length, ...new Set([...old, ...out])); } catch {}
  if (process.argv[3]) { const vu = [...new Set(fs.readFileSync(process.argv[3], 'utf8').split('\n').filter(x => x.startsWith('VU ')).map(x => x.slice(3)))]; const miss = await p.evaluate(([vu, out]) => vu.flatMap(v => frParts(v.replace('@@', ''), v.endsWith('@@')).filter(x => x[1] === 'fr' && !out.includes(x[0])).map(x => x[0])), [vu, out]); console.log('vus à l’écran :', vu.length, '| absents de la liste :', JSON.stringify(miss)); }
  fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1)); await b.close(); console.log(out.length, 'textes,', out.join('').length, 'lettres');
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
