import { INSTRUCTIONS, MODELES, PALIERS, EXEMPLE } from './contenu.js';
import { MESURES } from './mesures.js';
import * as O from './ollama.js';
import { mots, phrases, mesurer, estFrancais } from './indices.js';
import { chercherMarques, autour } from './marques.js';
import { verifierRegles } from './regles.js';
import { morceaux, comparer, nettoyer, tropChange } from './correction.js';
import { comparerSources, phrasesAChercher } from './plagiat.js';
import { lireFichier, lireAvecIndices } from './fichiers.js';
import { indicesCollage } from './provenance.js';
import { ouvrirDocument } from './document.js';
import { enleverTraces, fidele } from './nettoyage.js';
import { FICHES } from './fiches.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const h = (tag, props = {}, ...enf) => { const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) if (k === 'classe') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
  e.append(...enf.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
const memo = { lire: (k, d) => { try { return JSON.parse(localStorage.getItem('filigrane.' + k)) ?? d; } catch { return d; } }, ecrire: (k, v) => { try { localStorage.setItem('filigrane.' + k, JSON.stringify(v)); return true; } catch { return false; } }, oter: k => { try { localStorage.removeItem('filigrane.' + k); } catch {} } };
const nb = (n, un, des) => `${n.toLocaleString('fr-FR')} ${n > 1 ? des : un}`;
const pct = x => x > 0 && x < 0.01 ? 'moins de 1 %' : Math.round(x * 100) + ' %';
const go = o => o >= 1e9 ? (o / 1e9).toFixed(1).replace('.', ',') + ' Go' : Math.round(o / 1e6) + ' Mo';
const mettre = (z, ...enf) => z.replaceChildren(...enf.flat().filter(x => x !== null && x !== undefined && x !== false));
const erreur = m => h('div', { classe: 'avis', role: 'alert' }, h('p', {}, m));
const consigne = k => memo.lire('consigne.' + k, null) || INSTRUCTIONS[k].texte;
async function copier(t, b) { const a = b.textContent; let ok = true;
  try { await navigator.clipboard.writeText(t); } catch { const z = h('textarea', { style: 'position:fixed;opacity:0' }); z.value = t; document.body.append(z); z.select(); ok = document.execCommand('copy'); z.remove(); }
  b.textContent = ok ? 'Copié' : 'Copie bloquée'; setTimeout(() => { b.textContent = a; }, 1600); }

/* ---------- Pages ---------- */
const PAGES = ['verifier', 'installer', 'choisir', 'instructions', 'comprendre'];
$('[data-page=comprendre]').innerHTML = FICHES;
function page(focus) {
  const p = location.hash.slice(1); if (p && !PAGES.includes(p)) return;
  const q = p || 'verifier';
  $$('[data-page]').forEach(s => { s.hidden = s.dataset.page !== q; });
  $$('nav a').forEach(a => { if (a.hash === '#' + q) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current'); });
  if (focus) { scrollTo(0, 0); $('#contenu').focus({ preventScroll: true }); }
  if (q === 'installer') rafraichir();
}
addEventListener('hashchange', () => page(true));

/* ---------- Texte ---------- */
const zone = $('#texte'), lecture = $('#lecture');
let mode = 'ia', travail = null, version = 0;
const resultats = { ia: null, grammaire: null, plagiat: null, nettoyer: null };
function empreinte() {
  /* Chaque phrase est une vague : sa largeur et sa hauteur suivent le nombre de mots. */
  const L = phrases(zone.value.slice(0, 40000)).map(p => mots(p.texte).length).slice(0, 60), svg = $('#empreinte');
  const S = L.length ? L : [12, 12, 12, 12, 12, 12], max = Math.max(24, ...S), tot = S.reduce((a, b) => a + Math.sqrt(b), 0);
  const brins = 9; let d = '';
  for (let k = 0; k < brins; k++) { const f = (k / (brins - 1)) * 2 - 1; let x = 0; d += 'M0 42';
    S.forEach((n, i) => { const w = Math.sqrt(n) / tot * 800, a = 50 * (n / max) * f * (i % 2 ? -1 : 1) * (L.length ? 1 : 0.35); d += `C${(x + w * .35).toFixed(1)} ${(42 - a).toFixed(1)} ${(x + w * .65).toFixed(1)} ${(42 - a).toFixed(1)} ${(x + w).toFixed(1)} 42`; x += w; }); }
  svg.innerHTML = `<path d="${d}"/>`;
}
function compter() { const n = mots(zone.value).length; $('#compte').textContent = n ? nb(n, 'mot', 'mots') : ''; $('#effacer').hidden = !zone.value; $('#exemple').hidden = !!zone.value; }
let minuteur;
function change() { version++; arreter(); for (const k in resultats) resultats[k] = null; $$('.resultat').forEach(r => r.replaceChildren()); compter(); clearTimeout(minuteur); minuteur = setTimeout(empreinte, 120); }
zone.addEventListener('input', change);
/* Ce que raconte le fichier ouvert ou le texte collé. Oublié dès que tout le texte est remplacé. */
const VIDE = { indices: [], faits: '' }; let source = VIDE;
zone.addEventListener('beforeinput', () => { if (zone.selectionStart === 0 && zone.selectionEnd === zone.value.length) source = VIDE; });
zone.addEventListener('paste', e => { const tout = zone.selectionStart === 0 && zone.selectionEnd === zone.value.length, I = indicesCollage(e.clipboardData?.getData('text/html'));
  if (tout) source = VIDE;
  /* « beforeinput » passe juste après : on ajoute les indices une fois le texte en place. */
  if (I.length) setTimeout(() => { const deja = tout ? VIDE : source, noms = new Set(deja.indices.map(i => i.nom)); source = { ...deja, indices: [...deja.indices, ...I.filter(i => !noms.has(i.nom))] }; }); });
/* Le fichier Word affiché tel quel. Il ne sert plus dès que le texte est modifié. */
const papier = $('#papier'); let doc = null; const docOk = t => doc && t === doc.texte;
function poser(t, s = VIDE, d = null) { source = s; doc = d; zone.value = t; change(); repos(); zone.scrollTop = 0; }
/* Vue sans surlignage : le document s'il y en a un, sinon la zone où l'on écrit. */
function repos() { if (docOk(zone.value)) { doc.montrer(); montrer(true); } else editer(); }
function editer() { lecture.hidden = papier.hidden = true; zone.hidden = false; $('#modifier').hidden = true; }
function montrer(surDoc = false) { lecture.hidden = surDoc; papier.hidden = !surDoc; zone.hidden = true; $('#modifier').hidden = false; }
$('#modifier').onclick = () => { editer(); zone.focus(); };
$('#effacer').onclick = () => { poser(''); zone.focus(); };
$('#exemple').onclick = () => poser(EXEMPLE);
$('#ouvrir').onclick = () => $('#fichier').click();
$('#fichier').onchange = e => { ouvrir(e.target.files[0]); e.target.value = ''; };
async function ouvrir(f) { if (!f) return; $('#compte').textContent = 'Lecture du fichier…';
  try { const { texte, ...s } = await lireAvecIndices(f); let d = null;
    if (/\.docx$/i.test(f.name)) try { d = await ouvrirDocument(f, papier); } catch (x) { console.warn('Mise en page illisible, texte seul', x); }
    if (d) brancherPapier(); poser(d ? d.texte : texte, s, d); } catch (e) { compter(); $('#r-' + mode).replaceChildren(erreur(e.message)); } }
const feuille = $('#feuille');
['dragover', 'dragleave', 'drop'].forEach(t => feuille.addEventListener(t, e => { if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); feuille.classList.toggle('depot', t === 'dragover'); if (t === 'drop') ouvrir(e.dataTransfer.files[0]); }));

/* Affiche le texte avec des zones surlignées et cliquables. */
function surligner(t, zones) {
  if (docOk(t)) { doc.montrer(zones); return montrer(true); }
  const N = []; let p = 0;
  for (const z of [...zones].sort((a, b) => a.debut - b.debut)) { if (z.debut < p) continue; N.push(t.slice(p, z.debut)); N.push(h('mark', { classe: z.classe, ...(z.cible ? { tabindex: 0, role: 'button', 'data-cible': z.cible, title: z.titre } : {}) }, t.slice(z.debut, z.fin))); p = z.fin; }
  N.push(t.slice(p)); lecture.replaceChildren(...N); montrer();
}
function relier(id, versTexte) {
  [...$$('.actif'), ...(papier.shadowRoot?.querySelectorAll('.actif') || [])].forEach(x => x.classList.remove('actif'));
  const c = document.getElementById(id), m = (papier.hidden ? lecture : papier.shadowRoot).querySelector(`[data-cible="${id}"]`); c?.classList.add('actif'); m?.classList.add('actif');
  (versTexte ? m : c)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
const auClic = e => { const m = e.target.closest?.('[data-cible]'); if (m) relier(m.dataset.cible); }, auClavier = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.cible) { e.preventDefault(); relier(e.target.dataset.cible); } };
lecture.addEventListener('click', auClic); lecture.addEventListener('keydown', auClavier);
function brancherPapier() { const o = papier.shadowRoot; o.onclick = auClic; o.onkeydown = auClavier; }

/* ---------- Onglets ---------- */
function onglet(m) { mode = m; $$('[data-mode]').forEach(b => { const o = b.dataset.mode === m; b.setAttribute('aria-selected', o); b.tabIndex = o ? 0 : -1; $('#p-' + b.dataset.mode).hidden = !o; }); resultats[m] ? resultats[m]() : repos(); }
$$('[data-mode]').forEach((b, i, L) => { b.onclick = () => onglet(b.dataset.mode); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = L[(i + d + L.length) % L.length]; onglet(n.dataset.mode); n.focus(); } }; });
function arreter() { travail?.abort(); travail = null; }
function manque(r) { if (zone.value.trim()) return false; r.replaceChildren(erreur('Colle un texte ou ouvre un fichier pour commencer.')); editer(); zone.focus(); return true; }
const avance = () => { const i = h('i'), t = h('p', { classe: 'aide' }, 'Préparation…'); return { boite: h('div', {}, t, h('div', { classe: 'barre' }, i)), dire: (m, p) => { t.textContent = m; if (p !== undefined) i.style.width = Math.max(2, p * 100) + '%'; } }; };

