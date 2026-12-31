/* Filigranes et traces cachées lisibles sans clé. Chaque résultat est un fait vérifiable dans le texte.
   Les filigranes statistiques (SynthID, textGrain…) ne sont pas ici : il faut la clé secrète du fabricant. */
const PICTO = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u20e3\ufe0f\u{1f1e6}-\u{1f1ff}]/u;
const LETTRE = /[\p{L}\p{N}]/u, LATIN = /\p{Script=Latin}/u;
const cp = c => c.codePointAt(0);

/* Un message caché dans des caractères sans dessin : balises Unicode ou sélecteurs de variante. */
function decoder(s) {
  const o = [...s].map(cp).map(n => n >= 0xe0000 && n <= 0xe007f ? n - 0xe0000 : n >= 0xe0100 && n <= 0xe01ef ? n - 0xe0100 + 16 : n >= 0xfe00 && n <= 0xfe0f ? n - 0xfe00 : -1).filter(n => n >= 0);
  const t = new TextDecoder().decode(Uint8Array.from(o)).replace(/[\x00-\x1f\x7f]/g, '');
  return t.length > 2 && !t.includes('\ufffd') ? t.slice(0, 200) : '';
}
const RESTES = [
  [/:contentReference\[oaicite:[^\]]*\](?:\{[^}]*\})?|\[?oaicite:\d+\]?/g, 'ChatGPT'],
  [/\ue200[^\ue201\n]{0,200}\ue201?|(?:file)?cite(?:turn\d+\w+\d+)+|\bturn\d+(?:search|view|file|news|image)\d+\b/g, 'ChatGPT'],
  [/【\d+(?::\d+)?†[^】\n]{0,80}】/g, 'ChatGPT'],
  [/sandbox:\/mnt\/data\/[^\s)]*/g, 'ChatGPT'],
  [/[?&]utm_source=(?:chatgpt\.com|openai)\b/g, 'ChatGPT'],
  [/[?&]utm_source=(?:copilot\.com|perplexity(?:\.ai)?|claude\.ai|gemini)\b/g, 'un assistant IA'],
  [/\[cite_start\]|\[cite:\s*\d+(?:\s*,\s*\d+)*\]/g, 'Gemini'],
  [/<\/?antArtifact[^>\n]*>/g, 'Claude'],
  [/<\/?grok[:_-][^>\n]*>|\bgrok_card\b/g, 'Grok'],
];
const PHRASES = /\ben tant qu(?:['’]IA\b|['’]intelligence artificielle\b|e modèle (?:de langage|d['’]IA)\b)|\bas an ai language model\b|\bma dernière mise à jour de connaissances\b/gi;

export function chercherMarques(t) {
  const R = [], zones = (re, garde = () => true) => [...t.matchAll(re)].filter(garde).map(m => [m.index, m.index + m[0].length]);
  const ajoute = (niveau, nom, Z, mot) => { if (Z.length) R.push({ niveau, nom, zones: Z, mot }); };
  const avant = i => { const c = t.charCodeAt(i - 1); return i ? t.slice(c >= 0xdc00 && c < 0xe000 ? i - 2 : i - 1, i) : ''; };
  const apres = i => i < t.length ? String.fromCodePoint(t.codePointAt(i)) : '';
  const entre = ([a, b], f) => f(avant(a)) && f(apres(b));

  /* Preuves nettes : restes techniques et phrases oubliées */
  const parIa = new Map();
  for (const [re, qui] of RESTES) { const z = zones(re); if (z.length) parIa.set(qui, [...(parIa.get(qui) || []), ...z]); }
  for (const [qui, z] of parIa) ajoute('fort', `Code laissé par ${qui}`, z, `Ce code apparaît quand on copie une réponse de ${qui}. Il montre qu'un passage ou un lien en vient, pas que tout le texte en vient.`);
  ajoute('fort', "Phrase où l'IA parle d'elle-même", zones(PHRASES), "Souvent une réponse d'IA collée sans relecture. Vérifie que ce n'est pas une citation.");

  /* Messages cachés. Les drapeaux (🏴 + balises) et les émojis utilisent ces caractères normalement. */
  const caches = [...zones(/[\u{e0000}-\u{e007f}]+/gu, m => avant(m.index) !== '\u{1f3f4}'), ...zones(/[\ufe00-\ufe0f\u{e0100}-\u{e01ef}]{2,}/gu)];
  if (caches.length) { const d = caches.map(([a, b]) => decoder(t.slice(a, b))).filter(Boolean);
    ajoute('fort', 'Message caché', caches, d.length ? `Du texte invisible est glissé ici : « ${d.join(' · ')} ».` : 'Une suite de caractères invisibles est glissée ici. Elle peut contenir une marque.'); }

  /* Caractères sans largeur, hors émojis et hors écritures qui en ont besoin (arabe, langues indiennes…) */
  const nuls = zones(/[\u200b-\u200d\u2060-\u2064\u180e\ufeff]+/g, m => {
    if (m.index === 0 && m[0] === '\ufeff') return false;
    const a = avant(m.index), b = apres(m.index + m[0].length);
    if (/^\u200d$/.test(m[0]) && PICTO.test(a) && PICTO.test(b)) return false;
    return !(/^[\u200c\u200d]$/.test(m[0]) && [a, b].some(c => /\p{L}|\p{M}/u.test(c) && !LATIN.test(c)));
  });
  const longs = nuls.filter(([a, b]) => b - a >= 8), courts = nuls.filter(([a, b]) => b - a < 8);
  ajoute('fort', 'Suite de caractères invisibles', longs, 'Une suite aussi longue sert souvent à cacher une marque ou un message.');
  ajoute('moyen', 'Caractères invisibles', courts, "Ils ne se tapent pas au clavier. Ils viennent d'un copier-coller : une IA, mais aussi un site web ou un logiciel.");

  /* Lettres d'un autre alphabet qui imitent les nôtres */
  ajoute('moyen', 'Fausses lettres', zones(/[\p{L}\p{M}]+/gu, m => LATIN.test(m[0]) && /[\p{Script=Cyrillic}\u0391-\u03a9\u03bf\u03c1\u03bd]/u.test(m[0])), 'Des lettres grecques ou russes imitent des lettres françaises. On s\'en sert surtout pour tromper les détecteurs.');
  ajoute('moyen', "Sens d'écriture forcé", zones(/[\u202a-\u202e\u2066-\u2069]+/g, () => !/[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(t)), "Ces caractères invisibles changent l'ordre d'affichage. Ils n'ont rien à faire dans un texte français.");

  /* L'espace fine est normale en français devant ; : ! ? » % et dans les nombres : on ne garde que le reste. */
  ajoute('moyen', 'Espaces fines entre des mots', zones(/\u202f/g, m => { const z = [m.index, m.index + 1]; return entre(z, c => LETTRE.test(c)) && !/\d/.test(avant(z[0])); }), "ChatGPT en a glissé dans certains textes en 2025. Un logiciel de mise en page peut aussi en laisser.");
  ajoute('faible', 'Espaces inhabituelles', zones(/[\u2000-\u2008\u200a\u205f\u3000]/g), "Elles viennent d'un copier-coller, souvent d'un PDF ou d'une page web.");
  return R;
}
/* Coupe les passages du détecteur autour des marques, pour que les deux restent visibles. */
export function autour(passages, marques) {
  const M = [...marques].sort((a, b) => a[0] - b[0]), out = [];
  for (let [a, b] of passages) { for (const [c, d] of M) { if (d <= a || c >= b) continue; if (c > a) out.push([a, c]); a = Math.max(a, d); } if (a < b) out.push([a, b]); }
  return out;
}
