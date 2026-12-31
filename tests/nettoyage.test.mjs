/* node --test tests/nettoyage.test.mjs */
import test from 'node:test'; import assert from 'node:assert/strict';
import { enleverTraces as e, fidele } from '../js/nettoyage.js'; import { chercherMarques } from '../js/marques.js'; import { EXEMPLE } from '../js/contenu.js';
test('un texte propre ne change pas', () => { for (const t of [EXEMPLE, 'Vraiment\u202f? 45\u202f% des 10\u202f000 votes.\n- un\n- deux\n\nMerci ❤️ à toi, 2 * 3 = 6', 'https://a.fr/?utm_source=lettre&x=1']) assert.deepEqual(e(t), { texte: t, faits: [], aRelire: false }); });
test('tout part, le texte reste', () => {
  const r = e('## Bilan\n🚀 **Le chat** d\u200bort\u202fbien :contentReference[oaicite:0]{index=0}. Un p\u0430pier [cite: 1].\n* https://a.fr/p?utm_source=chatgpt.com et https://a.fr/?utm_source=chatgpt.com&x=1#h');
  assert.equal(r.texte, 'Bilan\nLe chat dort bien. Un papier.\n- https://a.fr/p et https://a.fr/?x=1#h'); assert.deepEqual(chercherMarques(r.texte), []); assert.ok(r.faits.length >= 6); });
test("phrase d'IA : signalée, pas supprimée", () => { const t = 'En tant que modèle de langage, je dors.'; assert.deepEqual(e(t), { texte: t, faits: [], aRelire: true }); });
test('réécriture fidèle', () => { const o = 'En 2024, la ville de Lyon a construit 12 écoles, ce qui constitue un véritable levier pour les familles du quartier.';
  assert.ok(fidele(o, 'En 2024, la ville de Lyon a construit 12 écoles. Ça aide les familles du quartier.'));
  assert.ok(!fidele(o, 'La ville de Lyon a construit 12 écoles. Ça aide les familles du quartier.')); assert.ok(!fidele(o, 'En 2024, la ville de Lyon a construit 12 écoles et 3 parcs. Ça aide les familles du quartier.')); });