/* ---------- Traces d'IA ---------- */
let ouvrier, attente = new Map(), num = 0, surAvance;
/* Le détecteur et l'IA d'Ollama ne tiennent pas toujours ensemble dans 8 Go : on ferme l'un avant d'ouvrir l'autre. */
function fermerDetecteur() { if (ouvrier && !attente.size) { ouvrier.terminate(); ouvrier = null; } }
async function detecter(texte) {
  if (!ouvrier && ram <= 8 && pret()) await O.liberer(modele());
  if (!ouvrier) { ouvrier = new Worker('js/detecteur.worker.js', { type: 'module' });
    ouvrier.onmessage = ({ data: d }) => { const a = attente.get(d.id);
      if (d.type === 'fini') { attente.delete(d.id); a.ok(d.resultat); } else if (d.type === 'erreur') { attente.delete(d.id); a.ko(d); } else surAvance?.(d); };
    ouvrier.onerror = e => { e.preventDefault(); for (const a of attente.values()) a.ko({ message: e.message || 'moteur' }); attente.clear(); ouvrier.terminate(); ouvrier = null; }; }
  return new Promise((ok, ko) => { attente.set(++num, { ok, ko }); ouvrier.postMessage({ id: num, texte }); });
}
const VERDICTS = { humain: ['Rien de suspect', "Le détecteur n'a pas trouvé de trace nette d'IA."], retouche: ["Sans doute un mélange", "Le détecteur pense qu'une IA a écrit ou réécrit une partie du texte."], genere: ['Ressemble à un texte d’IA', 'Le détecteur pense que la plus grande partie vient d’une IA.'] };
$('#go-ia').onclick = async e => {
  const r = $('#r-ia'), t = zone.value; if (manque(r)) return;
  if (mots(t).length < 50) { resultats.ia = () => { r.replaceChildren(filigranes(t), erreur(`Il faut au moins 50 mots pour juger le style. Ton texte en a ${mots(t).length}.`)); montrerMarques(t); }; return resultats.ia(); }
  if (!estFrancais(t)) { resultats.ia = () => { r.replaceChildren(filigranes(t), erreur("Ce détecteur ne lit que le français. Sur une autre langue, son résultat n'aurait pas de valeur."), mesures(t)); montrerMarques(t); }; return resultats.ia(); }
  const v = version, b = e.currentTarget, a = avance(); b.disabled = true; r.replaceChildren(a.boite);
  surAvance = d => d.type === 'telecharge' ? a.dire(`Premier lancement : téléchargement du détecteur (${Math.round(d.part * 164)} Mo sur 164)`, d.part) : d.type === 'demarre' ? a.dire('Démarrage du détecteur…', 1) : a.dire('Lecture du texte…', d.part);
  try { const x = await detecter(t); if (v !== version) return;
    resultats.ia = () => afficherIa(t, x); if (mode === 'ia') afficherIa(t, x); }
  catch (x) { if (v === version) r.replaceChildren(filigranes(t), erreur(x.reseau ? 'Le détecteur ne se télécharge pas. Vérifie ta connexion, puis relance.' : 'Le détecteur ne démarre pas dans ce navigateur. Mets-le à jour, ou essaie Chrome, Edge ou Firefox sur ordinateur.'), mesures(t)); console.error(x); }
  finally { b.disabled = false; }
};
/* Filigranes lisibles sans clé : le résultat est un fait, on le sépare de l'avis du détecteur. */
const zonesMarques = t => chercherMarques(t).flatMap((m, i) => m.zones.map(([a, b]) => ({ debut: a, fin: b, classe: 'marque-ia' + (/[^\p{Cf}\p{Zs}\p{Mn}\p{Co}]/u.test(t.slice(a, b)) ? '' : ' cachee'), cible: 'm' + i, titre: m.nom })));
function montrerMarques(t) { const Z = zonesMarques(t); Z.length ? surligner(t, Z) : repos(); }
function filigranes(t) { const M = chercherMarques(t), S = source.indices;
  return h('div', { classe: 'filigranes' }, h('h3', {}, 'Filigranes et traces cachées'),
    M.length || S.length ? h('ul', { classe: 'cartes' }, S.map(i => h('li', { classe: i.niveau }, h('span', { classe: 'etiq' }, i.nom), h('p', {}, i.mot))), M.map((m, i) => h('li', { id: 'm' + i, classe: m.niveau }, h('span', { classe: 'etiq' }, m.nom, ' ', h('small', {}, nb(m.zones.length, 'fois', 'fois'))), h('p', {}, m.mot), h('button', { type: 'button', classe: 'lien', onclick: () => relier('m' + i, true) }, 'Voir dans le texte'))))
      : h('p', {}, 'Aucune marque lisible dans ce texte.'),
    source.faits ? h('p', { classe: 'aide' }, `Fichier ${source.faits}.`) : null, source.rate ? h('p', { classe: 'aide' }, "Les informations de ce fichier n'ont pas pu être lues.") : null,
    h('p', { classe: 'aide' }, 'Gemini, ChatGPT et Claude peuvent aussi cacher un filigrane dans le choix des mots. Seul leur fabricant peut le lire. ', h('a', { href: '#comprendre' }, 'Pourquoi\u00a0?'))); }
