/* Découpe le texte, fait corriger chaque morceau, puis compare mot à mot. */
import { phrases, mots } from './indices.js';
export function morceaux(t, max = 170) {
  const out = [];
  for (const m of t.matchAll(/([^\n]+)(\n*)|(\n+)/g)) {
    if (m[3]) { out.push({ texte: '', suite: m[3] }); continue; }
    if (mots(m[1]).length <= max) { out.push({ texte: m[1], suite: m[2] }); continue; }
    const P = phrases(m[1]); let d = 0, n = 0;
    P.forEach((p, i) => { const k = mots(p.texte).length; if (n && n + k > max) { out.push({ texte: m[1].slice(d, p.debut), suite: '' }); d = p.debut; n = 0; } n += k; });
    out.push({ texte: m[1].slice(d), suite: m[2] });
  }
  return out;
}
const jetons = t => t.match(/[\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]/gu) || [];
export function comparer(a, b) {
  const A = jetons(a), B = jetons(b), n = A.length, m = B.length, T = new Uint16Array((n + 1) * (m + 1)), w = m + 1;
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i * w + j] = A[i] === B[j] ? T[(i + 1) * w + j + 1] + 1 : Math.max(T[(i + 1) * w + j], T[i * w + j + 1]);
  const S = []; let i = 0, j = 0;
  const aj = (k, x, y) => { const d = S.at(-1); if (d && d.k === k) { d.a += x; d.b += y; } else S.push({ k, a: x, b: y }); };
  while (i < n || j < m) { if (i < n && j < m && A[i] === B[j]) { aj(0, A[i], B[j]); i++; j++; } else if (j >= m || (i < n && T[(i + 1) * w + j] >= T[i * w + j + 1])) aj(1, A[i++], ''); else aj(1, '', B[j++]); }
  /* Deux changements séparés par une simple espace n'en font qu'un. */
  const R = [];
  for (const s of S) { const p = R.at(-1), q = R.at(-2);
    if (s.k && p && !p.k && q?.k && /^\s$/.test(p.a)) { q.a += p.a + s.a; q.b += p.b + s.b; R.pop(); } else R.push({ ...s }); }
  return R.map(s => s.k ? { type: 'change', avant: s.a, apres: s.b, etat: 'propose' } : { type: 'egal', texte: s.a });
}
/* Remet les apostrophes, espaces et marques du texte d'origine, que les IA changent sans raison. */
export function nettoyer(o, c) {
  if (!/\*\*/.test(o)) c = c.replace(/\*\*/g, '');
  if (!/’/.test(o)) c = c.replace(/’/g, "'"); else if (!/'/.test(o)) c = c.replace(/'/g, '’');
  if (!/[\u00a0\u202f]/.test(o)) c = c.replace(/[\u00a0\u202f]/g, ' ');
  if (!/\n/.test(o)) c = c.replace(/\s*\n\s*/g, ' ');
  if (!/…/.test(o)) c = c.replace(/…/g, '...');
  const g = o.match(/^\s*/)[0], d = o.match(/\s*$/)[0]; return g + c.trim() + d;
}
export function tropChange(o, c) {
  const A = mots(o.toLowerCase()), B = new Map(); for (const x of mots(c.toLowerCase())) B.set(x, (B.get(x) || 0) + 1);
  let g = 0; for (const x of A) if (B.get(x)) { g++; B.set(x, B.get(x) - 1); }
  const m = mots(c).length; return A.length > 6 && (g / A.length < 0.55 || m > A.length * 1.4 + 3 || m < A.length * 0.65);
}
