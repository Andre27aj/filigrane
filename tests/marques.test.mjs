/* node --test tests/marques.test.mjs */
import test from 'node:test'; import assert from 'node:assert/strict';
import { chercherMarques as c, autour } from '../js/marques.js'; import { EXEMPLE } from '../js/contenu.js';
const noms = t => c(t).map(m => m.nom);
const balises = s => [...s].map(x => String.fromCodePoint(0xe0000 + x.charCodeAt(0))).join('');
test('texte français propre : rien', () => { for (const t of [EXEMPLE,
  "Vraiment\u202f? Oui\u202f! Il a dit\u202f: «\u202fvenez\u202f» à 10\u202f000 personnes, soit 45\u202f% et 12\u202fkm.",
  "\ufeffDébut 👩‍💻 ❤️ 1️⃣ 🏴\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f} 👍🏽 fin", 'می‌خواهم क्‍ष', "L'angle α et Москва, la citerne, un turnover.", 'Voir https://exemple.fr/?utm_source=newsletter'])
  assert.deepEqual(noms(t), [], t); });
test('restes techniques', () => {
  assert.match(noms('Texte :contentReference[oaicite:0]{index=0}.')[0], /ChatGPT/);
  assert.match(noms('Texte citeturn0search1.')[0], /ChatGPT/);
  assert.match(noms('Texte \ue200cite\ue202turn0search1\ue201.')[0], /ChatGPT/);
  assert.match(noms('Voir https://a.fr/?utm_source=chatgpt.com')[0], /ChatGPT/);
  assert.match(noms('[cite_start]Le chat dort [cite: 1, 2].')[0], /Gemini/);
  assert.match(noms('Source【4†source】')[0], /ChatGPT/); });
test('message caché décodé', () => { const m = c('Bon' + balises('genere par IA') + 'jour'); assert.equal(m[0].niveau, 'fort'); assert.match(m[0].mot, /genere par IA/);
  const vs = [...new TextEncoder().encode('salut')].map(b => String.fromCodePoint(b < 16 ? 0xfe00 + b : 0xe0100 + b - 16)).join(''); assert.match(c('a' + vs + 'b')[0].mot, /salut/); });
test('invisibles, fausses lettres, espaces', () => {
  assert.deepEqual(noms('bon\u200bjour'), ['Caractères invisibles']);
  assert.deepEqual(noms('a' + '\u200b\u200c'.repeat(8) + 'b'), ['Suite de caractères invisibles']);
  assert.deepEqual(noms('un p\u0430pier'), ['Fausses lettres']);
  assert.deepEqual(noms('un\u202fgrand\u202fchat'), ['Espaces fines entre des mots']);
  assert.deepEqual(noms('un\u202echat'), ["Sens d'écriture forcé"]); });
test('phrase oubliée', () => assert.equal(noms("En tant que modèle de langage, je ne peux pas.").length, 1));
test('passages coupés autour des marques', () => assert.deepEqual(autour([[0, 10], [20, 30]], [[4, 5], [18, 22]]), [[0, 4], [5, 10], [22, 30]]));
