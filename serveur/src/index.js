/* Hanasō : les notifications. Voir serveur/README.md.
   Gardé pour chaque abonné : l'adresse technique d'envoi, l'heure, le décalage horaire, le rythme, le dernier jour d'activité et la série. Ni nom, ni e-mail. */
import { DurableObject } from 'cloudflare:workers';
import { message } from './messages.js';
import { CSP, PAGE, SCRIPT } from './page.js';
import { chiffre, jeton, nouvellesCles, oct } from './push.js';

const JOUR = 864e5, PAR_TOUR = 20, MAX = 20000;
/* Les seuls services d'envoi acceptés : Apple, Google, Mozilla, Microsoft */
const SERVICES = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const entier = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
/* Le jour, à l'heure de la personne. decal : minutes à ajouter à l'heure universelle. */
const jourDe = (t, decal) => Math.floor((t + decal * 6e4) / JOUR);
/* Prochain envoi : aujourd'hui à l'heure choisie, ou demain si elle est passée */
export const prochain = (t, heure, decal) => { let d = jourDe(t, decal) * JOUR + heure * 36e5 - decal * 6e4; while (d <= t) d += JOUR; return d; };

/* Une annonce part entre « debut » et « fin » compris, au jour de la personne */
const jourTexte = d => d ? Date.parse(d + 'T00:00:00Z') / JOUR : null;
export const active = (a, J) => !!a && !(a.debut && !(jourTexte(a.debut) <= J)) && !(a.fin && !(jourTexte(a.fin) >= J));
const parisien = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
/* Compare deux codes sans que la durée ne donne d'indice */
const pareil = async (a, b) => { const [x, y] = await Promise.all([a, b].map(async v => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))))); return x.reduce((d, v, i) => d | v ^ y[i], 0) === 0; };
/* Les annonces sont toujours signées par le professeur. Les rappels du jour restent ceux du chibi. */
const SIGNATURE = 'Yoann Sensei 🎌';
/* Les annonces déjà reçues, dans une seule case : |id|id| (les 6 dernières) */
const vue = (p, a) => p.annonce.includes('|' + a.id + '|'), ajoute = (p, a) => '|' + [...p.annonce.split('|').filter(Boolean).slice(-5), a.id].join('|') + '|';
export class Carnet extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.jetons = {};
    this.sql.exec(`CREATE TABLE IF NOT EXISTS abonnes (adresse TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, heure INTEGER NOT NULL, decal INTEGER NOT NULL, rythme TEXT NOT NULL,
      nouvelles INTEGER NOT NULL, dernier INTEGER NOT NULL, serie INTEGER NOT NULL, annonce TEXT NOT NULL DEFAULT '', suivant INTEGER NOT NULL, rates INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS par_heure ON abonnes (suivant);
      CREATE TABLE IF NOT EXISTS interets (id TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS jours (jour TEXT PRIMARY KEY, ouvert INTEGER NOT NULL DEFAULT 0, semaine INTEGER NOT NULL DEFAULT 0, mois INTEGER NOT NULL DEFAULT 0, premier INTEGER NOT NULL DEFAULT 0, nouveau INTEGER NOT NULL DEFAULT 0, lecons INTEGER NOT NULL DEFAULT 0)`);
    this.freins = new Map();
    ctx.blockConcurrencyWhile(async () => { this.cles = await ctx.storage.get('cles'); if (!this.cles) { this.cles = await nouvellesCles(); await ctx.storage.put('cles', this.cles); } });
  }
  cle() { return this.cles.publique; }
  async abonne(a, t = Date.now()) {
    const deja = this.sql.exec('SELECT 1 FROM abonnes WHERE adresse = ?', a.adresse).toArray().length;
    if (!deja && this.sql.exec('SELECT COUNT(*) n FROM abonnes').one().n >= MAX) return 'plein';
    const J = jourDe(t, a.decal), dernier = Math.min(a.dernier, J);
    /* Un nouvel abonné ne reçoit pas une annonce déjà partie les jours d'avant */
    const l = deja ? [] : (await this.annonces()).filter(v => active(v, J) && jourTexte(v.debut) !== J), n = l.reduce((x, v) => ajoute({ annonce: x }, v), '');
    this.sql.exec(`INSERT INTO abonnes VALUES (?,?,?,?,?,?,?,?,?,?,?,0) ON CONFLICT (adresse) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, heure=excluded.heure, decal=excluded.decal,
      rythme=excluded.rythme, nouvelles=excluded.nouvelles, dernier=excluded.dernier, serie=excluded.serie, rates=0,
      suivant=CASE WHEN heure=excluded.heure AND decal=excluded.decal THEN suivant ELSE excluded.suivant END`,
      a.adresse, a.p256dh, a.auth, a.heure, a.decal, a.rythme, a.nouvelles ? 1 : 0, dernier, a.serie, n, prochain(t, a.heure, a.decal));
    if (!deja) await this.pousse(a, { titre: 'C’est noté !', texte: 'Tes rappels Hanasō sont prêts. À bientôt !' });
    return 'ok';
  }
  /* Trop de demandes depuis un même endroit ? Compté en mémoire seulement, jamais enregistré, oublié après « duree ». */
  frein(cle, max, duree, plus = 1) { const t = Date.now(); if (this.freins.size > 5000) this.freins.clear(); let f = this.freins.get(cle); if (!f || f.fin < t) this.freins.set(cle, f = { n: 0, fin: t + duree }); f.n += plus; return f.n > max; }
  /* Le compteur anonyme : seulement des totaux par jour (heure de Paris). Le téléphone dit lui-même si c'est sa première ouverture du jour, de la semaine, du mois. */
  compte(x, ou, t = Date.now()) {
    if (this.frein('c' + ou, 300, 36e5)) return false; const j = parisien(t);
    this.sql.exec('INSERT OR IGNORE INTO jours (jour) VALUES (?)', j);
    if (x.quoi === 'lecon') this.sql.exec('UPDATE jours SET lecons = lecons + 1 WHERE jour = ?', j);
    else this.sql.exec('UPDATE jours SET ouvert = ouvert + 1, semaine = semaine + ?, mois = mois + ?, premier = premier + ?, nouveau = nouveau + ? WHERE jour = ?', ...['semaine', 'mois', 'premier', 'nouveau'].map(k => x[k] === true ? 1 : 0), j);
    return true;
  }
  /* 'ok' et les chiffres, 'faux', ou 'attends' après 10 mauvais codes en 10 minutes */
  async chiffres(code, vrai, ou, t = Date.now()) {
    if (this.frein('m' + ou, 9, 6e5, 0)) return { etat: 'attends' }; if (!await pareil(code, vrai)) { this.frein('m' + ou, 9, 6e5); return { etat: 'faux' }; }
    const j = parisien(t), avant = n => new Date(Date.parse(j) - n * JOUR).toISOString().slice(0, 10), lundi = avant((new Date(j).getUTCDay() + 6) % 7), som = (c, d) => this.sql.exec(`SELECT COALESCE(SUM(${c}), 0) n FROM jours WHERE jour >= ? AND jour <= ?`, d, j).one().n, m = j.slice(0, 8) + '01';
    return { etat: 'ok', jour: som('ouvert', j), semaine: som('semaine', lundi), mois: som('mois', m), total: som('premier', ''), nouveaux: som('nouveau', m), lecons: som('lecons', m), jours: [...Array(7)].map((_, i) => [avant(i), this.sql.exec('SELECT ouvert n FROM jours WHERE jour = ?', avant(i)).toArray()[0]?.n || 0]), depuis: this.sql.exec('SELECT MIN(jour) j FROM jours').one().j || j, ...this.nombres() };
  }
  arrete(adresse) { this.sql.exec('DELETE FROM abonnes WHERE adresse = ?', adresse); }
  nombres() { const n = t => this.sql.exec(`SELECT COUNT(*) n FROM ${t}`).one().n; return { abonnes: n('abonnes'), interesses: n('interets') }; }
  /* « Ça m'intéresse », pour les vrais professeurs : un numéro tiré au hasard par le téléphone, rien d'autre */
  interet(id, oui) { if (!oui) this.sql.exec('DELETE FROM interets WHERE id = ?', id); else if (this.nombres().interesses < MAX) this.sql.exec('INSERT OR IGNORE INTO interets VALUES (?)', id); }
  /* annonces.json, dans l'app : [{ "id": "…", "titre": "…", "texte": "…", "debut": "2027-01-01", "fin": "2027-01-31", "maintenant": true }] */
  async annonces() {
    try { const r = await fetch(this.env.APP + 'annonces.json', { cf: { cacheTtl: 60 } }); if (!r.ok) return []; return [].concat(await r.json()).filter(a => a && typeof a.id === 'string' && !a.id.includes('|') && a.texte).map(a => ({ ...a, titre: a.titre || SIGNATURE })); } catch { return []; }
  }
  async tour(t = Date.now()) {
    const A = await this.annonces(); let n = 0;
    /* Annonce immédiate : tout le monde, entre 8 h et 21 h chez la personne. Elle remplace le rappel du jour. */
    for (const a of A.filter(a => a.maintenant)) {
      const l = this.sql.exec('SELECT * FROM abonnes WHERE nouvelles = 1 AND instr(annonce, ?) = 0', '|' + a.id + '|').toArray().filter(p => { const m = ((t / 6e4 + p.decal) % 1440 + 1440) % 1440; return m >= 480 && m < 1260 && active(a, jourDe(t, p.decal)); }).slice(0, PAR_TOUR);
      for (const p of l) this.sql.exec('UPDATE abonnes SET annonce = ?, suivant = ? WHERE adresse = ?', ajoute(p, a), jourDe(t, p.decal) * JOUR + JOUR + p.heure * 36e5 - p.decal * 6e4, p.adresse);
      n += (await Promise.all(l.map(p => this.pousse(p, a)))).filter(Boolean).length; if (l.length) return n;
    }
    const l = this.sql.exec('SELECT * FROM abonnes WHERE suivant <= ? ORDER BY suivant LIMIT ?', t, PAR_TOUR).toArray(); if (!l.length) return 0;
    /* La date suivante est écrite avant l'envoi : en cas de panne, on perd un rappel, mais on n'en envoie jamais deux. */
    for (const p of l) this.sql.exec('UPDATE abonnes SET suivant = ? WHERE adresse = ?', prochain(t, p.heure, p.decal), p.adresse);
    await Promise.all(l.map(async p => {
      if (t - p.suivant > 3 * 36e5) return;                       // trop en retard : on attend demain
      const J = jourDe(t, p.decal), neuf = p.nouvelles && A.find(a => !a.maintenant && active(a, J) && !vue(p, a)), m = neuf || (p.rythme === 'jamais' ? null : message(p, J)); if (!m) return;
      if (neuf) this.sql.exec('UPDATE abonnes SET annonce = ? WHERE adresse = ?', ajoute(p, neuf), p.adresse);
      if (await this.pousse(p, m)) n++;
    })); return n;
  }
  async pousse(p, m) {
    try {
      const aud = new URL(p.adresse).origin, j = this.jetons[aud]; if (!j || Date.now() - j[1] > 6 * 36e5) this.jetons[aud] = [await jeton(this.cles, aud, this.env.APP), Date.now()];
      const r = await fetch(p.adresse, { method: 'POST', redirect: 'manual', headers: { authorization: `vapid t=${this.jetons[aud][0]}, k=${this.cles.publique}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '14400', urgency: 'normal' }, body: await chiffre(JSON.stringify({ titre: m.titre, texte: m.texte, ouvre: m.ouvre }), p.p256dh, p.auth) });
      if (r.ok) { this.sql.exec('UPDATE abonnes SET rates = 0 WHERE adresse = ?', p.adresse); return true; }
      if (r.status === 404 || r.status === 410) { this.arrete(p.adresse); return false; }   // désinstallé, ou refusé dans le téléphone
      console.log('refus', aud, r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.log('panne', e.message); }
    this.sql.exec('UPDATE abonnes SET rates = rates + 1 WHERE adresse = ?', p.adresse); this.sql.exec('DELETE FROM abonnes WHERE rates >= 20'); return false;
  }
}

export function verifie(x, essai) {
  try {
    const s = x.sub, u = new URL(s.endpoint); if (s.endpoint.length > 1000 || !(u.protocol === 'https:' && !u.port && SERVICES.test(u.hostname) || essai && u.origin === essai)) return null;
    if (oct(s.keys.p256dh).length !== 65 || oct(s.keys.auth).length !== 16 || !entier(x.heure, 0, 23) || !entier(x.decal, -720, 840) || !['jour', 'doux', 'jamais'].includes(x.rythme) || !entier(x.serie, 0, 99999)) return null;
    const dernier = Date.parse(x.dernier + 'T00:00:00Z') / JOUR; if (!entier(dernier, 0, 1e5)) return null;
    return { adresse: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, heure: x.heure, decal: x.decal, rythme: x.rythme, nouvelles: x.nouvelles === true, serie: x.serie, dernier };
  } catch { return null; }
}
const carnet = env => env.CARNET.get(env.CARNET.idFromName('hanaso'));
export default {
  async fetch(q, env) {
    const u = new URL(q.url), bon = q.headers.get('origin') === env.ORIGINE, h = { 'access-control-allow-origin': env.ORIGINE, vary: 'origin', 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' }, dit = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: h });
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...h, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    if (q.method === 'GET' && u.pathname === '/') return dit({ hanaso: 'Le serveur des notifications marche !', ...await carnet(env).nombres() });
    if (q.method === 'GET' && u.pathname === '/cle') return dit({ cle: await carnet(env).cle() });
    const page = (t, type) => new Response(t, { headers: { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': CSP } });
    if (q.method === 'GET' && u.pathname === '/chiffres') return page(PAGE, 'text/html');
    if (q.method === 'GET' && u.pathname === '/chiffres.js') return page(SCRIPT, 'text/javascript');
    const ou = q.headers.get('cf-connecting-ip') || '';
    if (q.method === 'POST' && u.pathname === '/chiffres' && (bon || q.headers.get('origin') === u.origin)) {
      const t = await q.text(); let code; try { code = t.length < 500 && JSON.parse(t).code; } catch {} if (!env.CODE || env.CODE.length < 8) return dit({ erreur: 'pas de code' }, 503); if (typeof code !== 'string') return dit({ erreur: 'invalide' }, 400);
      const { etat, ...r } = await carnet(env).chiffres(code, env.CODE, ou); return etat === 'ok' ? dit(r) : dit({ erreur: etat }, etat === 'faux' ? 403 : 429);
    }
    if (q.method !== 'POST' || !bon) return dit({ erreur: 'introuvable' }, 404);
    const t = await q.text(); if (t.length > 4000) return dit({ erreur: 'trop long' }, 413); let x; try { x = JSON.parse(t); } catch { return dit({ erreur: 'illisible' }, 400); }
    if (u.pathname === '/abonne') { const a = verifie(x, env.ESSAI); if (!a) return dit({ erreur: 'invalide' }, 400); const r = await carnet(env).abonne(a); return dit({ [r]: true }, r === 'ok' ? 200 : 503); }
    if (u.pathname === '/arrete' && typeof x?.adresse === 'string') { await carnet(env).arrete(x.adresse); return dit({ ok: true }); }
    if (u.pathname === '/interet') { if (!/^[0-9a-f]{32}$/.test(x?.id) || typeof x.oui !== 'boolean') return dit({ erreur: 'invalide' }, 400); await carnet(env).interet(x.id, x.oui); return dit({ ok: true }); }
    if (u.pathname === '/compte') { if (x?.quoi !== 'ouvert' && x?.quoi !== 'lecon') return dit({ erreur: 'invalide' }, 400); return await carnet(env).compte(x, ou) ? dit({ ok: true }) : dit({ erreur: 'trop' }, 429); }
    if (env.ESSAI && u.pathname === '/tour') return dit({ n: await carnet(env).tour(x.t) });
    return dit({ erreur: 'introuvable' }, 404);
  },
  async scheduled(e, env) { await carnet(env).tour(); }
};