function mesures(t) { const { indices } = mesurer(t); if (!indices.length) return h('div');
  return h('div', {}, h('h3', {}, 'Le style, mesuré sans IA'), h('p', { classe: 'aide' }, 'Ces mesures aident à relire. Elles ne changent pas le résultat du détecteur.'), h('ul', { classe: 'mesures' }, indices.map(i => h('li', { classe: i.note ? 'note' : '' }, h('div', {}, h('span', {}, i.nom), h('span', {}, i.valeur)), h('p', {}, i.mot))))); }
let explication = null;
function afficherIa(t, x) {
  const r = $('#r-ia');
  if (x.verdict === 'court' || x.verdict === 'injugeable') { r.replaceChildren(filigranes(t), erreur(`Il reste seulement ${nb(x.mots, 'mot exploitable', 'mots exploitables')} une fois les listes, liens et codes écartés. Il en faut 50.`), mesures(t)); return montrerMarques(t); }
  const [titre, mot] = VERDICTS[x.verdict], alerte = x.verdict !== 'humain';
  const zoneExp = h('div'), bouton = h('button', { type: 'button', classe: 'second', onclick: () => expliquer(t, x, zoneExp, bouton) }, "Demander à mon IA d'expliquer");
  mettre(r, h('p', { classe: 'score' }, h('strong', {}, pct(x.part)), h('span', {}, 'du texte semble écrit par une IA')),
    h('div', { classe: 'jauge', 'aria-hidden': 'true' }, h('i', { classe: 'v', style: `width:${x.part * 100}%` }), h('i', { classe: 'g', style: `width:${100 - x.part * 100}%` })),
    h('p', { classe: 'legende deux' }, h('span', {}, 'IA'), h('span', {}, 'Humain')),
    h('p', { classe: 'verdict' }, titre), h('p', {}, mot),
    h('p', { classe: 'legende' }, "C'est une part du texte, pas la probabilité qu'une IA l'ait écrit."),
    x.mots < 100 ? h('p', { classe: 'aide' }, 'Texte court : le résultat est moins sûr en dessous de 100 mots.') : null,
    h('div', { classe: 'avis' }, h('p', {}, alerte ? "C'est un indice, pas une preuve. Un texte humain très scolaire ou universitaire peut être signalé à tort." : "Un texte d'IA bien repris à la main peut passer. Ce résultat ne garantit rien.")),
    h('div', { classe: 'rangee' }, bouton), zoneExp, filigranes(t), mesures(t));
  const Z = zonesMarques(t); if (Z.length || source.indices.length) r.prepend(r.querySelector('.filigranes'));
  surligner(t, [...autour(x.passages, Z.map(z => [z.debut, z.fin])).map(([a, b]) => ({ debut: a, fin: b, classe: 'fixe' })), ...Z]);
  if (explication?.t === t) explication.rendre(zoneExp);
}
async function expliquer(t, x, z, b) {
  if (!exigerOllama(z)) return; const v = version; b.disabled = true; const a = avance(); z.replaceChildren(a.boite); a.dire("Ton IA relit le texte. La première fois, elle met un moment à démarrer.");
  travail = new AbortController();
  try {
    const court = t.split(/(?<=\s)/).slice(0, 1200).join('');
    const o = await O.demander({ modele: modele(), systeme: consigne('ia'), message: 'Texte à relire :\n\n' + court, signal: travail.signal,
      schema: { type: 'object', properties: { passages: { type: 'array', maxItems: 5, items: { type: 'object', properties: { citation: { type: 'string' }, indice: { type: 'string' }, explication: { type: 'string' } }, required: ['citation', 'indice', 'explication'] } } }, required: ['passages'] } });
    if (v !== version) return; const plat = s => s.replace(/[’]/g, "'").replace(/\s+/g, ' ').toLowerCase().trim(), T = plat(t);
    /* On jette les citations inventées. */
    const vus = new Set(), P = (o.passages || []).filter(p => { const c = plat(p.citation || '').replace(/^["'«\s]+|["'»\s.…]+$/g, ''); if (c.length < 6 || !T.includes(c) || vus.has(c)) return false; vus.add(c); return true; });
    explication = { t, rendre: y => y.replaceChildren(h('h3', {}, 'Ce que ton IA remarque'), P.length ? h('ul', { classe: 'cartes' }, P.map(p => h('li', {}, h('span', { classe: 'etiq' }, p.indice), h('blockquote', {}, p.citation), h('p', {}, p.explication)))) : h('p', {}, "Elle n'a rien trouvé de net."), h('p', { classe: 'aide' }, "Elle décrit le style. Elle ne sait pas qui a écrit le texte.")) };
    explication.rendre(z);
  } catch (e) { if (e.name !== 'AbortError') z.replaceChildren(erreur(e.message)); else z.replaceChildren(); } finally { b.disabled = false; }
}

/* ---------- Grammaire ---------- */
let G = null;
$('#go-grammaire').onclick = async e => {
  const r = $('#r-grammaire'), t = zone.value, b = e.currentTarget;
  if (travail && b.dataset.actif) { travail.abort(); return; }
  if (manque(r)) return;
  const regles = verifierRegles(t);
  if (!pret()) { resultats.grammaire = () => afficherRegles(t, regles); return afficherRegles(t, regles); }
  fermerDetecteur();
  const M = morceaux(t), v = version, a = avance(), total = M.filter(m => m.texte.trim()).length; let fait = 0; const dep = Date.now();
  G = { t, seg: [], rates: 0, arret: false }; travail = new AbortController(); const sig = travail.signal; b.textContent = 'Arrêter'; b.dataset.actif = 1; r.replaceChildren(a.boite);
  a.dire("Ton IA démarre. C'est plus long la première fois.", 0);
  try {
    for (const m of M) {
      if (m.texte.trim()) {
        const n = m.texte.length;
        const o = await O.demander({ modele: modele(), systeme: consigne('grammaire'), message: 'Texte à corriger :\n\n' + m.texte, signal: sig, schema: { type: 'object', properties: { texte_corrige: { type: 'string' } }, required: ['texte_corrige'] },
          surTexte: s => a.dire(total > 1 ? `Partie ${fait + 1} sur ${total}` : 'Correction en cours…', (fait + Math.min(1, s.length / n)) / total) });
        const c = nettoyer(m.texte, String(o.texte_corrige ?? ''));
        if (!c.trim() || tropChange(m.texte, c)) { G.rates++; G.seg.push({ type: 'egal', texte: m.texte }); } else G.seg.push(...comparer(m.texte, c));
        fait++;
      }
      G.seg.push({ type: 'egal', texte: m.suite });
    }
  } catch (x) { if (v !== version) return; if (x.name === 'AbortError') { const lu = G.seg.reduce((s, z) => s + (z.texte ?? z.avant).length, 0); G.seg.push({ type: 'egal', texte: t.slice(lu) }); G.arret = true; } else { r.replaceChildren(erreur(x.message)); G = null; return; } }
  finally { b.textContent = 'Corriger le texte'; delete b.dataset.actif; if (travail?.signal === sig) travail = null; }
  if (v !== version) return;
  G.duree = Date.now() - dep; G.seg.filter(s => s.type === 'change').forEach((s, i) => { s.id = 'c' + i; });
  resultats.grammaire = afficherGrammaire; if (mode === 'grammaire') afficherGrammaire();
};
const texteFinal = () => G.seg.map(s => s.type === 'egal' ? s.texte : s.etat === 'accepte' ? s.apres : s.avant).join('');
/* Montre les changements proposés dans le texte ou dans le document. */
function montrerSegments(t, seg) {
  if (docOk(t)) { let p = 0; const Z = []; for (const s of seg) { const n = (s.texte ?? s.avant).length; if (s.type === 'change') Z.push({ debut: p, fin: p + n, classe: 'chg ' + s.etat, cible: s.id, titre: 'Voir la correction', apres: s.etat === 'refuse' ? '' : s.apres, remplace: s.etat === 'accepte' }); p += n; } doc.montrer(Z); montrer(true); }
  else { lecture.replaceChildren(...seg.map(s => s.type === 'egal' ? s.texte : h('span', { classe: 'chg ' + s.etat, 'data-cible': s.id, tabindex: 0, role: 'button', title: 'Voir la correction' }, s.etat === 'propose' ? [s.avant && h('del', {}, s.avant), s.apres && h('ins', {}, (s.avant.trim() ? ' ' : '') + s.apres.trimEnd())] : s.etat === 'accepte' ? s.apres || '\u200b' : s.avant || '\u200b'))); montrer(); }
}
function afficherGrammaire() {
  const C = G.seg.filter(s => s.type === 'change'), r = $('#r-grammaire'), reste = C.filter(s => s.etat === 'propose').length, acc = C.filter(s => s.etat === 'accepte').length;
  montrerSegments(G.t, G.seg);
  const tout = etat => { C.forEach(s => { if (s.etat === 'propose' || etat === 'propose') s.etat = etat; }); afficherGrammaire(); };
  const cop = h('button', { type: 'button', classe: 'second', onclick: () => copier(texteFinal(), cop) }, 'Copier le texte');
  mettre(r, h('p', { classe: 'verdict' }, C.length ? nb(C.length, 'correction proposée', 'corrections proposées') : G.arret ? 'Analyse arrêtée' : 'Aucune faute trouvée'),
    C.length ? h('p', { classe: 'aide' }, reste ? `${nb(acc, 'acceptée', 'acceptées')}, ${reste} à décider.` : `Tout est décidé : ${nb(acc, 'acceptée', 'acceptées')}, ${nb(C.length - acc, 'refusée', 'refusées')}.`) : h('p', {}, "Relis quand même une fois : une petite IA laisse passer des fautes."),
    G.rates ? h('div', { classe: 'avis' }, h('p', {}, `${nb(G.rates, "partie n'a pas été corrigée", "parties n'ont pas été corrigées")} : l'IA réécrivait au lieu de corriger. Essaie un modèle plus gros.`)) : null,
    h('div', { classe: 'rangee' }, reste ? h('button', { type: 'button', classe: 'second', onclick: () => tout('accepte') }, 'Tout accepter') : null, C.length && !reste ? h('button', { type: 'button', classe: 'second', onclick: () => tout('propose') }, 'Revenir au début') : null, cop, acc ? h('button', { type: 'button', classe: 'lien', onclick: () => { const x = texteFinal(); poser(x); } }, 'Continuer avec ce texte') : null),
    h('ul', { classe: 'cartes' }, C.map(carte)));
}
function carte(s) {
  const dit = h('div'); if (s.pourquoi) dit.append(h('p', {}, s.pourquoi));
  const regler = etat => { s.etat = s.etat === etat ? 'propose' : etat; const y = $('.panneau').scrollTop; afficherGrammaire(); $('.panneau').scrollTop = y; document.getElementById(s.id)?.querySelector('button').focus({ preventScroll: true }); };
  const vis = x => x === '' ? '(rien)' : /^\s+$/.test(x) ? '(espace)' : x;
  const pq = h('button', { type: 'button', classe: 'lien', onclick: () => pourquoi(s, dit, pq) }, 'Pourquoi\u00a0?');
  return h('li', { id: s.id }, h('button', { type: 'button', classe: 'lien', style: 'text-decoration:none;color:inherit;text-align:left;padding:0', onclick: () => relier(s.id, true) }, h('q', {}, h('del', {}, vis(s.avant)), '  ', h('ins', {}, vis(s.apres)))),
    h('div', { classe: 'outils' }, h('button', { type: 'button', classe: 'lien', 'aria-pressed': s.etat === 'accepte', onclick: () => regler('accepte') }, s.etat === 'accepte' ? 'Acceptée, annuler' : 'Accepter'), h('button', { type: 'button', classe: 'lien', 'aria-pressed': s.etat === 'refuse', onclick: () => regler('refuse') }, s.etat === 'refuse' ? 'Refusée, annuler' : 'Refuser'), s.pourquoi ? null : pq), dit);
}
async function pourquoi(s, z, b) {
  if (!exigerOllama(z)) return; b.disabled = true; b.textContent = 'Ton IA cherche…';
  const i = G.seg.indexOf(s), av = G.seg.slice(Math.max(0, i - 8), i).map(x => x.texte ?? x.apres).join('').split(/(?<=[.!?])\s/).at(-1).slice(-220), ap = G.seg.slice(i + 1, i + 9).map(x => x.texte ?? x.apres).join('').split(/(?<=[.!?])\s/)[0].slice(0, 160);
  try { const o = await O.demander({ modele: modele(), systeme: "Tu es professeur de français. Tu expliques une correction en une ou deux phrases simples, en nommant la règle. Si la correction te semble inutile ou fausse, dis-le.", message: `Phrase corrigée : ${av}${s.apres}${ap}\nCorrection : « ${s.avant} » devient « ${s.apres} ».\nExplique pourquoi.`, ctx: 2048, schema: { type: 'object', properties: { explication: { type: 'string' } }, required: ['explication'] } }); s.pourquoi = o.explication; z.replaceChildren(h('p', {}, s.pourquoi)); b.remove(); }
  catch (e) { z.replaceChildren(erreur(e.message)); b.disabled = false; b.textContent = 'Pourquoi ?'; }
}
function afficherRegles(t, L) {
  const z = h('div'); exigerOllama(z);
  $('#r-grammaire').replaceChildren(z, h('h3', {}, 'En attendant, sans IA'), L.length ? h('p', { classe: 'aide' }, `${nb(L.length, 'faute fréquente repérée', 'fautes fréquentes repérées')}. Les accords ne sont pas vérifiés.`) : h('p', {}, "Aucune des fautes les plus fréquentes. Les accords, eux, demandent l'IA."),
    h('ul', { classe: 'cartes' }, L.map((x, i) => h('li', { id: 'r' + i }, h('q', {}, h('del', {}, x.avant), x.apres ? ['  ', h('ins', {}, x.apres)] : null), h('p', {}, x.pourquoi)))));
  surligner(t, L.map((x, i) => ({ debut: x.debut, fin: x.fin, classe: 'regle', cible: 'r' + i, titre: x.pourquoi })));
}

/* ---------- Plagiat ---------- */
const sources = [];
function listerSources() { $('#sources').replaceChildren(...sources.map((s, i) => h('li', {}, h('span', {}, s.nom, ' ', h('small', {}, nb(mots(s.texte).length, 'mot', 'mots'))), h('button', { type: 'button', classe: 'lien', 'aria-label': 'Retirer ' + s.nom, onclick: () => { sources.splice(i, 1); listerSources(); } }, 'Retirer')))); resultats.plagiat = null; $('#r-plagiat').replaceChildren(); if (mode === 'plagiat') repos(); }
$('#ajout-fichier').onclick = () => $('#fichiers-source').click();
$('#fichiers-source').onchange = async e => { const F = [...e.target.files]; e.target.value = ''; const rates = []; for (const f of F) try { sources.push({ nom: f.name, texte: await lireFichier(f) }); } catch (x) { rates.push(`${f.name} : ${x.message}`); } listerSources(); if (rates.length) $('#r-plagiat').replaceChildren(erreur(rates.join(' '))); };
const forme = $('#forme-source');
$('#ajout-texte').onclick = () => { forme.hidden = false; $('#nom-source').focus(); };
$('#annule-source').onclick = () => { forme.reset(); forme.hidden = true; };
forme.onsubmit = e => { e.preventDefault(); sources.push({ nom: $('#nom-source').value.trim() || `Source ${sources.length + 1}`, texte: $('#texte-source').value }); forme.reset(); forme.hidden = true; listerSources(); };
$('#go-plagiat').onclick = () => { if (manque($('#r-plagiat'))) return; const t = zone.value, x = sources.length ? comparerSources(t, sources) : null; resultats.plagiat = () => afficherPlagiat(t, x); afficherPlagiat(t, x); };
const TYPES = { copie: 'Copie sans guillemets', proche: 'Phrase très proche', citation: 'Citation entre guillemets' };
function afficherPlagiat(t, x) {
  const r = $('#r-plagiat'), N = [];
  if (x) {
    const a = x.copie + x.proche;
    N.push(h('p', { classe: 'verdict' }, a ? `${pct(a)} du texte à revoir` : 'Rien de commun avec tes sources'),
      h('div', { classe: 'jauge', role: 'img', 'aria-label': `Copie ${pct(x.copie)}, phrases proches ${pct(x.proche)}, citations ${pct(x.cite)}` }, h('i', { classe: 'c', style: `width:${x.copie * 100}%` }), h('i', { classe: 'p', style: `width:${x.proche * 100}%` }), h('i', { classe: 'g', style: `width:${x.cite * 100}%` })),
      h('p', { classe: 'legende' }, h('span', {}, `Copie : ${pct(x.copie)}`), h('span', {}, `Phrases proches : ${pct(x.proche)}`), h('span', {}, `Citations : ${pct(x.cite)}`)));
    if (x.trouvailles.length) N.push(h('ul', { classe: 'cartes' }, x.trouvailles.map((f, i) => { const z = h('div'), b = h('button', { type: 'button', classe: 'lien', onclick: () => juger(t.slice(f.debut, f.fin), f, z, b) }, "Demander l'avis de mon IA");
      return h('li', { id: 'p' + i }, h('span', { classe: 'etiq' }, TYPES[f.type], ' ', h('small', {}, sources[f.source]?.nom)), h('blockquote', {}, f.extrait.length > 260 ? f.extrait.slice(0, 257) + '…' : f.extrait),
        h('p', { classe: 'aide' }, f.type === 'copie' ? "Mets des guillemets et cite la source, ou reprends l'idée avec tes mots en la citant." : f.type === 'proche' ? "Même sans copie exacte, cite la source si l'idée vient de là." : 'Vérifie juste que la source est indiquée.'),
        h('div', { classe: 'outils' }, h('button', { type: 'button', classe: 'lien', onclick: () => relier('p' + i, true) }, 'Voir dans le texte'), f.type === 'proche' ? b : null), z); })));
    surligner(t, x.trouvailles.map((f, i) => ({ debut: f.debut, fin: f.fin, classe: f.type, cible: 'p' + i, titre: TYPES[f.type] })));
  } else N.push(h('p', { classe: 'verdict' }, 'Aucune source ajoutée'), h('p', {}, 'Ajoute tes documents plus haut pour une vraie comparaison. En attendant, cherche ces phrases sur le web.'));
  const Q = phrasesAChercher(t);
  if (Q.length) N.push(h('h3', {}, 'À chercher sur le web'), h('p', { classe: 'aide' }, 'Les phrases les plus reconnaissables. Seule celle que tu cliques part vers le moteur de recherche.'), h('ul', { classe: 'cartes' }, Q.map(q => h('li', {}, h('q', {}, q), h('div', { classe: 'outils' }, h('a', { classe: 'lien', target: '_blank', rel: 'noopener noreferrer', href: 'https://www.google.com/search?q=' + encodeURIComponent(`"${q}"`) }, 'Google'), h('a', { classe: 'lien', target: '_blank', rel: 'noopener noreferrer', href: 'https://duckduckgo.com/?q=' + encodeURIComponent(`"${q}"`) }, 'DuckDuckGo'))))));
  r.replaceChildren(...N);
}
const CAS = { copie: 'Copie', reformulation: 'Reformulation', idee_commune: 'Idée commune', sans_lien: 'Sans lien' };
async function juger(p, f, z, b) { if (!exigerOllama(z)) return; b.disabled = true; b.textContent = 'Ton IA compare…';
  try { const o = await O.demander({ modele: modele(), systeme: consigne('plagiat'), message: `Passage du texte :\n${p}\n\nPassage de la source :\n${f.extrait}`, ctx: 4096, schema: { type: 'object', properties: { cas: { type: 'string', enum: Object.keys(CAS) }, explication: { type: 'string' }, conseil: { type: 'string' } }, required: ['cas', 'explication', 'conseil'] } }); z.replaceChildren(h('p', {}, h('strong', {}, (CAS[o.cas] || 'Avis') + '. '), o.explication, ' ', o.conseil)); b.remove(); }
  catch (e) { z.replaceChildren(erreur(e.message)); b.disabled = false; b.textContent = "Demander l'avis de mon IA"; } }

/* ---------- Nettoyer ---------- */
$('#go-traces').onclick = () => {
  const r = $('#r-nettoyer'); if (manque(r)) return;
  const x = enleverTraces(zone.value), relire = x.aRelire ? h('div', { classe: 'avis' }, h('p', {}, "Une phrase où l'IA parle d'elle-même est restée. Relis-la et enlève-la toi-même.")) : null, b = h('button', { type: 'button', classe: 'second', onclick: () => copier(x.texte, b) }, 'Copier le texte');
  if (x.faits.length) { const mep = docOk(zone.value); poser(x.texte);
    resultats.nettoyer = () => { editer(); mettre(r, h('p', { classe: 'verdict' }, 'Traces enlevées'), h('ul', { classe: 'liste' }, x.faits.map(f => h('li', {}, f))), relire, mep ? h('p', { classe: 'aide' }, "Le texte nettoyé n'a plus la mise en page de Word. Ton fichier d'origine n'a pas changé.") : null, h('div', { classe: 'rangee' }, b)); }; }
  else resultats.nettoyer = () => { repos(); mettre(r, h('p', { classe: 'verdict' }, 'Aucune trace à enlever'), h('p', {}, "Le texte ne contient ni caractère invisible ni code d'IA."), relire); };
  resultats.nettoyer();
};
let S = null;
$('#go-naturel').onclick = async e => {
  const r = $('#r-nettoyer'), t = zone.value, b = e.currentTarget;
  if (travail && b.dataset.actif) { travail.abort(); return; }
  if (manque(r) || !exigerOllama(r)) return;
  const M = morceaux(t), long = m => mots(m.texte).length >= 12, total = M.filter(long).length, v = version, a = avance(); let fait = 0;
  if (!total) return r.replaceChildren(erreur('Il faut au moins une phrase de 12 mots.'));
  const x = { t, seg: [], rates: 0, arret: false }; travail = new AbortController(); const sig = travail.signal; b.textContent = 'Arrêter'; b.dataset.actif = 1; r.replaceChildren(a.boite); a.dire("Ton IA démarre. C'est plus long la première fois.", 0);
  try { for (const m of M) {
    if (!long(m)) { x.seg.push({ type: 'egal', texte: m.texte + m.suite }); continue; }
    const o = await O.demander({ modele: modele(), systeme: consigne('naturel'), message: 'Passage à simplifier :\n\n' + m.texte, signal: sig, schema: { type: 'object', properties: { texte_simplifie: { type: 'string' } }, required: ['texte_simplifie'] }, surTexte: s => a.dire(`Passage ${fait + 1} sur ${total}`, (fait + Math.min(1, s.length / m.texte.length)) / total) });
    const c = nettoyer(m.texte, String(o.texte_simplifie ?? ''));
    if (c.trim() === m.texte.trim()) x.seg.push({ type: 'egal', texte: m.texte }); else if (!c.trim() || !fidele(m.texte, c)) { x.rates++; x.seg.push({ type: 'egal', texte: m.texte }); } else x.seg.push({ type: 'change', avant: m.texte, apres: c, etat: 'propose' });
    x.seg.push({ type: 'egal', texte: m.suite }); fait++; } }
  catch (y) { if (v !== version) return; if (y.name !== 'AbortError') return r.replaceChildren(erreur(y.message)); x.arret = true; x.seg.push({ type: 'egal', texte: t.slice(x.seg.reduce((n, z) => n + (z.texte ?? z.avant).length, 0)) }); }
  finally { b.textContent = 'Rendre le style plus naturel'; delete b.dataset.actif; if (travail?.signal === sig) travail = null; }
  if (v !== version) return;
  x.seg.filter(s => s.type === 'change').forEach((s, i) => { s.id = 'n' + i; }); S = x; resultats.nettoyer = afficherNaturel; if (mode === 'nettoyer') afficherNaturel();
};
function afficherNaturel() {
  const r = $('#r-nettoyer'), C = S.seg.filter(s => s.type === 'change'), n = C.filter(s => s.etat === 'accepte').length, reste = C.filter(s => s.etat === 'propose').length; montrerSegments(S.t, S.seg);
  const final = () => S.seg.map(s => s.type === 'egal' ? s.texte : s.etat === 'accepte' ? s.apres : s.avant).join(''), cop = h('button', { type: 'button', classe: 'second', onclick: () => copier(final(), cop) }, 'Copier le texte');
  const regler = (s, etat) => { s.etat = s.etat === etat ? 'propose' : etat; const y = $('.panneau').scrollTop; afficherNaturel(); $('.panneau').scrollTop = y; document.getElementById(s.id)?.querySelector('.outils button').focus({ preventScroll: true }); };
  mettre(r, h('p', { classe: 'verdict' }, C.length ? nb(C.length, 'passage réécrit', 'passages réécrits') : S.arret ? 'Réécriture arrêtée' : 'Rien à simplifier'),
    C.length ? h('p', { classe: 'aide' }, `${nb(n, 'accepté', 'acceptés')}, ${reste} à décider.`) : null,
    S.rates ? h('div', { classe: 'avis' }, h('p', {}, `${nb(S.rates, 'passage laissé', 'passages laissés')} tel quel : la réécriture changeait un chiffre, un nom ou trop de contenu.`)) : null,
    C.length ? h('p', { classe: 'aide' }, "Relis tout : c'est encore une IA qui a écrit ces phrases, et un détecteur peut toujours les signaler. Le plus naturel reste de les reprendre avec tes mots. Si on te demande de déclarer l'IA, déclare-la.") : null,
    C.length ? h('div', { classe: 'rangee' }, reste ? h('button', { type: 'button', classe: 'second', onclick: () => { C.forEach(s => { if (s.etat === 'propose') s.etat = 'accepte'; }); afficherNaturel(); } }, 'Tout accepter') : null, cop, n ? h('button', { type: 'button', classe: 'lien', onclick: () => poser(final()) }, 'Continuer avec ce texte') : null) : null,
    h('ul', { classe: 'cartes' }, C.map(s => h('li', { id: s.id }, h('blockquote', {}, s.apres), h('div', { classe: 'outils' }, h('button', { type: 'button', classe: 'lien', 'aria-pressed': s.etat === 'accepte', onclick: () => regler(s, 'accepte') }, s.etat === 'accepte' ? 'Accepté, annuler' : 'Accepter'), h('button', { type: 'button', classe: 'lien', 'aria-pressed': s.etat === 'refuse', onclick: () => regler(s, 'refuse') }, s.etat === 'refuse' ? 'Refusé, annuler' : 'Refuser'), h('button', { type: 'button', classe: 'lien', onclick: () => relier(s.id, true) }, 'Voir dans le texte'))))));
}

/* ---------- Ollama ---------- */
let E = { etat: 'attente', modeles: [] }, tirage = null;
const pret = () => E.etat === 'pret', modele = () => $('#modele').value;
const ETATS = { attente: ["Vérification…", '', ''], pret: ['Grammaire prête', 'Tout est prêt', 'Ollama répond et une IA est installée.'], vide: ['Grammaire : il manque une IA', 'Il ne manque que l’IA', 'Ollama répond, mais aucun modèle n’est installé. Passe à l’étape 3.'], refuse: ['Grammaire : à autoriser', 'Ollama refuse ce site', 'Il est bien ouvert, mais il n’accepte pas encore Filigrane. Passe à l’étape 2.'], absent: ['Grammaire : à installer', 'Ollama introuvable', 'Il n’est pas installé, pas ouvert, ou ton navigateur bloque l’accès. Commence par l’étape 1.'] };
function exigerOllama(z) { if (pret()) { fermerDetecteur(); return true; } const [, t, m] = ETATS[E.etat === 'attente' ? 'absent' : E.etat]; z.replaceChildren(h('div', { classe: 'avis' }, h('p', {}, h('strong', {}, t + '. '), m.replace(/ (?:Passe|Commence).*$/, ' '), h('a', { href: '#installer' }, "Voir comment faire")))); return false; }
let encours;
function rafraichir() { return encours ??= (async () => { E = await O.etat(); encours = null;
  const p = $('#pastille'), s = $('#modele'); p.dataset.etat = E.etat; p.textContent = ETATS[E.etat][0]; s.hidden = !pret();
  const avant = O.modeleChoisi(), pref = MODELES.map(m => m.id).filter(i => E.modeles.some(m => m.id === i));
  s.replaceChildren(...E.modeles.map(m => h('option', { value: m.id }, m.id)));
  if (pret()) s.value = E.modeles.some(m => m.id === avant) ? avant : pref.includes('gemma4:e2b') ? 'gemma4:e2b' : pref.at(-1) || E.modeles[0].id;
  diagnostic(); etapes(); conseil(); })(); }
$('#modele').onchange = e => { O.choisirModele(e.target.value); etapes(); };
function diagnostic() { const [, t, m] = ETATS[E.etat], b = h('button', { type: 'button', classe: 'second', onclick: async () => { b.disabled = true; b.textContent = 'Vérification…'; await rafraichir(); } }, 'Vérifier à nouveau');
  $('#diagnostic').replaceChildren(h('div', {}, h('strong', { classe: 'pastille', 'data-etat': E.etat }, t), h('p', {}, m)), b); }
let os = /Win/.test(navigator.userAgent) ? 'windows' : /Linux|X11/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent) ? 'linux' : 'mac';
$$('[data-os]').forEach(b => { b.onclick = () => { os = b.dataset.os; etapes(); }; });
const commande = t => { const b = h('button', { type: 'button', classe: 'second', onclick: () => copier(t, b) }, 'Copier'); return h('div', { classe: 'commande' }, h('pre', {}, t), b); };
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
function autoriser() {
  const o = location.origin;
  if (local) return [h('p', {}, 'Rien à faire : tu utilises Filigrane depuis ton propre ordinateur, Ollama l’accepte déjà.')];
  const intro = h('p', {}, 'Par sécurité, Ollama refuse les sites web. Cette commande autorise celui-ci, et lui seul.');
  if (os === 'windows') return [intro, h('p', {}, 'Ouvre PowerShell depuis le menu Démarrer, colle la commande, puis valide.'), commande(`setx OLLAMA_ORIGINS "${o}"`), h('p', {}, 'Ensuite, clic droit sur l’icône Ollama près de l’horloge, « Quit Ollama », puis rouvre Ollama depuis le menu Démarrer.')];
  if (os === 'linux') return [intro, commande(`sudo mkdir -p /etc/systemd/system/ollama.service.d\nprintf '[Service]\\nEnvironment="OLLAMA_ORIGINS=${o}"\\n' | sudo tee /etc/systemd/system/ollama.service.d/filigrane.conf\nsudo systemctl daemon-reload && sudo systemctl restart ollama`)];
  const plist = `mkdir -p ~/Library/LaunchAgents\ncat > ~/Library/LaunchAgents/filigrane.ollama.plist <<'FIN'\n<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>Label</key><string>filigrane.ollama</string><key>ProgramArguments</key><array><string>/bin/launchctl</string><string>setenv</string><string>OLLAMA_ORIGINS</string><string>${o}</string></array><key>RunAtLoad</key><true/></dict></plist>\nFIN`;
  return [intro, h('p', {}, 'Ouvre l’app Terminal, colle la commande, puis valide.'), commande(`launchctl setenv OLLAMA_ORIGINS "${o}"`), h('p', {}, 'Ensuite, clique sur l’icône Ollama en haut de l’écran, choisis « Quit Ollama », puis rouvre-le.'),
    h('details', {}, h('summary', {}, 'Garder ce réglage après un redémarrage'), h('p', {}, 'Le Mac oublie la commande quand il s’éteint. Celle-ci la relance à chaque ouverture de session. Si Ollama refuse encore le site après un redémarrage, quitte-le et rouvre-le.'), commande(plist))];
}
function etapes() {
  $$('[data-os]').forEach(b => b.setAttribute('aria-pressed', b.dataset.os === os));
  if (tirage) return;
  const e = E.etat, ok1 = ['pret', 'vide', 'refuse'].includes(e), ok2 = ['pret', 'vide'].includes(e), p = PALIERS.find(x => x.ram === ram);
  const inst = os === 'linux' ? [h('p', {}, 'Dans un terminal :'), commande('curl -fsSL https://ollama.com/install.sh | sh')] : [h('p', {}, h('a', { href: 'https://ollama.com/download/' + (os === 'mac' ? 'mac' : 'windows'), target: '_blank', rel: 'noopener' }, 'Télécharge Ollama sur ollama.com'), os === 'mac' ? ', glisse-le dans Applications, puis ouvre-le. ' : ', lance l’installateur, puis ouvre-le. ', 'Il peut proposer de créer un compte : ce n’est pas nécessaire.')];
  const z = h('div'), test = h('button', { type: 'button', classe: 'second', disabled: !pret(), onclick: () => essai(z, test) }, 'Faire un essai');
  $('#etapes').replaceChildren(
    h('li', { classe: ok1 ? 'fait' : '' }, h('div', {}, h('h3', {}, 'Installer Ollama'), inst)),
    h('li', { classe: ok2 ? 'fait' : '' }, h('div', {}, h('h3', {}, 'Autoriser Filigrane'), autoriser())),
    h('li', { classe: e === 'pret' ? 'fait' : '' }, h('div', {}, h('h3', {}, 'Télécharger une IA'), h('p', {}, `Pour un ordinateur avec ${p.nom} de mémoire, prends `, h('strong', {}, MODELES.find(m => m.id === p.choix).nom), '. Tu en as plus ou moins ? ', h('a', { href: '#choisir' }, 'Change ici'), '.'), boutonModele(p.choix), h('details', {}, h('summary', {}, 'Je préfère le terminal'), commande('ollama pull ' + p.choix)))),
    h('li', {}, h('div', {}, h('h3', {}, 'Vérifier que ça marche'), h('p', {}, 'Une petite phrase avec une faute, pour voir si ton IA la trouve et combien de temps elle met.'), test, z)));
}
async function essai(z, b) { b.disabled = true; const d = Date.now(); z.replaceChildren(h('p', { classe: 'aide' }, 'Ton IA démarre…'));
  try { const o = await O.demander({ modele: modele(), systeme: consigne('grammaire'), message: 'Texte à corriger :\n\nLes clés était sur la table.', schema: { type: 'object', properties: { texte_corrige: { type: 'string' } }, required: ['texte_corrige'] } }), s = Math.round((Date.now() - d) / 1000), ok = /étaient/.test(o.texte_corrige);
    z.replaceChildren(h('p', {}, h('strong', {}, ok ? 'Ça marche. ' : 'Elle répond, mais elle a raté la faute. '), `« Les clés était sur la table. » devient « ${o.texte_corrige} » en ${nb(s, 'seconde', 'secondes')}. `, ok ? h('a', { href: '#verifier' }, 'Vérifier un texte') : h('a', { href: '#choisir' }, 'Essaie un modèle plus gros'))); }
  catch (e) { z.replaceChildren(erreur(e.message)); } finally { b.disabled = false; } }
function boutonModele(id) {
  const m = MODELES.find(x => x.id === id), z = h('div');
  if (E.modeles.some(x => x.id === id)) return h('p', {}, h('strong', {}, `${m.nom} est installé.`), modele() === id ? '' : [' ', h('button', { type: 'button', classe: 'lien', onclick: () => { O.choisirModele(id); rafraichir(); } }, "L'utiliser")]);
  const libre = ['pret', 'vide'].includes(E.etat), b = h('button', { type: 'button', classe: 'second', disabled: !libre || !!tirage, onclick: async () => {
    const a = avance(); tirage = new AbortController(); b.textContent = 'Téléchargement…'; b.disabled = true; z.replaceChildren(a.boite, h('button', { type: 'button', classe: 'lien', onclick: () => tirage?.abort() }, 'Mettre en pause'));
    let msg = null; try { await O.installer(id, (p, x, y) => a.dire(y ? `${go(x)} sur ${go(y)}` : 'Préparation…', p), tirage.signal); O.choisirModele(id); } catch (e) { msg = e.name === 'AbortError' ? 'En pause. Relance pour reprendre où tu en étais.' : e.message; }
    tirage = null; await rafraichir(); if (msg) $$('[data-installe="' + id + '"]').forEach(d => d.append(erreur(msg))); } }, `Installer ${m.nom} (${m.go})`);
  return h('div', { 'data-installe': id }, b, libre ? null : h('p', { classe: 'aide' }, "Le bouton s'active quand Ollama est connecté."), z);
}

/* ---------- Choisir ---------- */
let ram = memo.lire('ram', null) || (navigator.deviceMemory >= 16 ? 16 : 8);
$('#paliers').append(...PALIERS.map(p => h('button', { type: 'button', 'data-ram': p.ram, onclick: () => { ram = p.ram; memo.ecrire('ram', ram); conseil(); etapes(); } }, p.nom)));
function conseil() { $$('[data-ram]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.ram === ram)); if (tirage) return; const p = PALIERS.find(x => x.ram === ram), m = MODELES.find(x => x.id === p.choix), a = MODELES.find(x => x.id === p.autre);
  mettre($('#conseil'), h('p', { classe: 'nom' }, m.nom), h('p', {}, m.note, ' ', p.mot), boutonModele(m.id), a ? h('div', {}, h('p', { style: 'margin-top:1rem' }, 'Autre bon choix : ', h('strong', {}, a.nom), '. ', a.note), boutonModele(a.id)) : null); }
const table = (T, tete, L) => T.replaceChildren(h('thead', {}, h('tr', {}, tete.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, L.map(l => h('tr', {}, l.map((c, i) => h(i ? 'td' : 'th', i ? {} : { scope: 'row' }, c))))));
table($('#table-grammaire'), ['Modèle', 'Fautes corrigées', 'Changements inutiles', 'Temps par paragraphe'], MESURES.grammaire.map(m => [MODELES.find(x => x.id === m.id).nom, `${m.ok} sur ${m.tot}`, String(m.faux), `${m.s} s`]));
$('#texte-detection').append(h('p', {}, 'Ne demande pas à une IA de chat si un texte vient d’une IA : elle répond avec assurance, mais elle se trompe. Dans nos essais, deux petites IA ont pris tous les textes d’IA pour des textes humains. Filigrane utilise à la place Teneur, un petit modèle entraîné uniquement pour ça, en français.'), h('div', { classe: 'defile' }, h('table', { id: 'table-detection' })), h('p', { classe: 'aide' }, 'Textes tirés du jeu public DetectRL-X. Teneur en a lu 300, chaque IA de chat 40. En conditions réelles, attends-toi à moins bien.'));
table($('#table-detection'), ['Outil', 'Textes d’IA trouvés', 'Humains accusés à tort'], MESURES.detection);
table($('#table-modeles'), ['Modèle', 'Mémoire', 'Taille', 'À savoir'], MODELES.map(m => [m.nom, `${m.ram} Go`, m.go, m.note]));

/* ---------- Instructions ---------- */
let cle = 'grammaire'; const champ = $('#consigne');
$('#consignes').append(...Object.entries(INSTRUCTIONS).map(([k, v]) => h('button', { type: 'button', role: 'tab', 'data-cle': k, onclick: () => { cle = k; instructions(); } }, v.titre)));
function instructions() { $$('[data-cle]').forEach(b => b.setAttribute('aria-selected', b.dataset.cle === cle)); champ.value = consigne(cle); $('#consigne-resume').textContent = INSTRUCTIONS[cle].resume; etatConsigne(); $('#commande-modelfile').replaceChildren(commande(`ollama create filigrane-${cle} -f Modelfile-${cle}.txt`)); }
function etatConsigne(m) { const perso = memo.lire('consigne.' + cle, null); $('#remettre').hidden = !perso; $('#consigne-etat').textContent = m || (perso ? 'Version modifiée par toi' : ''); }
champ.oninput = () => { const t = champ.value; if (!t.trim() || t === INSTRUCTIONS[cle].texte) { memo.oter('consigne.' + cle); etatConsigne(); } else etatConsigne(memo.ecrire('consigne.' + cle, t) ? 'Enregistré sur cet ordinateur' : 'Ton navigateur refuse d’enregistrer'); };
$('#remettre').onclick = () => { memo.oter('consigne.' + cle); instructions(); };
$('#copier-consigne').onclick = e => copier(champ.value, e.currentTarget);
$('#modelfile').onclick = () => { const m = modele() || PALIERS.find(p => p.ram === ram).choix, u = URL.createObjectURL(new Blob([`FROM ${m}\nPARAMETER temperature 0\nSYSTEM """${champ.value.replace(/"""/g, '"')}"""\n`], { type: 'text/plain' })); h('a', { href: u, download: `Modelfile-${cle}.txt` }).click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
$('#adresse').value = O.adresse();
$('#forme-adresse').onsubmit = e => { e.preventDefault(); const v = $('#adresse').value.trim().replace(/\/+$/, ''); O.changerAdresse(v || 'http://localhost:11434'); $('#adresse').value = O.adresse(); rafraichir(); };

globalThis.caches?.has('filigrane-detecteur-1').then(oui => { $('#poids').hidden = oui; }).catch(() => {});
instructions(); conseil(); empreinte(); compter(); page(false); rafraichir();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !tirage && !pret()) rafraichir(); });
