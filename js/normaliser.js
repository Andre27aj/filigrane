/* Normalisation du texte attendue par le détecteur Teneur.
   Portage JavaScript de preprocessing.py, (c) 2026 Intelligences Ouvertes, licence MIT.
   Le texte complet de la licence est dans LICENCES.txt. */
const ENT = {"AElig":"Æ","Aacute":"Á","Acirc":"Â","Agrave":"À","Alpha":"Α","Aring":"Å","Atilde":"Ã","Auml":"Ä","Beta":"Β","Ccedil":"Ç","Chi":"Χ","Dagger":"‡","Delta":"Δ","ETH":"Ð","Eacute":"É","Ecirc":"Ê","Egrave":"È","Epsilon":"Ε","Eta":"Η","Euml":"Ë","Gamma":"Γ","Iacute":"Í","Icirc":"Î","Igrave":"Ì","Iota":"Ι","Iuml":"Ï","Kappa":"Κ","Lambda":"Λ","Mu":"Μ","Ntilde":"Ñ","Nu":"Ν","OElig":"Œ","Oacute":"Ó","Ocirc":"Ô","Ograve":"Ò","Omega":"Ω","Omicron":"Ο","Oslash":"Ø","Otilde":"Õ","Ouml":"Ö","Phi":"Φ","Pi":"Π","Prime":"″","Psi":"Ψ","Rho":"Ρ","Scaron":"Š","Sigma":"Σ","THORN":"Þ","Tau":"Τ","Theta":"Θ","Uacute":"Ú","Ucirc":"Û","Ugrave":"Ù","Upsilon":"Υ","Uuml":"Ü","Xi":"Ξ","Yacute":"Ý","Yuml":"Ÿ","Zeta":"Ζ","aacute":"á","acirc":"â","acute":"´","aelig":"æ","agrave":"à","alefsym":"ℵ","alpha":"α","amp":"&","and":"∧","ang":"∠","aring":"å","asymp":"≈","atilde":"ã","auml":"ä","bdquo":"„","beta":"β","brvbar":"¦","bull":"•","cap":"∩","ccedil":"ç","cedil":"¸","cent":"¢","chi":"χ","circ":"ˆ","clubs":"♣","cong":"≅","copy":"©","crarr":"↵","cup":"∪","curren":"¤","dArr":"⇓","dagger":"†","darr":"↓","deg":"°","delta":"δ","diams":"♦","divide":"÷","eacute":"é","ecirc":"ê","egrave":"è","empty":"∅","emsp":" ","ensp":" ","epsilon":"ε","equiv":"≡","eta":"η","eth":"ð","euml":"ë","euro":"€","exist":"∃","fnof":"ƒ","forall":"∀","frac12":"½","frac14":"¼","frac34":"¾","frasl":"⁄","gamma":"γ","ge":"≥","gt":">","hArr":"⇔","harr":"↔","hearts":"♥","hellip":"…","iacute":"í","icirc":"î","iexcl":"¡","igrave":"ì","image":"ℑ","infin":"∞","int":"∫","iota":"ι","iquest":"¿","isin":"∈","iuml":"ï","kappa":"κ","lArr":"⇐","lambda":"λ","lang":"〈","laquo":"«","larr":"←","lceil":"⌈","ldquo":"“","le":"≤","lfloor":"⌊","lowast":"∗","loz":"◊","lrm":"‎","lsaquo":"‹","lsquo":"‘","lt":"<","macr":"¯","mdash":"—","micro":"µ","middot":"·","minus":"−","mu":"μ","nabla":"∇","nbsp":" ","ndash":"–","ne":"≠","ni":"∋","not":"¬","notin":"∉","nsub":"⊄","ntilde":"ñ","nu":"ν","oacute":"ó","ocirc":"ô","oelig":"œ","ograve":"ò","oline":"‾","omega":"ω","omicron":"ο","oplus":"⊕","or":"∨","ordf":"ª","ordm":"º","oslash":"ø","otilde":"õ","otimes":"⊗","ouml":"ö","para":"¶","part":"∂","permil":"‰","perp":"⊥","phi":"φ","pi":"π","piv":"ϖ","plusmn":"±","pound":"£","prime":"′","prod":"∏","prop":"∝","psi":"ψ","quot":"\"","rArr":"⇒","radic":"√","rang":"〉","raquo":"»","rarr":"→","rceil":"⌉","rdquo":"”","real":"ℜ","reg":"®","rfloor":"⌋","rho":"ρ","rlm":"‏","rsaquo":"›","rsquo":"’","sbquo":"‚","scaron":"š","sdot":"⋅","sect":"§","shy":"­","sigma":"σ","sigmaf":"ς","sim":"∼","spades":"♠","sub":"⊂","sube":"⊆","sum":"∑","sup":"⊃","sup1":"¹","sup2":"²","sup3":"³","supe":"⊇","szlig":"ß","tau":"τ","there4":"∴","theta":"θ","thetasym":"ϑ","thinsp":" ","thorn":"þ","tilde":"˜","times":"×","trade":"™","uArr":"⇑","uacute":"ú","uarr":"↑","ucirc":"û","ugrave":"ù","uml":"¨","upsih":"ϒ","upsilon":"υ","uuml":"ü","weierp":"℘","xi":"ξ","yacute":"ý","yen":"¥","yuml":"ÿ","zeta":"ζ","zwj":"‍","zwnj":"‌","apos":"'"};
const W = '\\p{L}\\p{N}_';
const esc = s => s.replace(/[.*+?^${}()|[\]\\\-]/g, '\\$&');

