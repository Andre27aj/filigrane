/* Enlève les traces laissées par un copier-coller, sans changer les phrases. */
import { mots } from './indices.js';
import { chercherMarques } from './marques.js';
const JUMELLES = Object.fromEntries([...'аaеeоoрpсcхxуyіiјjѕsАAВBЕEЅSІIЈJКKМMНHОOРPСCТTХXУYΑAΒBΕEΖZΗHΙIΚKΜMΝNΟOΡPΤTΥYΧXοoρpνv'].reduce((L, c, i, a) => i % 2 ? L : [...L, [c, a[i + 1]]], []));
const SIGNATURE = /utm_source=(?:chatgpt\.com|openai|copilot\.com|perplexity(?:\.ai)?|claude\.ai|gemini)\b/;
/* Ces noms demandent une décision humaine : on les signale sans y toucher. */
const HUMAIN = "Phrase où l'IA parle d'elle-même";

export function enleverTraces(t) {
  const faits = [], note = (n, un, des) => { if (n) faits.push(`${n} ${n > 1 ? des : un}`); }, M = chercherMarques(t); let s = t, n = 0;
  s = s.replace(/https?:\/\/[^\s)\]>"»]+/g, u => { if (!SIGNATURE.test(u)) return u; n++; return u.replace(/([?&])utm_source=[^&#]*(&?)/, (_, a, b) => b ? a : '').replace(/[?&](?=#|$)/, ''); }); note(n, "signature d'IA dans un lien", "signatures d'IA dans des liens");
  /* Les liens viennent d'être nettoyés : on relit les marques sur le texte à jour. */
  const Z = []; let codes = 0, inv = 0, faux = 0, esp = 0;
  for (const m of chercherMarques(s)) for (const [a, b] of m.zones) {
    if (m.nom === HUMAIN) continue; const x = s.slice(a, b); let r = '';
    if (/^(?:Code|Lien)/.test(m.nom)) codes++; else if (m.nom === 'Fausses lettres') { r = [...x].map(c => JUMELLES[c] ?? c).join(''); faux++; } else if (/^Espaces/.test(m.nom)) { r = ' '; esp++; } else inv++;
    Z.push([a, b, r]);
  }
  let p = Infinity; for (const [a, b, r] of Z.sort((x, y) => y[0] - x[0] || y[1] - x[1])) { if (b > p) continue; s = s.slice(0, a) + r + s.slice(b); p = a; }
  if (codes) s = s.replace(/[ \t]+(?=[.,]|\n|$)/g, '').replace(/(\S) {2,}(?=\S)/g, '$1 ');
  note(codes, "code laissé par une IA", 'codes laissés par une IA'); note(inv, 'groupe de caractères invisibles', 'groupes de caractères invisibles'); note(faux, 'mot avec de fausses lettres', 'mots avec de fausses lettres'); note(esp, 'espace inhabituelle', 'espaces inhabituelles');
  let md = 0; s = s.replace(/\*\*([^*\n]+)\*\*/g, (_, x) => { md++; return x; }).replace(/^#{1,6} +/gm, () => { md++; return ''; }).replace(/^(\s*)\* +/gm, (_, x) => { md++; return x + '- '; });
  note(md, 'signe de mise en forme (** ou #)', 'signes de mise en forme (** ou #)');
  let em = 0; s = s.replace(/^([ \t]*(?:- )?)(?:\p{Extended_Pictographic}[\ufe0f\u200d\p{Emoji_Modifier}]*)+[ \t]*/gmu, (x, a) => { if (/^[ \t]*(?:- )?[©®™]/.test(x)) return x; em++; return a; }); note(em, 'émoji en début de ligne', 'émojis en début de ligne');
  return { texte: s, faits, aRelire: M.some(m => m.nom === HUMAIN) };
}
/* Une réécriture est refusée si elle perd un chiffre, un nom ou une citation, en ajoute un, ou change trop la longueur. */
const reperes = t => [...(t.match(/\d+(?:[.,]\d+)?/g) || []), ...(t.match(/«[^»]+»/g) || []).map(x => x.replace(/\s/g, '')), ...(t.match(/(?<=[\p{Ll},;] )\p{Lu}[\p{L}-]+/gu) || [])];
export function fidele(o, c) {
  const A = new Set(reperes(o)), B = new Set(reperes(c)), a = mots(o).length, b = mots(c).length, plat = c.replace(/\s/g, ''), orig = o.replace(/\s/g, '');
  return b >= a * 0.45 && b <= a * 1.35 + 3 && [...A].every(x => plat.includes(x)) && [...B].every(x => orig.includes(x));
}
