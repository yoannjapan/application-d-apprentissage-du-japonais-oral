/* Le même Playwright, mais sans la page de démarrage : les autres essais vont droit à l'app. */
const pw = require('playwright'), saute = () => { try { sessionStorage.setItem('accueil', '1'); } catch {}
  /* et sans la fenêtre du sondage, sauf si l'essai la demande (window.avecVote), ni celle du mode sans internet (window.avecHors), ni celle des décors (window.avecDecor) */
  const va = window.fetch; window.fetch = function (u, o) { return !window.avecVote && String(u?.url || u).includes('annonces.json') ? Promise.resolve(new Response('[]')) : va.call(window, u, o); };
  const lit = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { const v = lit.call(this, k); if (k !== 'hanaso-v1' || !v || window.avecVote && window.avecHors && window.avecDecor) return v; try { return JSON.stringify({ ...JSON.parse(v), ...(window.avecVote ? {} : { voteVu: true }), ...(window.avecHors ? {} : { horsVu: true }), ...(window.avecDecor ? {} : { decorVu: true }) }); } catch { return v; } }; };
const lance = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async o => { const b = await lance(o); for (const m of ['newContext', 'newPage']) { const f = b[m].bind(b); b[m] = async x => { const c = await f(x); await c.addInitScript(saute); return c; }; } return b; };
module.exports = pw;