const ISO16 = '\xa0ĄąŁ€„Š§š©Ș«Ź\xadźŻ°±ČłŽ”¶·žčș»ŒœŸżÀÁÂĂÄĆÆÇÈÉÊËÌÍÎÏĐŃÒÓÔŐÖŚŰÙÚÛÜĘȚßàáâăäćæçèéêëìíîïđńòóôőöśűùúûüęțÿ';
/* iso-8859-16 est écrit en dur : tous les moteurs ne le décodent pas. */
const dec = codec => codec === 'iso-8859-16' ? { decode: a => a[0] < 160 ? String.fromCharCode(a[0]) : ISO16[a[0] - 160] } : new TextDecoder(codec);
const table = codec => { const m = new Map(); const d = dec(codec);
  for (let i = 0; i < 256; i++) { const c = d.decode(new Uint8Array([i])); if (!m.has(c)) m.set(c, i); } return m; };
const REV = { cp1252: table('windows-1252'), cp1250: table('windows-1250'), iso: table('iso-8859-16') };
const cont = (codec, keepC1) => { const d = dec(codec); let s = '';
  for (let i = 128; i < 192; i++) { const c = d.decode(new Uint8Array([i])); if (keepC1 || c.charCodeAt(0) > 0x9f) s += c; } return s; };
const CONT = '\\x80-¿€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const SEQ1252 = new RegExp(`[ÂÃÅÆâ][${CONT}]{1,2}`, 'gu');
const SEQ1250 = new RegExp(`[ĂĹ][${cont('windows-1250', false).replace(/[\]\\^-]/g, '\\$&')}]{1,2}`, 'g');
const SEQ16 = new RegExp(`Ă[${cont('iso-8859-16', true).replace(/[\]\\^-]/g, '\\$&')}]{1,2}`, 'g');
const PLAUSIBLE = /^[\xa0-ÿĀ-ſ‐-―‘-‟†‡•…‰‹›€™ˆ˜]+$/;
const FRANCAIS = /^[àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ\xa0«»‘’‚“”„…–—•€°]+$/;
const isUp = c => !!c && /^\p{Lu}$/u.test(c);
const utf8 = new TextDecoder('utf-8', { fatal: true });

