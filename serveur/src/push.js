/* Envoi d'une notification : chiffrement RFC 8291 (aes128gcm) et signature VAPID RFC 8292, avec les outils du navigateur. */
const te = new TextEncoder(), S = crypto.subtle;
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const oct = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const colle = (...l) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
export async function nouvellesCles() {
  const k = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publique: b64(await S.exportKey('raw', k.publicKey)), privee: JSON.stringify(await S.exportKey('jwk', k.privateKey)) };
}
export async function jeton(cles, aud, sub, t = Date.now()) {
  const k = await S.importKey('jwk', JSON.parse(cles.privee), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const p = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(te.encode(JSON.stringify({ aud, exp: Math.floor(t / 1000) + 12 * 3600, sub })));
  return p + '.' + b64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(p)));
}
const hkdf = async (sel, cle, info, n) => new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, await S.importKey('raw', cle, 'HKDF', false, ['deriveBits']), n * 8));
export async function chiffre(texte, p256dh, auth) {
  const ua = oct(p256dh), moi = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), pub = new Uint8Array(await S.exportKey('raw', moi.publicKey));
  const commun = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, moi.privateKey, 256));
  const ikm = await hkdf(oct(auth), commun, colle(te.encode('WebPush: info\0'), ua, pub), 32), sel = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sel, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(sel, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const corps = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, await S.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), colle(te.encode(texte), new Uint8Array([2]))));
  return colle(sel, new Uint8Array([0, 0, 16, 0, 65]), pub, corps);
}
