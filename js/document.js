/* Affiche un fichier Word avec sa mise en page, et y pose les surlignages.
   Le texte analysé est lu dans la page affichée : chaque position correspond donc à un endroit visible. */
import { script } from './fichiers.js';
const BLOC = /^(P|DIV|LI|TR|TD|TH|TABLE|H[1-6]|SECTION|ARTICLE|OL|UL)$/;
const CSS = `:host{display:block;color-scheme:light}
#pages .docx-wrapper{background:none;padding:0;display:block}
#pages .docx-wrapper>section.docx{background:#fff;color:#000;box-shadow:0 1px 5px #0004;margin:0 auto 14px;overflow-wrap:anywhere}
mark{color:inherit;background:#d9d1fb;border-radius:2px;cursor:pointer;-webkit-box-decoration-break:clone;box-decoration-break:clone}
mark.fixe{cursor:text}mark.copie{background:#f9cfdc}mark.proche,mark.regle{background:#fbe3b8}mark.citation{background:#cdebdd}
mark.marque-ia{background:#fbdc9c;box-shadow:inset 0 -2px #8a4b00}mark.cachee::before{content:"•";color:#8a4b00;font-weight:700;padding:0 .12em}
mark.propose{background:#f9cfdc;text-decoration:line-through #a52450 2px}mark.accepte,ins{background:#cdebdd;color:#0c4a33;text-decoration:none}mark.refuse{background:none;box-shadow:inset 0 -1px #999}
ins{margin-left:.2em;border-radius:2px;font-weight:600}.actif{outline:2px solid #4b3a9e;outline-offset:1px}`;

/* Suite des morceaux de texte, avec leur position. En-têtes et pieds de page sont affichés mais pas analysés. */
function parcourir(racine) {
  let texte = ''; const N = [], saut = () => { if (texte && !texte.endsWith('\n')) texte += '\n'; };
  (function va(n) {
    for (const e of n.childNodes) {
      if (e.nodeType === 3) { if (e.data) { N.push({ n: e, d: texte.length }); texte += /tab-stop/.test(e.parentNode.className || '') ? e.data.replace(/\u2003/g, '\t') : e.data; } continue; }
      if (e.nodeType !== 1 || /^(HEADER|FOOTER|STYLE|SVG|IFRAME)$/i.test(e.tagName)) continue;
      if (e.tagName === 'BR') { texte += '\n'; continue; }
      const b = BLOC.test(e.tagName); if (b) saut(); va(e); if (b) saut();
    }
  })(racine);
  return { texte: texte.replace(/\s+$/, ''), N };
}
/** Prépare le document. `hote` est la zone de la page où il s'affichera. */
export async function ouvrirDocument(f, hote) {
  await script('vendor/jszip.min.js'); await script('vendor/docx-preview.min.js');
  const corps = document.createElement('div'), styles = document.createElement('div');
  await docx.renderAsync(await f.arrayBuffer(), corps, styles, { inWrapper: true, ignoreFonts: true, renderAltChunks: false, renderComments: false, renderChanges: false, useBase64URL: false });
  corps.id = 'pages'; corps.querySelectorAll('iframe,script,object,embed').forEach(e => e.remove());
  for (const a of corps.querySelectorAll('a')) { const u = a.getAttribute('href') || ''; if (/^https?:/i.test(u)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = u; } else a.removeAttribute('href'); }
  const { texte } = parcourir(corps); if (!texte) throw new Error('vide');
  const ombre = hote.shadowRoot || hote.attachShadow({ mode: 'open' });
  const ajuster = () => { const p = ombre.getElementById('pages'), s = p?.querySelector('section'); if (!s || !hote.clientWidth) return; p.style.zoom = 1; const l = Math.max(...[...p.querySelectorAll('section')].map(x => x.offsetWidth)); p.style.zoom = Math.min(1, hote.clientWidth / l); };
  hote.taille?.disconnect(); let large = 0; hote.taille = new ResizeObserver(() => { if (hote.clientWidth !== large) { large = hote.clientWidth; ajuster(); } }); hote.taille.observe(hote);
  /** zones : { debut, fin, classe, cible?, titre?, apres? } ; `apres` = texte à montrer à la suite (ou à la place si `remplace`). */
  function montrer(zones = []) {
    const c = corps.cloneNode(true), { N } = parcourir(c), Z = []; let p = 0;
    for (const z of [...zones].sort((a, b) => a.debut - b.debut)) { if (z.debut < p) continue; Z.push(z); p = z.fin; }
    const faits = new Set();
    for (const { n, d } of [...N].reverse()) {
      const f = d + n.data.length, attrs = (e, z) => { e.className = z.classe; if (z.cible) { e.dataset.cible = z.cible; e.tabIndex = 0; e.setAttribute('role', 'button'); e.title = z.titre || ''; } return e; };
      for (const z of Z.filter(z => z.debut < f && z.fin > d || (z.debut === z.fin && z.apres && z.debut >= d && z.debut <= f && !faits.has(z))).reverse()) {
        const a = Math.max(z.debut, d) - d, b = Math.min(z.fin, f) - d, dernier = !faits.has(z); faits.add(z);
        const suite = n.splitText(b), vu = n.splitText(a), m = attrs(document.createElement('mark'), z);
        if (z.remplace) { if (dernier) m.append(z.apres); } else m.append(vu.data);
        vu.replaceWith(...(m.childNodes.length ? [m] : []));
        if (z.apres && !z.remplace && dernier) { const i = document.createElement('ins'); i.textContent = z.apres; if (a === b) { attrs(i, z).className = ''; } suite.before(i); }
      }
    }
    const s = document.createElement('style'); s.textContent = CSS; ombre.replaceChildren(styles, s, c); ajuster();
  }
  return { texte, montrer };
}