function passe(s, re, codec) {
  let n = 0;
  s = s.replace(re, (seq, off, str) => {
    if (seq[0] === 'Å' && '²³¹'.includes(seq[1])) return seq;
    if (codec !== 'cp1252' && isUp(str[off - 1]) && isUp(str[off + seq.length])) return seq;
    for (const k of [seq.length, seq.length - 1]) {
      if (k < 2) break;
      const b = []; let ok = true;
      for (const ch of seq.slice(0, k)) { const v = REV[codec].get(ch); if (v === undefined) { ok = false; break; } b.push(v); }
      if (!ok) continue;
      let t; try { t = utf8.decode(new Uint8Array(b)); } catch { continue; }
      if (PLAUSIBLE.test(t) && (codec === 'cp1252' || FRANCAIS.test(t))) { n++; return t + seq.slice(k); }
    }
    return seq;
  });
  return [s, n];
}
const FIN_PHRASE = new RegExp(`(?:[${W}][${W}]|[)»”"]) ?[.!?…][»”")]?[ \\n]+$`, 'u');
const FIN_PARA = /[.!?…,:;][»”")]? *\n *\n *$/;
function encodage(s) {
  let seqs = 0, ec = 0, passes = [];
  if (s.includes('Ă') || s.includes('Ĺ')) {
    passes = [[SEQ1250, 'cp1250'], [SEQ16, 'iso']];
    if ((s.match(/Ă[šźȘ]/g) || []).length > (s.match(/Ă[¨®Ş´]/g) || []).length) passes.reverse();
  }
  for (let i = 0; i < 3; i++) {
    let k, k2; [s, k] = passe(s, SEQ1252, 'cp1252'); seqs += k;
    for (const [re, c] of passes) { [s, k2] = passe(s, re, c); seqs += k2; ec += k2; k += k2; }
    if (!k) break;
  }
  s = s.replace(/â\? ?¦/g, '…');
  s = s.replace(new RegExp(`(?<=[${W}]-)[ÃĂ] -(?=[${W}])`, 'gu'), m => m[0] === 'Ă' && !ec ? m : 'à-');
  s = s.replace(/(?<=[a-zà-öø-ÿ])([ÃĂ]) (?=[,.])/g, m => m[0] === 'Ă' && !ec ? m : 'à');
  s = s.replace(/[ÃĂ](?=[ \n]|$)/g, (m, i, str) => {
    if (isUp(str[i - 1]) && isUp(str[i - 2])) return m;
    if (m === 'Ă' && !ec) return m;
    if (i === 0 || !/\p{L}/u.test(str[i - 1])) {
      if (/(?:\||= )$/.test(str.slice(Math.max(0, i - 8), i))) return m;
      if (!seqs && /^ [»:;,.!?)\]|=]/.test(str.slice(i + 1))) return m;
    }
    const av = str.slice(Math.max(0, i - 12), i);
    return FIN_PHRASE.test(av) || FIN_PARA.test(av) || !str.slice(0, i).trim() ? 'À' : 'à';
  });
  s = s.replace(/(?<=[0-9a-zà-öø-ÿ«“])Â(?= )|(?<=[!-~»à-öø-ÿ])Â(?= [?!:;»])/g, '');
  return s.replace(/^ *Â *$/gm, '');
}
const CORPS = '(?:[A-Za-z][A-Za-z0-9]{1,30}|#[0-9]{1,7}|#[xX][0-9A-Fa-f]{1,6});';
const ENTITE = new RegExp('&' + CORPS, 'g');
const DOUBLE = new RegExp('^&(?:amp|#0*38|#[xX]0*26);(?=' + CORPS + ')');
const c1252 = new TextDecoder('windows-1252');
function entites(s) {
  return s.replace(ENTITE, (e, off, str) => {
    if (DOUBLE.test(str.slice(off, off + 60))) return e;
    const b = e.slice(1, -1);
    if (b[0] !== '#') return ENT[b] ?? e;
    const v = /^#x/i.test(b) ? parseInt(b.slice(2), 16) : parseInt(b.slice(1), 10);
    if (v >= 0x80 && v < 0xa0) return c1252.decode(new Uint8Array([v]));
    if (v === 0 || v > 0x10ffff || (v >= 0xd800 && v < 0xe000)) return '\ufffd';
    return String.fromCodePoint(v);
  });
}
const strip = s => s.replace(/^\s+|\s+$/g, '');
function n0(s) {
  s = encodage(entites(s)).normalize('NFC');
  s = s.replace(/\r\n|\r|\u2028|\u2029|\x85|\x0b|\x0c/g, '\n');
  s = s.replace(/[\x00-\x08\x0e-\x1f\x7f-\x84\x86-\x9f\xad\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff\ufff9-\ufffb]/g, '');
  s = s.replace(/(?<![^\x00-\x7f])[\u200c\u200d]|[\u200c\u200d](?![^\x00-\x7f])/g, '');
  s = s.replace(/[\t\xa0\u1680\u2000-\u200a\u202f\u205f\u3000]/g, ' ').replace(/ {2,}/g, ' ');
  return strip(s.replace(/^ +| +$/gm, '').replace(/\n{3,}/g, '\n\n'));
}

