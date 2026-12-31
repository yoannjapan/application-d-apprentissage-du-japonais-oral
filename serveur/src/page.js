/* La page privée des chiffres : /chiffres. Elle ne contient aucun chiffre : ils arrivent seulement avec le bon code. */
export const CSP = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
export const PAGE = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Hanasō : mes chiffres</title><style>
:root{color-scheme:light dark;--f:#FAF8F4;--c:#fff;--t:#2B2730;--g:#625C6B;--l:#DDD6CA}@media(prefers-color-scheme:dark){:root{--f:#1E1C23;--c:#2B2830;--t:#F2EEE6;--g:#B7B0C0;--l:#4A4552}}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--t);font:1.125rem/1.6 system-ui,sans-serif}main{max-width:34rem;margin:auto;padding:1.5rem 1rem 3rem}h1{font-size:1.75rem;line-height:1.2;margin:0 0 1rem}h2{font-size:1.25rem;margin:2rem 0 .75rem}p{margin:.5rem 0}[hidden]{display:none!important}
input,button{font:inherit;min-height:3.5rem;border-radius:1rem;border:3px solid var(--t);padding:.5rem 1rem;width:100%}input{background:var(--c);color:var(--t);margin:.25rem 0 1rem}button{background:#FFD11A;color:#2B2730;border-color:#2B2730;font-weight:700;cursor:pointer}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.75rem}.k{background:var(--c);border:2px solid var(--l);border-radius:1.25rem;padding:1rem}.k b{display:block;font-size:2.25rem;line-height:1.1}.k span{color:var(--g)}ul{list-style:none;margin:0;padding:0}li{display:flex;justify-content:space-between;gap:1rem;padding:.6rem 0;border-bottom:1px solid var(--l)}.n{color:var(--g)}</style></head><body><main><h1>Mes chiffres</h1>
<form id="f"><input type="text" name="username" value="hanaso" autocomplete="username" hidden><label for="c">Ton code secret</label><input id="c" type="password" autocomplete="current-password" required><button>Voir mes chiffres</button></form><p id="m" role="status"></p><div id="r" hidden></div></main><script src="/chiffres.js"></script></body></html>`;
export const SCRIPT = `const $ = i => document.getElementById(i), cree = (t, x, c) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; };
let code = '';
const bloc = (t, l) => { const g = cree('div', null, 'g'); for (const [n, x] of l) { const k = cree('div', null, 'k'); k.append(cree('b', n), cree('span', x)); g.append(k); } $('r').append(cree('h2', t), g); };
const s = (n, x) => x + (n > 1 ? 's' : '');
async function voir() { $('m').textContent = 'Un instant…'; try {
  const q = await fetch('/chiffres', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }), x = await q.json();
  if (!q.ok) { $('m').textContent = q.status === 503 ? 'Le code n’est pas encore réglé dans Cloudflare.' : q.status === 429 ? 'Trop d’essais. Réessaie dans dix minutes.' : 'Ce n’est pas le bon code.'; return; }
  $('m').textContent = ''; $('f').hidden = true; $('r').hidden = false; $('r').textContent = '';
  bloc('Téléphones qui ont ouvert l’app', [[x.jour, 'aujourd’hui'], [x.semaine, 'cette semaine'], [x.mois, 'ce mois-ci'], [x.total, 'en tout']]);
  bloc('Ce mois-ci', [[x.nouveaux, s(x.nouveaux, 'nouveau').replace('aus', 'aux')], [x.lecons, s(x.lecons, 'leçon') + ' ' + s(x.lecons, 'terminée')]]);
  bloc('Avec toi', [[x.abonnes, s(x.abonnes, 'inscrit') + ' aux rappels'], [x.interesses, s(x.interesses, 'vote') + ' pour les vrais profs']]);
  const u = cree('ul'); for (const [j, n] of x.jours) { const li = cree('li'); li.append(cree('span', new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })), cree('b', n)); u.append(li); } $('r').append(cree('h2', 'Les 7 derniers jours'), u);
  $('r').append(cree('p', 'On compte des téléphones, pas des personnes. Depuis le ' + new Date(x.depuis + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + '.', 'n'));
  const b = cree('button', 'Actualiser'); b.type = 'button'; b.onclick = voir; $('r').append(b);
} catch { $('m').textContent = 'Ça n’a pas marché. Vérifie ta connexion internet.'; } }
$('f').onsubmit = e => { e.preventDefault(); code = $('c').value; voir(); };`;
