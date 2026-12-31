/* Mesures de style faites sans IA. Ce sont des observations, jamais un verdict. */
export const mots = t => t.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || [];
export function phrases(t) {
  const out = [];
  const seg = globalThis.Intl?.Segmenter ? new Intl.Segmenter('fr', { granularity: 'sentence' }) : null;
  if (seg) for (const s of seg.segment(t)) out.push([s.index, s.index + s.segment.length]);
  else for (const m of t.matchAll(/[^.!?…\n]+[.!?…\n]*/g)) out.push([m.index, m.index + m[0].length]);
  return out.map(([d, f]) => { const s = t.slice(d, f); const g = s.length - s.trimStart().length; return { debut: d + g, fin: d + s.trimEnd().length, texte: s.trim() }; }).filter(p => mots(p.texte).length);
}
const FORMULES = [/il (?:est|convient|importe) (?:important|essentiel|crucial)? ?de (?:noter|souligner|rappeler)/gi, /dans un monde (?:où|en|de plus en plus)/gi, /en constante évolution/gi, /jou\w+ un rôle (?:crucial|clé|essentiel|central|majeur|fondamental)/gi, /(?:véritable|puissant) levier/gi, /au cœur (?:de|des|du)/gi, /à l['’]ère (?:du|de)/gi, /ne se (?:limite|résume|contente)\w* pas à/gi, /non seulement[^.!?]{3,120}mais (?:aussi|également|encore)/gi, /force est de constater/gi, /piliers? (?:essentiel|fondamenta)\w+/gi, /ouvr\w+ la voie à/gi, /s['’]impose\w* comme/gi, /enjeux? (?:majeur|crucia)\w+/gi, /en (?:somme|définitive)\b/gi, /ce n['’]est pas [^.!?,]{3,60}, (?:mais |c['’]est )/gi];
const CONNECTEURS = /^(?:de plus|par ailleurs|en outre|ainsi|en effet|cependant|toutefois|néanmoins|par conséquent|en conclusion|enfin|ensuite|tout d['’]abord|premièrement|deuxièmement|de même|en revanche|d['’]une part|d['’]autre part|en somme|également|de surcroît|dès lors)(?![\p{L}])/iu;

export function mesurer(t) {
  const P = phrases(t), L = P.map(p => mots(p.texte).length), n = mots(t).length;
  if (P.length < 4 || n < 50) return { longueurs: L, indices: [] };
  const moy = L.reduce((a, b) => a + b, 0) / L.length, cv = Math.sqrt(L.reduce((a, b) => a + (b - moy) ** 2, 0) / L.length) / moy;
  const I = [];
  I.push({ nom: 'Rythme des phrases', note: cv < 0.25, valeur: `${Math.min(...L)} à ${Math.max(...L)} mots`, mot: cv < 0.25 ? 'Les phrases ont presque toutes une longueur proche.' : cv < 0.4 ? 'Les longueurs varient peu.' : 'Les longueurs varient nettement.' });
  const c = P.filter(p => CONNECTEURS.test(p.texte)).length;
  I.push({ nom: 'Connecteurs en tête', note: c / P.length > 0.3, valeur: `${c} phrase${c > 1 ? 's' : ''} sur ${P.length}`, mot: c / P.length > 0.3 ? 'Beaucoup de phrases démarrent par « de plus », « ainsi », « par ailleurs »…' : "Rien d'inhabituel." });
  const f = FORMULES.flatMap(r => t.match(r) || []);
  I.push({ nom: 'Formules toutes faites', note: f.length >= 2 && f.length / n > 0.008, valeur: String(f.length), mot: f.length ? 'Par exemple : ' + [...new Set(f.map(x => x.toLowerCase()))].slice(0, 3).map(x => `« ${x.length > 60 ? x.slice(0, 57) + '…' : x} »`).join(', ') + '.' : 'Aucune des tournures les plus courantes.' });
  const d = (t.match(/\d+(?:[.,]\d+)?/g) || []).length + (t.match(/(?<=[\p{Ll},;] )\p{Lu}\p{Ll}+/gu) || []).length + (t.match(/«[^»]+»/g) || []).length;
  I.push({ nom: 'Détails vérifiables', note: d / n < 0.008, valeur: String(d), mot: d / n < 0.008 ? 'Presque aucun nom, chiffre ou citation : le texte reste général.' : 'Le texte cite des noms, des chiffres ou des paroles.' });
  const inv = (t.match(/[\u200b\u2060\ufeff\u00ad]/g) || []).length, md = (t.match(/\*\*[^*\n]+\*\*|^#{1,4} /gm) || []).length, em = (t.match(/\p{Extended_Pictographic}/gu) || []).filter(x => !/[©®™]/.test(x)).length;
  if (inv + md + em) I.push({ nom: 'Traces de copier-coller', note: true, valeur: String(inv + md + em), mot: [md && 'des signes de mise en forme (** ou #)', em && 'des émojis', inv && 'des caractères invisibles'].filter(Boolean).join(', ').replace(/^./, x => x.toUpperCase()) + '.' });
  return { longueurs: L, indices: I };
}
export function estFrancais(t) {
  const m = mots(t.toLowerCase()); if (m.length < 20) return true;
  const s = new Set('le la les de des du un une et est en que qui dans pour pas sur au aux ce il elle nous vous je par plus avec ne se sont'.split(' '));
  return m.filter(x => s.has(x)).length / m.length > 0.16;
}
