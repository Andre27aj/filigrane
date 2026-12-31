/* Compare un texte à des sources, sans IA. Suites de mots identiques, puis phrases proches. */
import { phrases } from './indices.js';
const VIDES = new Set("le la les l un une des de d du et ou où à a au aux en dans sur sous par pour avec sans ce cet cette ces se s sa son ses leur leurs il elle ils elles on nous vous je j tu ne n pas plus que qu qui quoi dont est sont être été avoir ont était étaient mais donc or ni car si comme tout tous toute toutes y c m t même aussi très peut fait the of and to in is".split(' '));
const plier = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/g, 'oe');
const VP = new Set([...VIDES].map(plier));
const decoupe = t => [...t.matchAll(/[\p{L}\p{N}]+/gu)].map(m => ({ d: m.index, f: m.index + m[0].length, w: plier(m[0]) }));
const racine = w => w.length > 5 ? w.replace(/(?:issements?|ements?|ations?|ateurs?|atrices?|antes?|ants?|euses?|eurs?|ites?|ives?|ifs?|aient|ait|ient|irent|ire|ira|era|ees?|es|er|ir|it|is|ent|s|e)$/, '') : w.replace(/s$/, '');
const N = 6;
export function comparerSources(texte, sources) {
  const T = decoupe(texte), couvert = new Int16Array(T.length).fill(-1), exacts = [];
  const guil = [...texte.matchAll(/«[^»]{1,1500}»|“[^”]{1,1500}”|"[^"\n]{1,800}"/g)].map(m => [m.index, m.index + m[0].length]);
  const cite = (d, f) => guil.some(([a, b]) => d >= a - 1 && f <= b + 1);
  sources.forEach((s, k) => {
    const S = s.mots ??= decoupe(s.texte), X = new Map();
    for (let i = 0; i + N <= S.length; i++) { const c = S.slice(i, i + N).map(x => x.w).join(' '); (X.get(c) || X.set(c, []).get(c)).push(i); }
    for (let i = 0; i + N <= T.length;) {
      let best = 0, bj = 0;
      for (const j of (X.get(T.slice(i, i + N).map(x => x.w).join(' ')) || []).slice(0, 50)) { let l = N; while (i + l < T.length && j + l < S.length && T[i + l].w === S[j + l].w) l++; if (l > best) { best = l; bj = j; } }
      if (!best) { i++; continue; }
      if (T.slice(i, i + best).filter(x => !VP.has(x.w)).length >= 3) {
        const d = T[i].d, f = T[i + best - 1].f;
        exacts.push({ type: cite(d, f) ? 'citation' : 'copie', source: k, debut: d, fin: f, mots: best, extrait: s.texte.slice(S[bj].d, S[bj + best - 1].f) });
        for (let x = i; x < i + best; x++) if (couvert[x] < 0) couvert[x] = cite(d, f) ? -2 : k;
        i += best;
      } else i++;
    }
  });
  /* Phrases reformulées : même vocabulaire de fond, dans un autre ordre. */
  const sac = t => { const m = new Map(); for (const x of decoupe(t)) if (!VP.has(x.w) && x.w.length > 2) { const r = racine(x.w); m.set(r, (m.get(r) || 0) + 1); } return m; };
  const PS = sources.map(s => s.phrases ??= phrases(s.texte).map(p => ({ ...p, sac: sac(p.texte) })));
  const df = new Map(); let nb = 0; for (const L of PS) for (const p of L) { nb++; for (const r of p.sac.keys()) df.set(r, (df.get(r) || 0) + 1); }
  const poids = r => Math.log(1 + (nb + 1) / (1 + (df.get(r) || 0)));
  const proches = [];
  for (const p of phrases(texte)) {
    const a = sac(p.texte); if (a.size < 5 || cite(p.debut, p.fin)) continue;
    const ids = T.map((x, i) => i).filter(i => T[i].d >= p.debut && T[i].f <= p.fin);
    if (ids.filter(i => couvert[i] !== -1).length / ids.length > 0.5) continue;
    let na = 0; for (const [r, v] of a) na += (v * poids(r)) ** 2;
    let best = null;
    PS.forEach((L, k) => { for (const q of L) { if (q.sac.size < 4) continue; let s = 0, c = 0, nq = 0; for (const [r, v] of q.sac) { nq += (v * poids(r)) ** 2; if (a.has(r)) { s += v * a.get(r) * poids(r) ** 2; c++; } } const cos = s / Math.sqrt(na * nq); if (c >= 4 && cos > (best?.cos || 0.42)) best = { cos, source: k, extrait: q.texte }; } });
    if (best) { proches.push({ type: 'proche', debut: p.debut, fin: p.fin, ...best }); for (const i of ids) if (couvert[i] === -1) couvert[i] = -3; }
  }
  const tot = T.length || 1, part = f => couvert.filter(f).length / tot;
  return { trouvailles: [...exacts, ...proches].sort((a, b) => a.debut - b.debut), copie: part(x => x >= 0), proche: part(x => x === -3), cite: part(x => x === -2),
    parSource: sources.map((_, k) => couvert.filter(x => x === k).length / tot) };
}
/* Les phrases les plus reconnaissables, à chercher telles quelles sur le web. */
export function phrasesAChercher(t, n = 5) {
  const F = new Map(); for (const x of decoupe(t)) F.set(x.w, (F.get(x.w) || 0) + 1);
  return phrases(t).map(p => { const w = decoupe(p.texte); const r = w.filter(x => !VP.has(x.w)); return { ...p, n: w.length, s: r.reduce((a, x) => a + Math.min(12, x.w.length) / F.get(x.w), 0) / Math.sqrt(w.length) }; })
    .filter(p => p.n >= 8).sort((a, b) => b.s - a.s).slice(0, n).sort((a, b) => a.debut - b.debut)
    .map(p => { const w = decoupe(p.texte).slice(0, 14); return p.texte.slice(w[0].d, w.at(-1).f); });
}
