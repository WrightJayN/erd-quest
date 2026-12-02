/* ERD Quest — relational algebra: parser, evaluator (set semantics), step trace and SQL translation.
   Syntax (symbols or ASCII):  σ[cond](E)  π[a, b](E)  ρ[a->b](E)  E ⋈ F  E ⋈[cond] F  E × F  E ∪ F  E ∩ F  E − F  E ÷ F
   ASCII: sigma pi rho join union intersect minus times divide. Binary × ⋈ ÷ bind tighter than ∪ ∩ −. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const RA = (ERD.RA = ERD.RA || {});

  class RAError extends Error {}
  RA.RAError = RAError;
  const fail = (m) => { throw new RAError(m); };

  /* ---------------- tokens for the outer expression ---------------- */
  const UNARY = { 'σ': 'sel', sigma: 'sel', select: 'sel', 'π': 'proj', pi: 'proj', project: 'proj', 'ρ': 'ren', rho: 'ren', rename: 'ren' };
  const BINARY = { '×': '×', '*': '×', times: '×', '⋈': '⋈', join: '⋈', '÷': '÷', divide: '÷', '∪': '∪', union: '∪', '∩': '∩', intersect: '∩', '−': '−', '-': '−', minus: '−' };
  const PROD = new Set(['×', '⋈', '÷']);

  function tokenize(src) {
    const toks = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '(' || c === ')') { toks.push({ t: c, i }); i++; continue; }
      if (BINARY[c] && !/[A-Za-z]/.test(c)) {
        toks.push({ t: 'bin', op: BINARY[c], i }); i++;
        if (BINARY[c] === '⋈') { toks[toks.length - 1].cond = readBracket(); }
        continue;
      }
      if (UNARY[c]) { toks.push({ t: 'un', op: UNARY[c], i }); i++; toks[toks.length - 1].arg = readBracket(true); continue; }
      if (/[A-Za-z_]/.test(c)) {
        let j = i; while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
        const w = src.slice(i, j), lw = w.toLowerCase();
        const nextBracket = /^\s*(\[|_\{)/.test(src.slice(j));
        if (UNARY[lw] && nextBracket) { toks.push({ t: 'un', op: UNARY[lw], i }); i = j; toks[toks.length - 1].arg = readBracket(true); continue; }
        if (BINARY[lw] && lw.length > 1) {
          toks.push({ t: 'bin', op: BINARY[lw], i }); i = j;
          if (BINARY[lw] === '⋈') toks[toks.length - 1].cond = readBracket();
          continue;
        }
        toks.push({ t: 'id', v: w, i }); i = j; continue;
      }
      fail(`I don't recognise “${c}” here.`);
    }
    return toks;

    /** read [ ... ] or _{ ... } (with an optional leading "_") that follows a σ π ρ ⋈ */
    function readBracket(required) {
      let j = i; // i has already advanced past the operator for symbols; for words it is set before the call
      while (j < src.length && /\s/.test(src[j])) j++;
      let open = null, close = null;
      if (src[j] === '[') { open = '['; close = ']'; j++; }
      else if (src[j] === '_' && src[j + 1] === '{') { open = '{'; close = '}'; j += 2; }
      else if (src[j] === '{') { open = '{'; close = '}'; j++; }
      if (!open) { if (required) fail('After σ, π or ρ put the details in square brackets, e.g. σ[Major=\'CS\'](Student).'); return null; }
      let depth = 1, k = j, quote = null;
      while (k < src.length && depth) {
        const ch = src[k];
        if (quote) { if (ch === quote) quote = null; }
        else if (ch === '\'' || ch === '"') quote = ch;
        else if (ch === open) depth++;
        else if (ch === close) depth--;
        k++;
      }
      if (depth) fail(`The bracket ${open} is never closed.`);
      const inner = src.slice(j, k - 1);
      i = k;
      return inner;
    }
  }

  /* ---------------- parser ---------------- */
  RA.parse = function (src) {
    const toks = tokenize(src);
    let p = 0;
    const peek = () => toks[p];
    const next = () => toks[p++];
    const parseSet = () => {
      let left = parseProd();
      while (peek() && peek().t === 'bin' && !PROD.has(peek().op)) {
        const op = next().op;
        left = { t: 'bin', op, l: left, r: parseProd() };
      }
      return left;
    };
    const parseProd = () => {
      let left = parseUnary();
      while (peek() && peek().t === 'bin' && PROD.has(peek().op)) {
        const tk = next();
        const node = { t: 'bin', op: tk.op, l: left, r: parseUnary() };
        if (tk.cond) node.cond = parseCond(tk.cond);
        left = node;
      }
      return left;
    };
    const parseUnary = () => {
      const tk = peek();
      if (!tk) fail('The expression ends too soon. Something is missing after the last operator.');
      if (tk.t === 'un') {
        next();
        const child = parseUnary();
        if (tk.op === 'sel') return { t: 'sel', cond: parseCond(tk.arg), raw: tk.arg.trim(), child };
        if (tk.op === 'proj') {
          const cols = tk.arg.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
          if (!cols.length) fail('π needs at least one attribute, e.g. π[Name, Major](Student).');
          return { t: 'proj', cols, child };
        }
        const arg = tk.arg.replace(/→/g, '->');
        if (!arg.includes('->')) return { t: 'ren', map: {}, name: arg.trim(), child };
        const map = {};
        arg.split(',').forEach((pair) => {
          const [a, b] = pair.split('->').map((s) => s.trim());
          if (!a || !b) fail('ρ needs pairs like old->new, e.g. ρ[SID->SID2](Student).');
          map[a] = b;
        });
        return { t: 'ren', map, child };
      }
      if (tk.t === '(') {
        next();
        const e = parseSet();
        if (!peek() || peek().t !== ')') fail('A “(” is never closed.');
        next();
        return e;
      }
      if (tk.t === 'id') { next(); return { t: 'rel', name: tk.v }; }
      if (tk.t === ')') fail('There is a “)” with no matching “(”.');
      fail('An operator is missing its left-hand side.');
    };
    if (!toks.length) fail('Type an expression to see its result.');
    const ast = parseSet();
    if (p < toks.length) {
      const t = toks[p];
      if (t.t === 'id') fail(`“${t.v}” is unexpected. Put an operator (⋈ × ∪ ∩ − ÷) between two relations.`);
      if (t.t === '(') fail('Unexpected “(”. A σ, π or ρ must come before the bracket.');
      fail('Unexpected symbol near the end of the expression.');
    }
    return ast;
  };

  /* ---------------- conditions ---------------- */
  function parseCond(raw) {
    const s = raw || '';
    const toks = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      const two = s.slice(i, i + 2);
      if (['<=', '>=', '!=', '<>', '&&', '||', '=='].includes(two)) { toks.push({ k: 'op', v: two }); i += 2; continue; }
      if ('=<>≤≥≠'.includes(c)) { toks.push({ k: 'op', v: c }); i++; continue; }
      if (c === '∧') { toks.push({ k: 'and' }); i++; continue; }
      if (c === '∨') { toks.push({ k: 'or' }); i++; continue; }
      if (c === '¬' || c === '!') { toks.push({ k: 'not' }); i++; continue; }
      if (c === '(' || c === ')') { toks.push({ k: c }); i++; continue; }
      if (c === '\'' || c === '"') {
        let j = i + 1; while (j < s.length && s[j] !== c) j++;
        if (j >= s.length) fail(`A text value that starts with ${c} is never closed.`);
        toks.push({ k: 'val', v: s.slice(i + 1, j), str: true }); i = j + 1; continue;
      }
      if (/[0-9.]/.test(c) || (c === '-' && /[0-9]/.test(s[i + 1] || ''))) {
        let j = i + 1; while (j < s.length && /[0-9.]/.test(s[j])) j++;
        toks.push({ k: 'val', v: Number(s.slice(i, j)) }); i = j; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i; while (j < s.length && /[A-Za-z0-9_.]/.test(s[j])) j++;
        const w = s.slice(i, j), lw = w.toLowerCase();
        if (lw === 'and') toks.push({ k: 'and' }); else if (lw === 'or') toks.push({ k: 'or' }); else if (lw === 'not') toks.push({ k: 'not' });
        else toks.push({ k: 'attr', v: w });
        i = j; continue;
      }
      fail(`I don't understand “${c}” in the condition “${s.trim()}”.`);
    }
    let p = 0;
    const peek = () => toks[p];
    const orE = () => { let l = andE(); while (peek() && peek().k === 'or') { p++; l = { c: 'or', l, r: andE() }; } return l; };
    const andE = () => { let l = notE(); while (peek() && peek().k === 'and') { p++; l = { c: 'and', l, r: notE() }; } return l; };
    const notE = () => { if (peek() && peek().k === 'not') { p++; return { c: 'not', e: notE() }; } return atom(); };
    const operand = () => {
      const t = toks[p++];
      if (!t) fail(`The condition “${s.trim()}” ends too soon.`);
      if (t.k === 'attr') return { a: t.v };
      if (t.k === 'val') return { v: t.v, str: !!t.str };
      fail(`Expected an attribute or a value in “${s.trim()}”.`);
    };
    const atom = () => {
      if (peek() && peek().k === '(') { p++; const e = orE(); if (!peek() || peek().k !== ')') fail('A “(” in the condition is never closed.'); p++; return e; }
      const l = operand();
      const o = toks[p++];
      if (!o || o.k !== 'op') fail(`Expected a comparison (=, <, >, ≤, ≥, ≠) in “${s.trim()}”.`);
      return { c: 'cmp', op: o.v, l, r: operand() };
    };
    if (!toks.length) fail('The condition in the brackets is empty.');
    const e = orE();
    if (p < toks.length) fail(`Something is left over in the condition “${s.trim()}”. Join conditions with ∧ (and) or ∨ (or).`);
    return e;
  }

  const evalCond = (c, cols, row) => {
    if (c.c === 'and') return evalCond(c.l, cols, row) && evalCond(c.r, cols, row);
    if (c.c === 'or') return evalCond(c.l, cols, row) || evalCond(c.r, cols, row);
    if (c.c === 'not') return !evalCond(c.e, cols, row);
    const val = (o) => {
      if (o.a !== undefined) { const i = cols.indexOf(o.a); if (i < 0) fail(`There is no attribute “${o.a}” here. Available: ${cols.join(', ')}.`); return row[i]; }
      return o.v;
    };
    const a = val(c.l), b = val(c.r);
    const num = typeof a === 'number' && typeof b === 'number';
    const x = num ? a : String(a), y = num ? b : String(b);
    switch (c.op) {
      case '=': case '==': return x === y;
      case '!=': case '<>': case '≠': return x !== y;
      case '<': return x < y;
      case '>': return x > y;
      case '<=': case '≤': return x <= y;
      default: return x >= y;
    }
  };
  const checkCondAttrs = (c, cols) => {
    if (c.c === 'and' || c.c === 'or') { checkCondAttrs(c.l, cols); checkCondAttrs(c.r, cols); return; }
    if (c.c === 'not') { checkCondAttrs(c.e, cols); return; }
    [c.l, c.r].forEach((o) => {
      if (o.a !== undefined && !cols.includes(o.a)) {
        const other = o === c.r ? c.l : c.r;
        const quoteTip = o === c.r && other.a !== undefined && cols.includes(other.a) ? ` If “${o.a}” is a text value, put it in quotes: '${o.a}'.` : '';
        fail(`There is no attribute “${o.a}” here. Available: ${cols.join(', ')}.${quoteTip}`);
      }
    });
  };

  /* ---------------- evaluation ---------------- */
  const dedupe = (rows) => { const seen = new Set(); return rows.filter((r) => { const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; }); };
  const T = (cols, rows) => ({ cols, rows: dedupe(rows) });

  const OP_NAME = { '×': '×', '⋈': '⋈', '÷': '÷', '∪': '∪', '∩': '∩', '−': '−' };
  RA.show = function show(n) {
    if (n.t === 'rel') return n.name;
    if (n.t === 'sel') return `σ[${n.raw}](${show(n.child)})`;
    if (n.t === 'proj') return `π[${n.cols.join(', ')}](${show(n.child)})`;
    if (n.t === 'ren') return `ρ[${n.name || Object.entries(n.map).map(([a, b]) => `${a}->${b}`).join(', ')}](${show(n.child)})`;
    const wrap = (x) => (x.t === 'bin' ? `(${show(x)})` : show(x));
    return `${wrap(n.l)} ${OP_NAME[n.op]} ${wrap(n.r)}`;
  };

  /** evaluate against db = { RelName: {cols, rows} }; returns { table, steps } */
  RA.evaluate = function (ast, db) {
    const steps = [];
    const ev = (n) => {
      let out;
      if (n.t === 'rel') {
        const key = Object.keys(db).find((k) => k.toLowerCase() === n.name.toLowerCase());
        if (!key) fail(`There is no relation called “${n.name}”. Available: ${Object.keys(db).join(', ')}.`);
        out = { cols: db[key].cols.slice(), rows: db[key].rows.map((r) => r.slice()) };
        n._cols = out.cols;
        return out;
      }
      if (n.t === 'sel') {
        const c = ev(n.child);
        checkCondAttrs(n.cond, c.cols);
        out = T(c.cols, c.rows.filter((r) => evalCond(n.cond, c.cols, r)));
      } else if (n.t === 'proj') {
        const c = ev(n.child);
        const idx = n.cols.map((a) => { const i = c.cols.indexOf(a); if (i < 0) fail(`π: there is no attribute “${a}” to keep. Available: ${c.cols.join(', ')}.`); return i; });
        out = T(n.cols.slice(), c.rows.map((r) => idx.map((i) => r[i])));
      } else if (n.t === 'ren') {
        const c = ev(n.child);
        Object.keys(n.map).forEach((a) => { if (!c.cols.includes(a)) fail(`ρ: there is no attribute “${a}” to rename. Available: ${c.cols.join(', ')}.`); });
        out = { cols: c.cols.map((a) => n.map[a] || a), rows: c.rows };
        if (new Set(out.cols).size !== out.cols.length) fail('ρ: two attributes would end up with the same name.');
      } else {
        const l = ev(n.l), r = ev(n.r);
        const common = l.cols.filter((a) => r.cols.includes(a));
        if (n.op === '×' || (n.op === '⋈' && n.cond)) {
          if (common.length) fail(`${n.op}: both sides have “${common.join(', ')}”. Rename one side first with ρ, e.g. ρ[${common[0]}->${common[0]}2](…).`);
          const rows = [];
          l.rows.forEach((a) => r.rows.forEach((b) => rows.push([...a, ...b])));
          out = T([...l.cols, ...r.cols], rows);
          if (n.cond) { checkCondAttrs(n.cond, out.cols); out = T(out.cols, out.rows.filter((row) => evalCond(n.cond, out.cols, row))); }
        } else if (n.op === '⋈') {
          const li = common.map((a) => l.cols.indexOf(a)), ri = common.map((a) => r.cols.indexOf(a));
          const extra = r.cols.map((a, i) => i).filter((i) => !common.includes(r.cols[i]));
          const rows = [];
          l.rows.forEach((a) => r.rows.forEach((b) => { if (li.every((x, k) => a[x] === b[ri[k]])) rows.push([...a, ...extra.map((i) => b[i])]); }));
          out = T([...l.cols, ...extra.map((i) => r.cols[i])], rows);
        } else if (n.op === '÷') {
          if (!r.cols.every((a) => l.cols.includes(a)) || r.cols.length >= l.cols.length) fail(`÷: the right side's attributes (${r.cols.join(', ')}) must be a proper subset of the left side's (${l.cols.join(', ')}).`);
          const keep = l.cols.filter((a) => !r.cols.includes(a));
          const ki = keep.map((a) => l.cols.indexOf(a)), si = r.cols.map((a) => l.cols.indexOf(a));
          const have = new Set(l.rows.map((row) => JSON.stringify(row)));
          const cands = dedupe(l.rows.map((row) => ki.map((i) => row[i])));
          const rows = cands.filter((cand) => r.rows.every((s) => {
            const full = new Array(l.cols.length);
            ki.forEach((i, k) => { full[i] = cand[k]; }); si.forEach((i, k) => { full[i] = s[k]; });
            return have.has(JSON.stringify(full));
          }));
          out = T(keep, rows);
        } else {
          const same = l.cols.length === r.cols.length && l.cols.every((a) => r.cols.includes(a));
          if (!same) fail(`${n.op}: both sides need exactly the same attributes. Left has (${l.cols.join(', ')}), right has (${r.cols.join(', ')}). Use π or ρ to line them up.`);
          const order = l.cols.map((a) => r.cols.indexOf(a));
          const rrows = r.rows.map((row) => order.map((i) => row[i]));
          const rk = new Set(rrows.map((x) => JSON.stringify(x)));
          if (n.op === '∪') out = T(l.cols, [...l.rows, ...rrows]);
          else if (n.op === '∩') out = T(l.cols, l.rows.filter((x) => rk.has(JSON.stringify(x))));
          else out = T(l.cols, l.rows.filter((x) => !rk.has(JSON.stringify(x))));
        }
      }
      n._cols = out.cols;
      steps.push({ label: RA.show(n), cols: out.cols, rows: out.rows });
      return out;
    };
    const table = ev(ast);
    return { table, steps };
  };

  /** compare a student's result with the expected one (attribute order and row order don't matter) */
  RA.compare = function (got, want) {
    const same = got.cols.length === want.cols.length && got.cols.every((a) => want.cols.includes(a));
    if (!same) return { ok: false, colsOk: false, missing: [], extra: [] };
    const order = want.cols.map((a) => got.cols.indexOf(a));
    const g = new Set(got.rows.map((r) => JSON.stringify(order.map((i) => r[i]))));
    const w = new Set(want.rows.map((r) => JSON.stringify(r)));
    const missing = [...w].filter((x) => !g.has(x)).map((x) => JSON.parse(x));
    const extra = [...g].filter((x) => !w.has(x)).map((x) => JSON.parse(x));
    return { ok: !missing.length && !extra.length, colsOk: true, missing, extra };
  };

  /* ---------------- SQL translation (needs an evaluated AST: nodes carry _cols) ---------------- */
  const sqlVal = (o) => (o.a !== undefined ? o.a : o.str ? `'${String(o.v).replace(/'/g, "''")}'` : String(o.v));
  const sqlCond = (c) => {
    if (c.c === 'and') return `${sqlCond(c.l)} AND ${sqlCond(c.r)}`;
    if (c.c === 'or') return `(${sqlCond(c.l)} OR ${sqlCond(c.r)})`;
    if (c.c === 'not') return `NOT (${sqlCond(c.e)})`;
    const op = { '==': '=', '≠': '<>', '!=': '<>', '≤': '<=', '≥': '>=' }[c.op] || c.op;
    return `${sqlVal(c.l)} ${op} ${sqlVal(c.r)}`;
  };
  RA.toSQL = function (ast) {
    const sub = (n) => (n.t === 'rel' ? n.name : `(${go(n)})`);
    const go = (n) => {
      switch (n.t) {
        case 'rel': return `SELECT * FROM ${n.name}`;
        case 'sel': return `SELECT * FROM ${sub(n.child)} WHERE ${sqlCond(n.cond)}`;
        case 'proj': return `SELECT DISTINCT ${n.cols.join(', ')} FROM ${sub(n.child)}`;
        case 'ren': return Object.keys(n.map).length ? `SELECT ${n.child._cols.map((a) => (n.map[a] ? `${a} AS ${n.map[a]}` : a)).join(', ')} FROM ${sub(n.child)}` : go(n.child);
        default: {
          if (n.op === '÷') return `-- division has no single SQL operator: use NOT EXISTS (or GROUP BY … HAVING COUNT(*) = …)`;
          const l = `SELECT * FROM ${sub(n.l)}`, r = `SELECT * FROM ${sub(n.r)}`;
          if (n.op === '∪') return `${l}\nUNION\n${r}`;
          if (n.op === '∩') return `${l}\nINTERSECT\n${r}`;
          if (n.op === '−') return `${l}\nEXCEPT\n${r}`;
          if (n.op === '×') return `SELECT * FROM ${sub(n.l)} CROSS JOIN ${sub(n.r)}`;
          return n.cond ? `SELECT * FROM ${sub(n.l)} JOIN ${sub(n.r)} ON ${sqlCond(n.cond)}` : `SELECT * FROM ${sub(n.l)} NATURAL JOIN ${sub(n.r)}`;
        }
      }
    };
    return `${go(ast)};`;
  };
})();
