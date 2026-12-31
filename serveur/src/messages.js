/* Ce que disent les notifications. Le jour J se compte en jours depuis 1970, à l'heure de la personne. */
/* [japonais, romaji, prononciation, français] : des mots des leçons */
export const MOTS = [
  ['ありがとう', 'arigatō', 'a-ri-ga-tô', 'merci'], ['猫', 'neko', 'né-ko', 'le chat'], ['海', 'umi', 'ou-mi', 'la mer'], ['音楽', 'ongaku', 'onn-ga-kou', 'la musique'],
  ['お茶', 'o-cha', 'o-tcha', 'le thé'], ['友達', 'tomodachi', 'to-mo-da-tchi', 'un ami'], ['おいしい', 'oishii', 'oï-chî', 'c’est bon'], ['公園', 'kōen', 'kô-ènn', 'le parc'],
  ['映画', 'eiga', 'éé-ga', 'le film'], ['毎日', 'mainichi', 'maï-ni-tchi', 'tous les jours'], ['駅', 'eki', 'é-ki', 'la gare'], ['楽しい', 'tanoshii', 'ta-no-chî', 'amusant'],
  ['水', 'mizu', 'mi-zou', 'l’eau'], ['明日', 'ashita', 'ach-ta', 'demain'], ['旅行', 'ryokō', 'ryo-kô', 'le voyage'], ['大丈夫', 'daijōbu', 'daï-djô-bou', 'ça va aller'],
  ['うれしい', 'ureshii', 'ou-ré-chî', 'content'], ['週末', 'shūmatsu', 'choû-ma-tsou', 'le week-end'], ['一緒に', 'issho ni', 'ich-cho ni', 'ensemble'], ['右', 'migi', 'mi-gui', 'la droite'],
  ['きれい', 'kirei', 'ki-réé', 'joli'], ['日本語', 'nihongo', 'ni-honn-go', 'la langue japonaise'], ['少し', 'sukoshi', 'sko-chi', 'un peu'], ['行きましょう', 'ikimashō', 'i-ki-ma-chô', 'allons-y']];
const DOUX = [
  ['Ton chibi t’attend !', 'Cinq minutes de japonais, à voix haute ?'],
  ['ゆっくりでいいよ', 'Prends ton temps. Une seule étape, c’est déjà bien.'],
  ['Une petite conversation ?', 'Yumi aimerait bavarder avec toi.'],
  ['がんばって !', 'Un pas après l’autre. Tu avances !']];
const mot = J => { const [j, ro, dis, fr] = MOTS[J % MOTS.length]; return { titre: 'Mot du jour : ' + j, texte: `${ro}, ${fr}. Dis : ${dis}` }; };
/* p : { dernier, serie, rythme }. Rend le message du jour, ou null pour ne rien envoyer. */
export function message(p, J) {
  const absence = J - p.dernier;
  if (absence <= 0) return null;                                  // déjà venu aujourd'hui : on laisse tranquille
  if (absence > 60) return null;                                  // parti depuis longtemps : plus de rappel
  if (absence > 7) return absence % 7 ? null : { titre: 'お久しぶり !', texte: 'Ça fait longtemps ! On reprend tranquillement, quand tu veux.' };
  if (p.rythme === 'doux' && ![1, 3, 6].includes((J + 4) % 7)) return null;   // lundi, mercredi, samedi
  if (absence === 1 && p.serie >= 2) return { titre: `${p.serie} jours d’affilée !`, texte: 'Une petite leçon aujourd’hui, et ta série continue.' };
  if (J % 2) return mot(J >> 1);
  const [titre, texte] = DOUX[(J >> 1) % DOUX.length]; return { titre, texte };
}
