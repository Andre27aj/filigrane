/* Dialogue avec l'Ollama installé sur l'ordinateur de la personne. */
const CLE = 'filigrane.ollama';
const lire = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
export const adresse = () => lire(CLE, 'http://localhost:11434');
export const changerAdresse = u => ecrire(CLE, u);
export const modeleChoisi = () => lire('filigrane.modele', '');
export const choisirModele = m => ecrire('filigrane.modele', m);

/* Les modèles « cloud » d'Ollama envoient le texte sur un serveur : on les écarte. */
const local = m => !/[:-]cloud$/.test(m.name) && !m.remote_host && !m.remote_model;

export async function etat() {
  const u = adresse();
  try {
    const r = await fetch(u + '/api/tags', { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return { etat: r.status === 403 ? 'refuse' : 'absent', modeles: [] };
    const tous = (await r.json()).models || [];
    const modeles = tous.filter(local).filter(m => !/embed|bge-|minilm/i.test(m.name)).map(m => ({ id: m.name, taille: m.size }));
    return { etat: modeles.length ? 'pret' : 'vide', modeles };
  } catch {
    /* Une réponse illisible veut dire qu'Ollama tourne mais n'accepte pas ce site. */
    try { await fetch(u + '/', { mode: 'no-cors', signal: AbortSignal.timeout(4000) }); return { etat: 'refuse', modeles: [] }; }
    catch { return { etat: 'absent', modeles: [] }; }
  }
}
export class ErreurOllama extends Error {}

export async function demander({ modele, systeme, message, schema, signal, surTexte, ctx = 8192 }) {
  const corps = { model: modele, stream: true, think: false, format: schema, options: { temperature: 0, num_ctx: ctx },
    messages: [{ role: 'system', content: systeme }, { role: 'user', content: message }] };
  const envoyer = () => fetch(adresse() + '/api/chat', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  let r;
  try { r = await envoyer(); if (r.status === 400 && /think/i.test(await r.clone().text())) { delete corps.think; r = await envoyer(); } }
  catch (e) { if (e.name === 'AbortError') throw e; throw new ErreurOllama("Ollama ne répond plus. Vérifie qu'il est ouvert, puis relance."); }
  if (!r.ok) {
    const t = await r.text(); let m = t; try { m = JSON.parse(t).error; } catch {}
    if (r.status === 404) throw new ErreurOllama(`Le modèle ${modele} n'est pas installé. Va dans « Installer ».`);
    if (/memory/i.test(m)) throw new ErreurOllama(`Pas assez de mémoire pour ${modele}. Prends un modèle plus petit dans « Choisir son IA ».`);
    throw new ErreurOllama('Ollama a renvoyé une erreur : ' + m);
  }
  let s = '', fin = '';
  await lignes(r, o => { if (o.error) throw new ErreurOllama('Ollama a renvoyé une erreur : ' + o.error); s += o.message?.content || ''; if (o.done) fin = o.done_reason; surTexte?.(s); });
  if (fin === 'length') throw new ErreurOllama("L'IA s'est arrêtée avant la fin. Essaie avec un texte plus court.");
  try { return JSON.parse(s.replace(/^```(?:json)?|```$/g, '').trim()); }
  catch { throw new ErreurOllama("L'IA a répondu dans un format illisible. Relance, ou essaie un autre modèle."); }
}
/* Libère la mémoire occupée par l'IA. Elle se rechargera à la prochaine demande. */
export async function liberer(modele) { try { await fetch(adresse() + '/api/generate', { method: 'POST', body: JSON.stringify({ model: modele, keep_alive: 0 }), signal: AbortSignal.timeout(8000) }); } catch {} }
export async function installer(modele, surAvance, signal) {
  let r;
  try { r = await fetch(adresse() + '/api/pull', { method: 'POST', signal, body: JSON.stringify({ model: modele }) }); }
  catch (e) { if (e.name === 'AbortError') throw e; throw new ErreurOllama('Ollama ne répond pas. Vérifie la connexion plus haut.'); }
  if (!r.ok) throw new ErreurOllama('Téléchargement refusé par Ollama. Mets Ollama à jour, puis réessaie.');
  const parts = new Map(); let ok = false;
  await lignes(r, o => {
    if (o.error) throw new ErreurOllama('Téléchargement interrompu : ' + o.error);
    if (o.total) parts.set(o.digest, [o.completed || 0, o.total]);
    if (o.status === 'success') ok = true;
    let a = 0, b = 0; for (const [x, y] of parts.values()) { a += x; b += y; }
    surAvance(b ? a / b : 0, a, b);
  });
  if (!ok) throw new ErreurOllama('Téléchargement interrompu. Relance : il reprendra où il en était.');
}
async function lignes(r, f) {
  const l = r.body.getReader(), d = new TextDecoder(); let b = '';
  for (;;) { const { done, value } = await l.read(); b += done ? d.decode() : d.decode(value, { stream: true });
    const p = b.split('\n'); b = done ? '' : p.pop();
    for (const x of p) if (x.trim()) f(JSON.parse(x)); if (done) break; }
}
