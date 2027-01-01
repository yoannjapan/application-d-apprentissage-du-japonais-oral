/* L'oreille de l'app : écrit en kana ce qu'elle entend, sur l'appareil, sans rien envoyer.
   Modèle chibi-asr et moteur chibi-runtime (Apache 2.0). Le modèle est téléchargé une seule fois. */
const relaxed = (() => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 15, 1, 13, 0, 65, 1, 253, 15, 65, 2, 253, 15, 253, 128, 2, 11])); } catch { return false; } })();
let rec, charge;   // une voix reçue pendant le chargement attend son tour
async function modele(url, taille) {
  let c = null; try { c = await caches.open('oreille'); const r = await c.match(url); if (r) { const b = await r.arrayBuffer(); if (b.byteLength === taille) return new Uint8Array(b); } } catch {}
  const r = await fetch(url); if (!r.ok) throw Error('téléchargement ' + r.status);
  const out = new Uint8Array(taille), f = r.body.getReader(); let n = 0, vu = -1;
  for (;;) { const { done, value } = await f.read(); if (done) break; if (n + value.length > taille) throw Error('taille'); out.set(value, n); n += value.length; const p = Math.floor(n / taille * 100); if (p !== vu) postMessage({ p: vu = p }); }
  if (n !== taille) throw Error('fichier incomplet');
  try { for (const k of await c.keys()) await c.delete(k); await c.put(url, new Response(out)); } catch {}
  return out;
}
onmessage = async ({ data: d }) => {
  let fini; if (d.url) charge = new Promise(z => { fini = z; }); else await charge;
  try {
    if (d.url) { const m = await import(`./${relaxed ? 'relaxed' : 'simd'}/chibi_asr.js`); await m.default();
      const b = await modele(d.url, d.taille), at = m.reserve(b.length); new Uint8Array(m.wasm_memory().buffer, at, b.length).set(b);
      rec = m.Recognizer.from_reserved(); rec.recognize(new Int16Array(8000)); postMessage({ pret: 1 }); }
    else { const t = performance.now(), r = JSON.parse(rec.recognize(d.son)); postMessage({ id: d.id, kana: r.kana, texte: r.sel || r.ctc, ms: performance.now() - t }); }
  } catch (e) { postMessage({ id: d.id, panne: String(e?.message || e) }); }
  fini?.();
};
