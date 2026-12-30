/* Le même Playwright, mais sans la page de démarrage : les autres essais vont droit à l'app. */
const pw = require('playwright'), saute = () => { try { sessionStorage.setItem('accueil', '1'); } catch {} };
const lance = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async o => { const b = await lance(o); for (const m of ['newContext', 'newPage']) { const f = b[m].bind(b); b[m] = async x => { const c = await f(x); await c.addInitScript(saute); return c; }; } return b; };
module.exports = pw;
