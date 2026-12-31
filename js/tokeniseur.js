/* Découpage WordPiece compatible avec le tokenizer de Teneur, avec positions dans le texte. */
export class Tokeniseur {
  constructor(json) {
    this.vocab = new Map(Object.entries(json.model.vocab));
    this.unk = json.model.unk_token; this.max = json.model.max_input_chars_per_word;
    const pre = json.pre_tokenizer.pretokenizers.map(p => p.pattern.Regex);
    const emoji = pre[3];
    this.reAp = new RegExp("(?:(?<![\\p{L}\\p{N}_\\p{M}])[cmnjstdlCMNJSTDL]|[qQ][uU]|[pP][uU][iI][sS][qQ][uU]|[lL][oO][rR][sS][qQ][uU]|[qQ][uU][eE][lL][qQ][uU]|[pP][rR][eE][sS][qQ][uU]|[qQ][uU][oO][iI][qQ][uU]|[jJ][uU][sS][qQ][uU])['´’]|['´’](?:[sdmtSDMT]|[lL][lL]|[vV][eE]|[rR][eE])(?![\\p{L}\\p{N}_\\p{M}])|\\p{P}{1,4}|[^\\p{L}\\p{N}\\p{Z}]", 'gu');
    try { this.reEm = new RegExp(emoji, 'gu'); } catch { this.reEm = null; }
  }
  couper(t, re, base) {
    const out = []; let p = 0;
    for (const m of t.matchAll(re)) { if (m.index > p) out.push([t.slice(p, m.index), base + p]); if (m[0]) out.push([m[0], base + m.index]); p = m.index + m[0].length; }
    if (p < t.length) out.push([t.slice(p), base + p]);
    return out;
  }
  encoder(texte) {
    let ps = this.couper(texte, / {1,4}/g, 0).filter(([s]) => s !== ' ');
    ps = ps.flatMap(([s, b]) => this.couper(s, this.reAp, b));
    if (this.reEm) ps = ps.flatMap(([s, b]) => this.couper(s, this.reEm, b));
    const ids = [], pos = [];
    for (const [s, b] of ps) {
      const c = [...s];
      const off = [0]; for (const x of c) off.push(off.at(-1) + x.length);
      const r = []; let i = 0, ok = c.length <= this.max;
      while (ok && i < c.length) {
        let j = c.length, id;
        for (; j > i; j--) { id = this.vocab.get((i ? '##' : '') + c.slice(i, j).join('')); if (id !== undefined) break; }
        if (j === i) { ok = false; break; }
        r.push([id, b + off[i], b + off[j]]); i = j;
      }
      if (!ok) { ids.push(this.vocab.get(this.unk)); pos.push([b, b + s.length]); }
      else for (const [id, x, y] of r) { ids.push(id); pos.push([x, y]); }
    }
    return { ids, pos };
  }
}
