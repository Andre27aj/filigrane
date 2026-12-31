/* Fautes fréquentes repérées instantanément, sans IA. Seulement des règles sûres. */
const D = '(?<![\\p{L}\\p{N}])', F = '(?![\\p{L}\\p{N}])';
const R = [
  ["si (j|tu|il|elle|on|nous|vous|ils|elles)(['’]| )(aurais|aurait|aurions|auriez|auraient|serais|serait|serions|seriez|seraient)", null, "Après « si » de condition, on met l'imparfait ou le plus-que-parfait : « si j'avais su »."],
  ['malgré qu(e|[\'’])', null, "« Malgré » est suivi d'un nom. Devant un verbe : « bien que » et le subjonctif."],
  ['quand (à|au|aux)(?= (?:la|le|les|moi|toi|lui|eux|elles?|nous|vous|ce|cette|ces|savoir|mon|ma|mes|son|sa|ses)(?![\\p{L}]))', m => m.replace(/quand/i, x => x[0] === 'Q' ? 'Quant' : 'quant'), 'Pour dire « en ce qui concerne » : « quant à ».'],
  ['comme même', () => 'quand même', "L'expression est « quand même »."],
  ["(au jour d['’]aujourd['’]hui)", () => "aujourd'hui", 'Pléonasme : « aujourd’hui » suffit.'],
  ['(?:sa|ca) (?:va|fait|marche|sert|dépend|veut|devient)', m => m.replace(/^[sc]a/i, x => /[SC]/.test(x[0]) ? 'Ça' : 'ça'), 'Devant un verbe : « ça », pour « cela ».'],
  ["d['’]avantage(?= (?:de|que|d['’]))", () => 'davantage', 'Pour dire « plus » : « davantage » en un mot.'],
  ['parmis', () => 'parmi', '« Parmi » ne prend jamais de s.'],
  ['malgrés', () => 'malgré', '« Malgré » ne prend jamais de s.'],
  ['(?:language)', () => 'langage', 'En français : « langage ».'],
  ['(?:connection)', () => 'connexion', 'En français : « connexion ».'],
  ['(?:biensûr|biensur)', () => 'bien sûr', 'En deux mots.'],
  ['(?:enfaite|enfaîte)', () => 'en fait', 'En deux mots, sans e.'],
  ['leurs(?= (?:a|ont|avait|avaient|avons|avez)(?![\\p{L}]))', m => m.replace(/s$/, ''), '« Leur » devant un verbe est invariable.'],
  ["(?:avait|avaient|ont|avons|avez|avions|aviez|j['’]ai) (?!hier|cher|fier|premier|dernier|danger|papier|métier|janvier|février|volontier|souper|dîner|déjeuner|goûter)\\p{L}{3,}er", m => m.slice(0, -2) + 'é', 'Après « avoir », le verbe est au participe passé. Test : on dirait « vendu », pas « vendre ». Pense ensuite à l’accord.'],
  ["(?:ils?|elles?|on) (?:leurs) (?=(?:a|ont|dit|donne|demande|faut|avait|avaient)(?![\\p{L}]))", m => m.replace(/leurs/, 'leur'), '« Leur » devant un verbe est invariable.'],
  ["(?:ils|elles) on(?= \\p{L}+(?:é|és|ées|u|us|i|is|it|ait)(?![\\p{L}]))", m => m.replace(/on$/, 'ont'), 'Verbe avoir : « ils ont ». Test : on peut dire « avaient ».'],
  ['(?:palli\\p{L}+ (?:à|au|aux))', null, 'On pallie quelque chose, sans « à ».'],
  ["(?:je|tu|il|elle|on) (?:me |te |se )?rappelle?s? de(?= (?:la|le|les|mon|ma|mes|ce|cette)(?![\\p{L}]))", null, 'On se rappelle quelque chose, ou on se souvient de quelque chose.'],
  ['(\\p{L}{2,}) \\1', null, 'Mot répété.']
].map(([m, r, p]) => ({ re: new RegExp(D + m + F, 'giu'), r, p }));
R[1].re = new RegExp(D + "malgré qu(?:e(?![\\p{L}])|['’])", 'giu');
const DOUBLES_OK = new Set(['nous', 'vous', 'très', 'bla', 'tut']);
export function verifierRegles(t) {
  const out = [];
  for (const { re, r, p } of R) for (const m of t.matchAll(re)) {
    if (p === 'Mot répété.' && DOUBLES_OK.has(m[1].toLowerCase())) continue;
    out.push({ debut: m.index, fin: m.index + m[0].length, avant: m[0], apres: r ? r(m[0]) : null, pourquoi: p });
  }
  return out.sort((a, b) => a.debut - b.debut).filter((x, i, l) => !i || x.debut >= l[i - 1].fin);
}
