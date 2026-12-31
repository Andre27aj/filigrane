/* Ce que raconte le fichier ou le copier-coller, en plus du texte. Rien n'est envoyé.
   Chaque indice : { niveau: 'fort' | 'moyen', nom, mot }. `faits` : ligne neutre, sans soupçon. */
const QUI = [[/openai|chatgpt/i, 'ChatGPT'], [/anthropic|claude/i, 'Claude'], [/gemini/i, 'Gemini'], [/copilot/i, 'Copilot'], [/perplexity/i, 'Perplexity'], [/mistral|le ?chat/i, 'Mistral'], [/grok/i, 'Grok']];
const marque = s => QUI.find(([re]) => re.test(s))?.[1];
const court = (s, n = 90) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const xml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** Liens qui portent la signature d'une IA, ou mènent à une conversation partagée. */
export function liensIa(urls) {
  const vus = new Map();
  for (const u of new Set(urls)) {
    const s = /[?&]utm_source=([\w.]+)/i.exec(u)?.[1], p = /^https?:\/\/(?:www\.)?(chatgpt\.com\/(?:share|c)|chat\.openai\.com\/(?:share|c)|claude\.ai\/(?:share|chat)|gemini\.google\.com\/(?:share|app)|g\.co\/gemini\/share|grok\.com\/share)\//i.exec(u)?.[1];
    const q = (s && marque(s)) || (p && marque(p)); if (q) vus.set(q, [...(vus.get(q) || []), u]);
  }
  return [...vus].map(([q, l]) => ({ niveau: 'fort', nom: `Lien venu de ${q}`, mot: `${l.length > 1 ? `${l.length} liens portent` : 'Un lien porte'} la signature de ${q} : ${court(l[0])}. L'IA a au moins servi à trouver cette source.` }));
}

