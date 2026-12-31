/* Lecture des fichiers dans le navigateur. Rien n'est envoyé. */
import { indicesWord, indicesPdf } from './provenance.js';
const TEXTE = /\.(txt|md|markdown|tex|csv|rtf)$/i;
/* Texte du fichier, plus ce que le fichier raconte (liens, texte masqué, logiciel). Un échec ici ne bloque pas la lecture. */
export async function lireAvecIndices(f) {
  const texte = await lireFichier(f); let p = { indices: [], faits: '' };
  try { if (/\.docx$/i.test(f.name)) p = await indicesWord(await f.arrayBuffer()); else if (/\.pdf$/i.test(f.name)) p = await provenancePdf(await f.arrayBuffer()); } catch (e) { console.warn('Indices du fichier illisibles', e); p.rate = true; }
  return { texte, ...p };
}
async function provenancePdf(b) {
  const brut = new TextDecoder('latin1').decode(b), d = await ouvrirPdf(b), urls = [], { info } = await d.getMetadata();
  for (let i = 1; i <= Math.min(d.numPages, 200); i++) for (const a of await (await d.getPage(i)).getAnnotations()) if (a.url || a.unsafeUrl) urls.push(a.url || a.unsafeUrl);
  return indicesPdf({ info, urls, brut });
}
export async function lireFichier(f) {
  if (f.size > 40e6) throw new Error('Fichier trop lourd (40 Mo maximum).');
  if (/\.pdf$/i.test(f.name)) return pdf(await f.arrayBuffer());
  if (/\.docx$/i.test(f.name)) { await script('vendor/mammoth.browser.min.js'); return propre((await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value.replace(/\n\n/g, '\n')); }
  if (/\.rtf$/i.test(f.name) || /\.doc$|\.odt$|\.pages$/i.test(f.name)) throw new Error('Format non lu. Enregistre-le en .docx ou en PDF.');
  if (TEXTE.test(f.name) || f.type.startsWith('text/')) return propre(await f.text());
  throw new Error('Format non lu. Formats acceptés : PDF, .docx, .txt, .md.');
}
const propre = t => t.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
let charge = {}; export const script = u => charge[u] ??= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => ko(new Error('Lecteur de fichiers introuvable.')); document.head.append(s); });
async function ouvrirPdf(b) {
  const L = await import('../vendor/pdf.min.mjs'); L.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;
  try { return await L.getDocument({ data: b, isEvalSupported: false }).promise; } catch (e) { throw new Error(e.name === 'PasswordException' ? 'Ce PDF est protégé par un mot de passe.' : 'Ce PDF est illisible.'); }
}
async function pdf(b) {
  const d = await ouvrirPdf(b), out = [];
  for (let i = 1; i <= d.numPages; i++) {
    const c = await (await d.getPage(i)).getTextContent(); let s = '', y = null, h = 10, eol = false;
    for (const it of c.items) { if (it.str === undefined) continue; const ny = it.transform[5];
      if (y !== null && Math.abs(ny - y) > 2) { const ecart = Math.abs(ny - y); s = s.replace(/ +$/, ''); s += ecart > h * 1.9 ? '\n\n' : /-$/.test(s) ? '' : ' '; if (/\p{Ll}-$/u.test(s) && /^\p{Ll}/u.test(it.str)) s = s.slice(0, -1); }
      s += it.str; if (it.str.trim()) { y = ny; h = it.height || h; } }
    out.push(s.trim());
  }
  const t = propre(out.join('\n\n')); if (t.length < 20) throw new Error("Aucun texte dans ce PDF : c'est sans doute un scan."); return t;
}