const OUVRE = '«"“', FERME = '»"”';
function paire(t) {
  const m = t.match(/^([\s*_]*)([«"“])\s?/), f = t.match(/\s?([»"”])([\s*_]*)$/);
  if (m && f && m[0].length < f.index) {
    const o = m[2], fe = f[1];
    if (OUVRE.indexOf(o) === FERME.indexOf(fe)) {
      const d = t.slice(m[0].length, f.index);
      if (!d.includes(fe) && !(o !== fe && d.includes(o))) return [m[1] + d + f[2], 1];
    }
  }
  return [t, 0];
}
function titreCourt(l) {
  const s = strip(strip(l).replace(/^[*_#]+|[*_#]+$/g, ''));
  return !!s && [...s].length <= 90 && !'.;,")»”'.includes(s.at(-1)) && s.split(/\s+/).length <= 12;
}
function enveloppe(t) {
  let L = t.split('\n'); const p = L.filter(l => strip(l));
  if (p.length && p.every(l => l.trimStart().startsWith('>')))
    t = L.map(l => l.replace(/^\s*>+ ?/, '')).join('\n').replace(/^\n+|\n+$/g, '');
  let k; [t, k] = paire(t);
  if (!k) { L = t.split('\n'); if (L.length >= 2 && titreCourt(L[0])) { const [c, k2] = paire(L.slice(1).join('\n')); if (k2) t = L[0] + '\n' + c; } }
  return t;
}
const LIGNE_TAB = /^ *\|.*\| *$/;
const SEP_TAB = /^ *\|?(?: *:?-{2,}:? *\|)+ *:?-{2,}:? *\|? *$|^ *\|(?: *:?-{2,}:? *\|)+ *$/;
function tableaux(t) {
  const L = t.split('\n'), dans = new Set(); let i = 0;
  while (i < L.length) {
    if (LIGNE_TAB.test(L[i])) { let j = i; while (j < L.length && LIGNE_TAB.test(L[j])) j++;
      if (j - i >= 2) for (let k = i; k < j; k++) dans.add(k); i = j; } else i++;
  }
  if (!dans.size) return t;
  const out = [];
  L.forEach((l, k) => { if (dans.has(k)) { if (SEP_TAB.test(l)) return;
    l = strip(l).replace(/^\|+|\|+$/g, '').split('|').map(strip).filter(Boolean).join(' '); } out.push(l); });
  return out.join('\n');
}
const LET = '\\p{L}\\p{N}';
const ITAL1 = new RegExp(`(?<![*${W}\\\\])\\*(?=[${LET}]|[«"“'(])([^*\\n]*?[^\\s*])\\*(?![*${W}])`, 'gu');
const ITAL2 = new RegExp(`(?<![_${W}])_(?=[${LET}]|[«"“'(])([^_\\n]*?[^\\s_])_(?![_${W}])`, 'gu');
function markdown(t) {
  t = tableaux(t);
  t = t.replace(/^[ \t]*(```|~~~)[^\n]*$\n?/gm, '')
    .replace(/^[ \t]*(?:([-*_])([ \t]*\1){2,}|\*(?:[ \t]*\*)*)[ \t]*$\n?/gm, '')
    .replace(/^[ \t]*#{1,6}[ \t]+(.*?)[ \t]*#*[ \t]*$/gm, '$1')
    .replace(/^[ \t]*(?:> ?)+/gm, '')
    .replace(/!\[([^\]\n]{0,500})\]\([^)\n]{0,500}\)/g, '$1')
    .replace(/\[([^\]\n]{1,500})\]\((?:[^)\s]{1,500})(?: "[^"\n]{0,500}")?\)/g, '$1');
  for (let i = 0; i < 4; i++) {
    const a = t;
    t = t.replace(/(\*\*|__)(?=[^\s*_])((?:(?!\1)[^\n])*?[^\s*_])\1/g, '$2').replace(ITAL1, '$1').replace(ITAL2, '$1');
    if (a === t) break;
  }
  return t.replace(/~~(?=\S)((?:(?!~~)[^\n])+?)(?<=\S)~~/g, '$1')
    .replace(/^\*(?=[^\s*])|(?<=[^\s*])\*$/gm, '')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/(?<!\\)\\([*_#>`\[\]()\-+.!|~])/g, '$1');
}
function etiquette(t) {
  const L = t.split('\n');
  for (let k = 0; k < L.length; k++) if (strip(L[k])) {
    L[k] = L[k].replace(/^(\s*)(?:titre|objet|sujet|title|subject|accroche)\s*:\s*(?=\S)/i, '$1'); return L.join('\n'); }
  return t;
}
const puces = t => t.split('\n').map(l => /^ *([-*_])( *\1){2,} *$/.test(l) ? l :
  l.replace(/^ *(?:[-*+] +|[•◦▪▫‣●○■□➢➤►▶∙·–—] *|-(?=[A-ZÀ-Ý"]))(?=\S)/, '')).join('\n');
const numeros = t => t.replace(/^ *(?:\d{1,2}|[a-z]|[ivx]{1,4}|[IVX]{1,4})[.)] +(?=\S)|^ *[A-Z]\) +(?=\S)/gm, '');

const TYPO = { '’': "'", '‘': "'", 'ʼ': "'", '´': "'", '′': "'", '`': "'", '‚': "'", '“': '"', '”': '"', '„': '"', '‟': '"', '″': '"', '«': '"', '»': '"', '‹': "'", '›': "'", '‐': '-', '‑': '-', '‒': '-', '–': '-', '—': '-', '―': '-', '−': '-', '⁃': '-', '…': '...', 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl', 'ﬅ': 'st', 'ﬆ': 'st', 'ᵉ': 'e', 'ʳ': 'r', 'ᵈ': 'd', 'ˢ': 's', 'ⁿ': 'n', 'ᵒ': 'o', 'ᵃ': 'a', 'ˡ': 'l', 'ᵐ': 'm', 'ᵗ': 't', '⁰': '0', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-', '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'œ': 'oe', 'Œ': 'OE', 'æ': 'ae', 'Æ': 'AE' };
const R_TYPO = new RegExp('[' + Object.keys(TYPO).join('') + ']', 'gu');
const L1 = '\\p{L}';
const TIRET = new RegExp(`(?<= )-(?=(?:qu|[cdjlmnstCDJLMNST])'${L1}|${L1}{2,})(?=(?:qu|[cdjlmnstCDJLMNST])'|${L1}*[aeiouyàâéèêëîïôöùûüAEIOUYÀÂÉÈÊËÎÏÔÖÙÛÜ])`, 'gu');
const ORD = new RegExp(`(?<![${W}])([XVI]{1,5}|\\d{1,2}) (e|er|ème|eme)(?![${W}])`, 'gu');
const ESP_PT = new RegExp(`(?<=[${W})\\]"]) +(?=[.,](?:\\s|$))`, 'gu');
const TT = new RegExp(`(?<!\\S)--(?=\\s)|^--(?=${L1})`, 'gmu');
function typographie(t) {
  t = t.replace(/([«“‹]) +/g, '$1').replace(/ +([»”›])/g, '$1').replace(R_TYPO, c => TYPO[c]);
  t = t.replace(TT, '-').replace(/^-(?=[A-ZÀ-Ý"])/gm, '- ').replace(TIRET, '- ');
  t = t.replace(/(?<=\S) +(?=[;:!?%](?!\S*\/\/))/g, '').replace(ESP_PT, '').replace(/(?<!\.)\.\.(?!\.)|\.{4,}/g, '...');
  t = t.replace(ORD, '$1$2').replace(/ +[•▪◦●] +/g, ' - ');
  return t.replace(/[^\x00-\x7f]/gu, c => { if (!isUp(c)) return c;
    const b = c.normalize('NFD').replace(/\p{M}/gu, ''); return b !== c && /^[A-Z]$/.test(b) ? b : c; });
}
const DECOR = new Set('✓✔✅☑✗✘❌❎⚠★☆✨✦✧❤♥♡☀☺☹✌✍✏✒✳✴❇❗❓❕❔⭐⭕');
const SPEC = new Set([8986, 8987, 9000, 9167, 11013, 11014, 11015, 11035, 11036, 11088, 11093, 12336, 12349, 65039, 65038, 8419, 8205]);
const symb = c => { const o = c.codePointAt(0); return (o >= 126976 && o <= 129791) || (o >= 9728 && o <= 10175 && c !== '→') || DECOR.has(c) || SPEC.has(o) || (o >= 9193 && o <= 9203) || (o >= 9208 && o <= 9210); };
const symboles = t => [...t.replace(/[→⇒➔➜➡⟶⟹↦]|(?<= )-{1,2}>(?= )|(?<= )=>(?= )/g, ' ')].filter(c => !symb(c)).join('');

function sansDessin(c) {
  const o = c.codePointAt(0);
  if (o === 0x3164 || o === 0xffa0 || o === 0x2800) return ' ';
  if ((o >= 0xfe00 && o <= 0xfe0f) || (o >= 0xe0100 && o <= 0xe01ef) || (o >= 0x180b && o <= 0x180f) || [0x34f, 0x115f, 0x1160, 0x17b4, 0x17b5, 0x1d159, 0x16fe4].includes(o) || /^(\p{Cc}|\p{Cf}|\p{Cn}|\p{Cs})$/u.test(c)) return '';
  return null;
}
const invisibles = t => t.replace(/[^\s!-~¡-ɏ‐-‧‰-⁞₠-₿]+/gu, w => {
  const cs = [...w], r = cs.map(sansDessin);
  if (r.some(x => x !== null) && !r.some((x, i) => x === null && /^\p{Lo}$/u.test(cs[i]))) return cs.map((c, i) => r[i] ?? c).join('');
  return w; });

const zip = (a, b) => Object.fromEntries([...a].map((c, i) => [c, [...b][i]]));
const SOSIES = zip('АВЕКМНОРСТУХІЈЅԌԚԜаеорсухіјѕһԁԛԝӏΑΒΕΖΗΙΚΜΝΟΡΤΥΧοօոսհ', 'ABEKMHOPCTYXIJSGQWaeopcyxijshdqwlABEZHIKMNOPTYXoonuh');
const LARGES = { ...zip('αβγεηικνρτυχω', 'abyenikvptuxw'), ...zip('ɑɡıɩткмпгивнᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘꞯʀꜱᴛᴜᴠᴡʏᴢ', 'agiitkmnrubhabcdefghijklmnopqrstuvwyz') };
const LK = Object.keys(LARGES).join('');
const R_LARGE = new RegExp(`(?<=[a-zß-ÿ])[${LK}]|[${LK}](?=[a-zß-ÿ])`, 'u');
const R_MOT = /(?:\p{L}[\u0300-\u036f]*)+/gu;
const R_SOSIE = new RegExp('[' + Object.keys(SOSIES).join('') + ']', 'u');
function homoglyphes(t) {
  t = t.replace(/[\u{1d400}-\u{1d7ff}ℊℎℯℴ０-９Ａ-Ｚａ-ｚ]+/gu, m => m.normalize('NFKC'));
  const mots = R_LARGE.test(t) ? t.match(R_MOT) || [] : [];
  const L = mots.filter(m => [...m].length > 3 && R_LARGE.test(m));
  const glisse = new Set(L).size >= 5 && L.length >= mots.length / 20;
  if (!glisse && !R_SOSIE.test(t)) return t;
  const tab = glisse ? { ...SOSIES, ...LARGES } : SOSIES;
  const M = [...t.matchAll(R_MOT)];
  const g = M.map(m => { const r = [...m[0].normalize('NFD')].filter(c => /\p{L}/u.test(c) && !(c in tab)); const la = r.filter(c => /[A-Za-zÀ-ɏ]/.test(c)).length;
    return !r.length ? 'S' : la > r.length - la ? 'L' : 'E'; });
  const n = x => g.filter(y => y === x).length;
  if (n('E') > n('L')) return t;
  const ap = Array(M.length).fill('L');
  for (let i = M.length - 2; i >= 0; i--) ap[i] = g[i + 1] === 'S' ? ap[i + 1] : g[i + 1];
  let out = '', fin = 0, av = 'L';
  M.forEach((m, i) => {
    if (g[i] === 'L' || (g[i] === 'S' && av === 'L' && ap[i] === 'L')) {
      const w = [...m[0].normalize('NFD')].map(c => tab[c] ?? c).join('').normalize('NFC');
      if (w !== m[0]) { out += t.slice(fin, m.index) + w; fin = m.index + m[0].length; } }
    if (g[i] !== 'S') av = g[i];
  });
  return out + t.slice(fin);
}
const lignes = t => strip(t.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n'));
function aplatir(t) {
  const L = t.split('\n').map(strip).filter(Boolean);
  if (!L.length) return '';
  let s = L[0];
  for (let i = 1; i < L.length; i++) s += (/[\p{L}\p{N}]$/u.test(L[i - 1]) && /^[A-ZÀ-Ý0-9"']/.test(L[i]) ? '. ' : ' ') + L[i];
  return s;
}
const MAX = 60000;
function couper(t) { if (t.length <= MAX) return t; const i = Math.max(t.lastIndexOf(' ', MAX - 1), t.lastIndexOf('\n', MAX - 1)); return t.slice(0, i > MAX / 2 ? i : MAX).trimEnd(); }
function boucle(t) {
  for (let i = 0; i < 12; i++) {
    const a = t;
    t = lignes(symboles(numeros(puces(enveloppe(markdown(invisibles(t)))))));
    t = t.replace(/(?<=[a-zà-ÿ0-9,])\n(?=[a-zà-ÿ])/g, ' ');
    t = lignes(n0(homoglyphes(typographie(etiquette(t)))));
    if (t === a) break;
  }
  return t;
}
export function normaliser(texte) { return couper(aplatir(boucle(aplatir(boucle(n0(couper(texte || ''))))))); }