/** Copier-coller : le presse-papiers garde souvent le code de la page d'origine. */
export function indicesCollage(html) {
  if (!html) return [];
  const I = [], q = /\bdata-path-to-node=/.test(html) ? 'Gemini' : /\bfont-claude-/.test(html) ? 'Claude' : /<[^>]*\bdata-start="\d+"[^>]*\bdata-end="\d+"/.test(html) || /\bdata-message-author-role=/.test(html) ? 'ChatGPT' : null;
  if (q) I.push({ niveau: 'fort', nom: `Collé depuis ${q}`, mot: `Le code copié avec ce texte est celui de la page de ${q}. Une question que tu y avais écrite toi-même peut donner la même trace.` });
  return [...I, ...liensIa([...html.matchAll(/\bhref="([^"]+)"/g)].map(m => xml(m[1])))];
}

/* ---------- Word ---------- */
/* Un .docx est une archive zip : on n'ouvre que les petits fichiers utiles. */
async function ouvrirZip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), txt = new TextDecoder(); let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip'); const F = new Map(); let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n--;) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const ln = v.getUint16(p + 28, true); F.set(txt.decode(u.subarray(p + 46, p + 46 + ln)), { mode: v.getUint16(p + 10, true), c: v.getUint32(p + 20, true), t: v.getUint32(p + 24, true), o: v.getUint32(p + 42, true) });
    p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const lire = async nom => { const f = F.get(nom); if (!f || f.t > 60e6) return ''; const d = f.o + 30 + v.getUint16(f.o + 26, true) + v.getUint16(f.o + 28, true), b = u.subarray(d, d + f.c);
    return txt.decode(f.mode === 0 ? b : await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); };
  return { noms: [...F.keys()], lire };
}
export async function indicesWord(buf) {
  const z = await ouvrirZip(buf), I = [], [doc, app, core] = await Promise.all(['word/document.xml', 'docProps/app.xml', 'docProps/core.xml'].map(z.lire));
  const c2 = z.noms.find(n => /content_credential|\.c2pa$/i.test(n)); if (c2) I.push(certificat(await z.lire(c2)));
  const rels = (await Promise.all(z.noms.filter(n => /^word\/_rels\/.+\.rels$/.test(n)).map(z.lire))).join('');
  I.push(...liensIa([...rels.matchAll(/\bTarget="([^"]+)"/g)].map(m => xml(m[1]))));

  /* Texte masqué, ou blanc sur blanc (hors tableaux et fonds colorés) */
  const dit = r => xml([...r.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map(m => m[1]).join('')), runs = s => s.match(/<w:r[ >][\s\S]*?<\/w:r>/g) || [];
  const masque = runs(doc).filter(r => /<w:vanish(?:\s*\/>|\s+w:val="(?:1|true|on)")/.test(r)).map(dit).join(' ').trim();
  const blanc = doc.replace(/<w:tbl>[\s\S]*?<\/w:tbl>/g, '').split('</w:p>').filter(p => !/<w:(?:shd|highlight|drawing|pict)\b/.test(p)).flatMap(runs).filter(r => /<w:color [^>]*w:val="FFFFFF"/i.test(r)).map(dit).join(' ').trim();
  if (masque) I.push({ niveau: 'fort', nom: 'Texte masqué dans le fichier', mot: `Word ne l'affiche pas : « ${court(masque, 160)} ». Ce peut être une consigne piège laissée dans un sujet.` });
  if (blanc && !/<w:background\b/.test(doc)) I.push({ niveau: 'moyen', nom: 'Texte écrit en blanc', mot: `On ne le voit pas sur une page blanche : « ${court(blanc, 160)} ».` });

  const val = (s, b) => xml(new RegExp(`<(?:\\w+:)?${b}(?: [^>]*)?>([^<]*)<`).exec(s)?.[1] || '').trim();
  const logiciel = val(app, 'Application'), auteur = val(core, 'creator'), der = val(core, 'lastModifiedBy'), desc = val(core, 'description');
  const n = (dit(doc).match(/[\p{L}\p{N}]+/gu) || []).length, min = /<TotalTime>\d+</.test(app) ? +val(app, 'TotalTime') : null, rev = +val(core, 'revision') || null;
  const outil = /python-docx/i.test(auteur + desc) ? 'python-docx' : auteur === 'Un-named' && der === 'Un-named' ? 'docx.js' : /pandoc/i.test(logiciel + desc) ? 'Pandoc' : null;
  const nomme = marque([logiciel, auteur, der, desc].filter(s => /chatgpt|openai|anthropic|\bclaude (?:ai|code|opus|sonnet)|gemini|copilot/i.test(s)).join(' '));
  if (nomme) I.push({ niveau: 'fort', nom: `Fichier signé ${nomme}`, mot: `Le nom de ${nomme} est écrit dans les informations du fichier.` });
  else if (outil) I.push({ niveau: 'moyen', nom: 'Fichier fabriqué par un programme', mot: `Il a été créé avec ${outil}, pas en tapant dans Word. Les IA s'en servent pour produire un fichier Word, d'autres logiciels aussi.` });
  const word = /^Microsoft/.test(logiciel) && min !== null && !outil;
  if (word && min > 0 && n >= 300 && n / min > 80) I.push({ niveau: 'moyen', nom: 'Écrit très vite', mot: `${n.toLocaleString('fr-FR')} mots pour ${min} min d'édition : le texte a sans doute été collé. Il a pu être écrit ailleurs, dans Google Docs par exemple.` });
  const faits = [logiciel && `créé avec ${logiciel}`, word && min > 0 && `${min} min d'édition`, word && rev && `${rev} enregistrement${rev > 1 ? 's' : ''}`].filter(Boolean).join(', ');
  return { indices: I, faits };
}
/* Certificat C2PA : on dit qu'il existe et qui il nomme, sans vérifier la signature. */
function certificat(s) { const q = marque(s); return { niveau: 'fort', nom: q ? `Certificat d'origine de ${q}` : "Certificat d'origine", mot: `Le fichier contient un certificat (C2PA) ${q ? `qui cite ${q}` : 'qui indique comment il a été fait'}. Filigrane ne vérifie pas sa signature : contrôle-le sur contentcredentials.org/verify.` }; }

/* ---------- PDF ---------- */
export function indicesPdf({ info = {}, urls = [], brut = '' }) {
  const I = [], s = [info.Creator, info.Producer, info.Author, info.Title].filter(Boolean).join(' | '), outil = /ReportLab/i.test(s) ? 'ReportLab' : /HeadlessChrome/i.test(s) ? 'Chrome sans fenêtre' : /WeasyPrint/i.test(s) ? 'WeasyPrint' : /\bfpdf|pyfpdf/i.test(s) ? 'FPDF' : null;
  const c = brut.search(/jumdc2pa|c2pa\.claim/); if (c >= 0) I.push(certificat(brut.slice(Math.max(0, c - 2000), c + 40000)));
  const q = marque([info.Creator, info.Producer].filter(x => /chatgpt|openai|anthropic|claude|gemini|copilot/i.test(x || '')).join(' '));
  if (q) I.push({ niveau: 'fort', nom: `Fichier signé ${q}`, mot: `Le nom de ${q} est écrit dans les informations du fichier.` });
  else if (outil) I.push({ niveau: 'moyen', nom: 'Fichier fabriqué par un programme', mot: `Il a été créé avec ${outil}, pas avec un traitement de texte. Les IA s'en servent pour produire un PDF, beaucoup de sites aussi.` });
  return { indices: [...I, ...liensIa(urls)], faits: info.Creator && !outil ? `créé avec ${court(info.Creator, 60)}` : '' };
}
