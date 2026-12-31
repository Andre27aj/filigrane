/* Détecteur de texte IA en français, exécuté dans le navigateur.
   Modèle : Teneur 1.0-S, Intelligences Ouvertes, CC BY-NC 4.0. Lecture des scores portée de teneur.py (MIT). */
import * as ort from '../vendor/ort.wasm.min.mjs';
import { normaliser } from './normaliser.js';
import { Tokeniseur } from './tokeniseur.js';
/* Version figée : la normalisation doit correspondre exactement aux poids. */
const REV = '70770e3af87d065f937dfe36ffb5c83cf3beb5ea';
const BASE = `https://huggingface.co/IntelligencesOuvertes/teneur-french-ai-detector-1.0-S/resolve/${REV}/`;
const C = { fenetre: 510, pas: 255, min: 50, seuil: 0.849971, court: 90, seuilCourt: 0.9412, mot: 0.5, genere: 0.8, cote: 0.5 };
const PARTS = [0, .15, .25, .35, .45, .55, .65, .75, .85, 1];
const TAILLE = 163517184;
ort.env.wasm.wasmPaths = new URL('../vendor/', import.meta.url).href;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

async function fichier(nom, surOctets) {
  let cache; try { cache = await caches.open('filigrane-detecteur-1'); const c = await cache.match(BASE + nom); if (c) return new Uint8Array(await c.arrayBuffer()); } catch {}
  let r; try { r = await fetch(BASE + nom); } catch { throw new Error('reseau'); }
  if (!r.ok) throw new Error('reseau');
  /* On remplit un seul tampon, pour ne pas garder deux fois 164 Mo en mémoire. */
  const l = r.body.getReader(); let u = new Uint8Array(nom.endsWith('.data') ? TAILLE : 1 << 20), n = 0;
  for (;;) { let x; try { x = await l.read(); } catch { throw new Error('reseau'); } if (x.done) break;
    if (n + x.value.length > u.length) { const v = new Uint8Array(2 * (n + x.value.length)); v.set(u.subarray(0, n)); u = v; }
    u.set(x.value, n); n += x.value.length; surOctets?.(n); }
  if (nom.endsWith('.data') && n !== TAILLE) throw new Error('reseau');
  u = u.subarray(0, n);
  try { await cache?.put(BASE + nom, new Response(u)); } catch {}
  return u;
}
let pret;
function charger() {
  return pret ??= (async () => {
    const txt = new TextDecoder();
    const [tk, graphe, poids] = await Promise.all([fichier('tokenizer/tokenizer.json'), fichier('model_cpu.onnx'),
      fichier('model.onnx.data', n => postMessage({ type: 'telecharge', part: n / TAILLE }))]);
    postMessage({ type: 'demarre' });
    const session = await ort.InferenceSession.create(graphe, { executionProviders: ['wasm'], externalData: [{ path: 'model.onnx.data', data: poids }] });
    return { session, tk: new Tokeniseur(JSON.parse(txt.decode(tk))) };
  })().catch(e => { pret = null; throw e; });
}
const soft = (a, i, n) => { let m = -Infinity; for (let k = 0; k < n; k++) m = Math.max(m, a[i + k]); let s = 0; const o = []; for (let k = 0; k < n; k++) { const v = Math.exp(a[i + k] - m); o.push(v); s += v; } return o.map(v => v / s); };

async function analyser(original) {
  const t = normaliser(original);
  const mots = [...t.matchAll(/[\p{L}\p{N}_]+/gu)].map(m => [m.index, m.index + m[0].length]);
  if (mots.length < C.min) return { verdict: 'court', mots: mots.length };
  const { session, tk } = await charger();
  const { ids, pos } = tk.encoder(t); const n = ids.length, der = Math.max(0, n - C.fenetre);
  const debuts = []; for (let i = 0; i < der; i += C.pas) debuts.push(i); debuts.push(der);
  const ia = new Float64Array(n), co = new Float64Array(n), vu = new Float64Array(n); let score = 0, part = 0;
  for (const [k, d] of debuts.entries()) {
    postMessage({ type: 'calcul', part: k / debuts.length });
    const x = [1, ...ids.slice(d, d + C.fenetre), 2];
    const y = await session.run({ input_ids: new ort.Tensor('int64', BigInt64Array.from(x, BigInt), [x.length]) }, ['words', 'share', 'document', 'aside']);
    score += soft(y.document.data, 0, 2)[1] / debuts.length;
    part += soft(y.share.data, 0, 10).reduce((s, v, i) => s + v * PARTS[i], 0) / debuts.length;
    for (let i = 0; i < x.length - 2; i++) { ia[d + i] += soft(y.words.data, 2 * (i + 1), 2)[1]; co[d + i] += soft(y.aside.data, 2 * (i + 1), 2)[1]; vu[d + i]++; }
  }
  const a = new Float64Array(mots.length), c = new Float64Array(mots.length), q = new Float64Array(mots.length); let k = 0;
  pos.forEach(([b, e], i) => { while (k < mots.length && mots[k][1] <= b) k++;
    if (k < mots.length && mots[k][0] < e && e > b) { a[k] += ia[i] / vu[i]; c[k] += co[i] / vu[i]; q[k]++; } });
  const juge = mots.map((_, i) => c[i] / Math.max(1, q[i]) <= C.cote); const nj = juge.filter(Boolean).length;
  if (nj < C.min) return { verdict: 'injugeable', mots: nj };
  const seuil = mots.length < C.court ? C.seuilCourt : C.seuil, alerte = score > seuil;
  const marques = mots.map((_, i) => alerte && juge[i] && a[i] / Math.max(1, q[i]) > C.mot);
  return { verdict: !alerte ? 'humain' : part >= C.genere ? 'genere' : 'retouche', score, seuil, part: alerte ? part : 0, mots: mots.length,
    passages: reporter(original, t, mots, marques) };
}
/* Le détecteur lit un texte normalisé. On retrouve chaque mot marqué dans le texte d'origine. */
const cle = s => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').toLowerCase();
function reporter(o, t, mots, marques) {
  const O = [...o.matchAll(/[\p{L}\p{N}_]+/gu)].map(m => [m.index, m.index + m[0].length, cle(m[0])]);
  const out = []; let j = 0, avant = -2;
  mots.forEach(([b, e], i) => {
    const w = cle(t.slice(b, e)); let k = j; while (k < O.length && k < j + 25 && O[k][2] !== w) k++;
    if (k >= O.length || O[k][2] !== w) return;
    if (marques[i]) { if (avant === i - 1 && out.length) out.at(-1)[1] = O[k][1]; else out.push([O[k][0], O[k][1]]); avant = i; }
    j = k + 1;
  });
  return out;
}
onmessage = async ({ data }) => {
  try { postMessage({ type: 'fini', id: data.id, resultat: await analyser(data.texte) }); }
  catch (e) { postMessage({ type: 'erreur', id: data.id, reseau: e.message === 'reseau', message: String(e.message || e) }); }
};
