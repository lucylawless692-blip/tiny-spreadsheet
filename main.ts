// Tiny spreadsheet evaluator: implements the make.fun formula subset (SPEC v1) over /input/<id>/workbook.txt,
// writing /output/<id>/values.txt per instance. Values: number | string | boolean | null (blank) | {e} (error).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const EC = {};
const er = (c) => EC[c] || (EC[c] = { e: c });
const isE = (v) => v !== null && typeof v === 'object' && typeof v.e === 'string';
const fin = (v) => (Number.isFinite(v) ? v : er('#NUM!'));
const NR = /^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
function tn(v) {
  if (typeof v === 'number') return v;
  if (v === null) return 0;
  if (isE(v)) return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const m = NR.exec(v);
  if (!m) return er('#VALUE!');
  return m[2] ? Number(m[1]) / 100 : Number(m[1]);
}
function tt(v) {
  if (typeof v === 'string') return v;
  if (v === null) return '';
  if (isE(v)) return v;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return v === 0 ? '0' : String(Number(v.toPrecision(15)));
}
function tb(v) {
  if (typeof v === 'boolean') return v;
  if (isE(v)) return v;
  if (v === null) return false;
  if (typeof v === 'number') return v !== 0;
  const u = v.toUpperCase();
  return u === 'TRUE' ? true : u === 'FALSE' ? false : er('#VALUE!');
}
const rk = (v) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
function ord(a, b) {
  if (a === null || b === null) {
    if (a === null && b === null) return 0;
    if (a === null) a = typeof b === 'number' ? 0 : typeof b === 'string' ? '' : false;
    else b = typeof a === 'number' ? 0 : typeof a === 'string' ? '' : false;
  }
  const x = rk(a), y = rk(b);
  if (x !== y) return x < y ? -1 : 1;
  if (x === 1) { const p = a.toLowerCase(), q = b.toLowerCase(); return p < q ? -1 : p > q ? 1 : 0; }
  const p = Number(a), q = Number(b);
  return p < q ? -1 : p > q ? 1 : 0;
}
function dfc(y, m, d) {
  y -= m <= 2 ? 1 : 0;
  const e = Math.floor(y / 400), o = y - e * 400;
  return e * 146097 + o * 365 + Math.floor(o / 4) - Math.floor(o / 100) + Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1 - 719468;
}
function cfd(z) {
  z += 719468;
  const e = Math.floor(z / 146097), w = z - e * 146097;
  const o = Math.floor((w - Math.floor(w / 1460) + Math.floor(w / 36524) - Math.floor(w / 146096)) / 365);
  const y = w - (365 * o + Math.floor(o / 4) - Math.floor(o / 100)), mp = Math.floor((5 * y + 2) / 153);
  const m = mp + (mp < 10 ? 3 : -9);
  return [o + e * 400 + (m <= 2 ? 1 : 0), m, y - Math.floor((153 * mp + 2) / 5) + 1];
}
const RE = /\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
function tk(s) {
  const out = [];
  let p = 0;
  while (p < s.length) {
    if (/^\s*$/.test(s.slice(p))) break;
    RE.lastIndex = p;
    const m = RE.exec(s);
    p = RE.lastIndex;
    if (m[1] !== undefined) out.push({ t: 0, v: Number(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 1, v: m[2].slice(1, -1).replaceAll('""', '"') });
    else if (m[3] !== undefined) out.push({ t: 2, v: m[3].replaceAll('$', '') });
    else if (m[4] !== undefined) out.push({ t: 4, v: m[4].toUpperCase() });
    else out.push({ t: 3, v: m[5] });
  }
  return out;
}
const cr = (s) => [s.charCodeAt(0) - 64, Number(s.slice(1))];
function parse(s) {
  const ts = tk(s);
  let i = 0;
  const op = (v) => ts[i] !== undefined && ts[i].t === 3 && ts[i].v === v;
  function L(nx, os) {
    let a = nx();
    while (ts[i] !== undefined && ts[i].t === 3 && os.includes(ts[i].v)) { const o = ts[i++].v; a = ['b', o, a, nx()]; }
    return a;
  }
  function prim() {
    const t = ts[i++];
    if (t.t === 0 || t.t === 1) return ['v', t.v];
    if (t.t === 2) {
      const ps = t.v.split(':'), A = cr(ps[0]);
      if (ps[1] === undefined) return ['r', A[0], A[1]];
      const B = cr(ps[1]);
      return ['g', Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[0], B[0]), Math.max(A[1], B[1])];
    }
    if (t.t === 4) {
      if (op('(')) {
        i++;
        const as = [];
        if (!op(')')) { as.push(cmp()); while (op(',')) { i++; as.push(cmp()); } }
        i++;
        return ['f', t.v, as];
      }
      if (t.v === 'TRUE') return ['v', true];
      if (t.v === 'FALSE') return ['v', false];
      return ['n', t.v];
    }
    const e = cmp();
    i++;
    return e;
  }
  function un() { if (op('-') || op('+')) { const o = ts[i++].v; return ['u', o, un()]; } return prim(); }
  function pct() { let a = un(); while (op('%')) { i++; a = ['p', a]; } return a; }
  function pw() { return L(pct, ['^']); }
  function pr() { return L(pw, ['*', '/']); }
  function sm() { return L(pr, ['+', '-']); }
  function ct() { return L(sm, ['&']); }
  function cmp() { return L(ct, ['=', '<>', '<', '>', '<=', '>=']); }
  return cmp();
}
function konst(s) {
  if (s.startsWith("'")) return s.slice(1);
  if (s === 'TRUE') return true;
  if (s === 'FALSE') return false;
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s;
}
function binop(op, a, b) {
  if (op === '&') { const s = tt(a); if (isE(s)) return s; const t = tt(b); return isE(t) ? t : s + t; }
  if (op === '=' || op === '<>' || op === '<' || op === '>' || op === '<=' || op === '>=') {
    if (isE(a)) return a;
    if (isE(b)) return b;
    const o = ord(a, b);
    return op === '=' ? o === 0 : op === '<>' ? o !== 0 : op === '<' ? o < 0 : op === '>' ? o > 0 : op === '<=' ? o <= 0 : o >= 0;
  }
  const x = tn(a);
  if (isE(x)) return x;
  const y = tn(b);
  if (isE(y)) return y;
  if (op === '+') return fin(x + y);
  if (op === '-') return fin(x - y);
  if (op === '*') return fin(x * y);
  if (op === '/') return y === 0 ? er('#DIV/0!') : fin(x / y);
  if (x === 0 && y === 0) return er('#NUM!');
  if (x === 0 && y < 0) return er('#DIV/0!');
  const p = Math.pow(x, y);
  return Number.isNaN(p) ? er('#NUM!') : fin(p);
}
function fmt(v) {
  if (isE(v)) return v.e;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'string') return JSON.stringify(v);
  if (v === null) return '0';
  return String(v === 0 ? 0 : v);
}
function wb(text) {
  const cells = new Map(), forms = [];
  for (const line of text.split('\n')) {
    if (line === '') continue;
    const t = line.indexOf('\t'), ref = line.slice(0, t), [c, r] = cr(ref), content = line.slice(t + 1);
    const cell = { c, r, ref, f: content.startsWith('='), v: undefined, ast: null };
    if (cell.f) { cell.ast = parse(content.slice(1)); forms.push(cell); } else cell.v = konst(content);
    cells.set(r * 32 + c, cell);
  }
  const deps = new Map();
  const collect = (n, set) => {
    if (n[0] === 'r') { const x = cells.get(n[2] * 32 + n[1]); if (x && x.f) set.add(x); }
    else if (n[0] === 'g') { for (const x of forms) if (x.c >= n[1] && x.c <= n[3] && x.r >= n[2] && x.r <= n[4]) set.add(x); }
    else if (n[0] === 'b') { collect(n[2], set); collect(n[3], set); }
    else if (n[0] === 'u') collect(n[2], set);
    else if (n[0] === 'p') collect(n[1], set);
    else if (n[0] === 'f') for (const a of n[2]) collect(a, set);
  };
  for (const cell of forms) { const set = new Set(); collect(cell.ast, set); deps.set(cell, set); }
  const circ = new Set();
  for (const cell of forms) {
    const seen = new Set(), stack = [...deps.get(cell)];
    while (stack.length) {
      const x = stack.pop();
      if (x === cell) { circ.add(cell); break; }
      if (seen.has(x)) continue;
      seen.add(x);
      for (const y of deps.get(x)) stack.push(y);
    }
  }
  function cv(c, r) {
    const x = cells.get(r * 32 + c);
    if (x === undefined) return null;
    if (!x.f) return x.v;
    if (circ.has(x)) return er('#CIRC!');
    if (x.v === undefined) { const v = ev(x.ast); x.v = v === null ? 0 : v; }
    return x.v;
  }
  const rect = (n) => (n[0] === 'g' ? [n[1], n[2], n[3], n[4]] : n[0] === 'r' ? [n[1], n[2], n[1], n[2]] : null);
  const cellsOf = (q) => { const out = []; for (let r = q[1]; r <= q[3]; r++) for (let c = q[0]; c <= q[2]; c++) out.push(cv(c, r)); return out; };
  function nums(as) {
    const out = [];
    for (const a of as) {
      const q = rect(a);
      if (q) { for (const v of cellsOf(q)) { if (isE(v)) return v; if (typeof v === 'number') out.push(v); } }
      else { const v = tn(ev(a)); if (isE(v)) return v; out.push(v); }
    }
    return out;
  }
  function look(v, list, t) {
    let f = -1;
    for (let k = 0; k < list.length; k++) {
      const x = list[k];
      if (x === null || isE(x) || rk(x) !== rk(v)) continue;
      const o = ord(x, v);
      if (t === 0) { if (o === 0) return k; }
      else if (t === 1 ? o <= 0 : o >= 0) f = k;
      else break;
    }
    return f;
  }
  const wh = (v) => (isE(v) ? v : Math.trunc(v));
  function fn(name, as) {
    switch (name) {
      case 'SUM': case 'AVERAGE': case 'MIN': case 'MAX': {
        const xs = nums(as);
        if (isE(xs)) return xs;
        if (name === 'MIN' || name === 'MAX') {
          if (xs.length === 0) return 0;
          let m = xs[0];
          for (const x of xs) if (name === 'MIN' ? x < m : x > m) m = x;
          return m;
        }
        let s = 0;
        for (const x of xs) s += x;
        return name === 'SUM' ? fin(s) : xs.length ? fin(s / xs.length) : er('#DIV/0!');
      }
      case 'COUNT': {
        let n = 0;
        for (const a of as) {
          const q = rect(a);
          if (q) { for (const v of cellsOf(q)) if (typeof v === 'number') n++; }
          else { const v = ev(a); if (typeof v === 'number') n++; else if (typeof v === 'boolean' || (typeof v === 'string' && !isE(tn(v)))) n++; }
        }
        return n;
      }
      case 'IF': {
        if (as.length < 2 || as.length > 3) return er('#VALUE!');
        const c = tb(ev(as[0]));
        if (isE(c)) return c;
        return c ? ev(as[1]) : as.length === 3 ? ev(as[2]) : false;
      }
      case 'VLOOKUP': {
        if (as.length < 3 || as.length > 4) return er('#VALUE!');
        const v = ev(as[0]);
        if (isE(v)) return v;
        if (v === null) return er('#N/A');
        const q = rect(as[1]);
        if (!q) return er('#VALUE!');
        const col = wh(tn(ev(as[2])));
        if (isE(col)) return col;
        const ap = as.length === 4 ? tb(ev(as[3])) : true;
        if (isE(ap)) return ap;
        if (col < 1) return er('#VALUE!');
        if (col > q[2] - q[0] + 1) return er('#REF!');
        const keys = [];
        for (let r = q[1]; r <= q[3]; r++) keys.push(cv(q[0], r));
        const k = look(v, keys, ap ? 1 : 0);
        return k < 0 ? er('#N/A') : cv(q[0] + col - 1, q[1] + k);
      }
      case 'INDEX': {
        if (as.length < 2 || as.length > 3) return er('#VALUE!');
        const q = rect(as[0]);
        if (!q) return er('#VALUE!');
        let row = wh(tn(ev(as[1])));
        if (isE(row)) return row;
        let col = 1;
        if (as.length === 3) { col = wh(tn(ev(as[2]))); if (isE(col)) return col; }
        else if (q[1] === q[3] && q[2] > q[0]) { col = row; row = 1; }
        if (row < 1 || col < 1) return er('#VALUE!');
        if (row > q[3] - q[1] + 1 || col > q[2] - q[0] + 1) return er('#REF!');
        return cv(q[0] + col - 1, q[1] + row - 1);
      }
      case 'MATCH': {
        if (as.length < 2 || as.length > 3) return er('#VALUE!');
        const v = ev(as[0]);
        if (isE(v)) return v;
        if (v === null) return er('#N/A');
        const q = rect(as[1]);
        if (!q) return er('#VALUE!');
        let t = 1;
        if (as.length === 3) { t = wh(tn(ev(as[2]))); if (isE(t)) return t; t = Math.sign(t); }
        if (q[1] !== q[3] && q[0] !== q[2]) return er('#N/A');
        const k = look(v, cellsOf(q), t);
        return k < 0 ? er('#N/A') : k + 1;
      }
      case 'CONCAT': {
        let s = '';
        for (const a of as) {
          const q = rect(a);
          for (const v of q ? cellsOf(q) : [ev(a)]) { const t = tt(v); if (isE(t)) return t; s += t; }
        }
        return s;
      }
      case 'LEFT': case 'RIGHT': {
        if (as.length < 1 || as.length > 2) return er('#VALUE!');
        const t = tt(ev(as[0]));
        if (isE(t)) return t;
        const n = as.length === 2 ? wh(tn(ev(as[1]))) : 1;
        if (isE(n)) return n;
        if (n < 0) return er('#VALUE!');
        return name === 'LEFT' ? t.slice(0, n) : n === 0 ? '' : t.slice(-n);
      }
      case 'LEN': {
        if (as.length !== 1) return er('#VALUE!');
        const t = tt(ev(as[0]));
        return isE(t) ? t : t.length;
      }
      case 'DATE': {
        if (as.length !== 3) return er('#VALUE!');
        const p = [];
        for (const a of as) { const x = wh(tn(ev(a))); if (isE(x)) return x; p.push(x); }
        if (p[0] < 1900 || p[0] > 9999) return er('#NUM!');
        const mo = p[0] * 12 + p[1] - 1, yy = Math.floor(mo / 12);
        const s = dfc(yy, mo - yy * 12 + 1, 1) + p[2] - 1 + 25569;
        return s < 61 || s > 2958465 ? er('#NUM!') : s;
      }
      case 'YEAR': case 'MONTH': case 'DAY': {
        if (as.length !== 1) return er('#VALUE!');
        let n = tn(ev(as[0]));
        if (isE(n)) return n;
        n = Math.floor(n);
        if (n < 61 || n > 2958465) return er('#NUM!');
        const cd = cfd(n - 25569);
        return name === 'YEAR' ? cd[0] : name === 'MONTH' ? cd[1] : cd[2];
      }
    }
    return er('#NAME?');
  }
  function ev(n) {
    switch (n[0]) {
      case 'v': return n[1];
      case 'r': return cv(n[1], n[2]);
      case 'g': return er('#VALUE!');
      case 'n': return er('#NAME?');
      case 'u': { const v = ev(n[2]); if (n[1] === '+') return v; const x = tn(v); return isE(x) ? x : x === 0 ? 0 : -x; }
      case 'p': { const x = tn(ev(n[1])); return isE(x) ? x : x / 100; }
      case 'f': return fn(n[1], n[2]);
      case 'b': return binop(n[1], ev(n[2]), ev(n[3]));
    }
  }
  return forms.map((cell) => cell.ref + '\t' + fmt(cv(cell.c, cell.r)) + '\n').join('');
}
const I = process.env.MAKEFUN_INPUT_DIR || '/input', O = process.env.MAKEFUN_OUTPUT_DIR || '/output';
for (const id of readdirSync(I).sort()) {
  const out = wb(readFileSync(I + '/' + id + '/workbook.txt', 'utf8'));
  mkdirSync(O + '/' + id, { recursive: true });
  writeFileSync(O + '/' + id + '/values.txt', out);
}
