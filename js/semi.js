/* ERD Quest — semi-structured data helpers: JSON/XML parsing with friendly errors, structural comparison,
   a small JSONPath evaluator and an XPath wrapper (the browser's own XPath engine). */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const X = (ERD.Semi = ERD.Semi || {});

  const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  X.typeOf = typeOf;

  /* ---------------- JSON ---------------- */
  X.parseJSON = function (text) {
    try { return { ok: true, value: JSON.parse(text) }; }
    catch (e) {
      const hints = [];
      if (/'[^']*'\s*:/.test(text) || /:\s*'[^']*'/.test(text)) hints.push('JSON text must use double quotes ("…"), never single quotes.');
      if (/[{,]\s*[A-Za-z_$][\w$]*\s*:/.test(text)) hints.push('Every key must be in double quotes, e.g. "name": "Ana".');
      if (/,\s*[}\]]/.test(text)) hints.push('There is a trailing comma before a closing } or ]. JSON does not allow that.');
      if (/\/\/|\/\*/.test(text)) hints.push('JSON has no comments.');
      if (!text.trim()) hints.push('Start with { for an object or [ for an array.');
      return { ok: false, error: String(e.message).replace(/^JSON\.parse: /, ''), hints };
    }
  };
  X.prettyJSON = (v) => JSON.stringify(v, null, 2);

  const canon = (v) => {
    const t = typeOf(v);
    if (t === 'array') return `[${v.map(canon).sort().join(',')}]`;
    if (t === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`;
    return JSON.stringify(v);
  };
  X.canonJSON = canon;

  /** list the differences between an expected and a given JSON value (arrays are compared without regard to order) */
  X.diffJSON = function diff(exp, got, path, out) {
    path = path || '$'; out = out || [];
    const te = typeOf(exp), tg = typeOf(got);
    if (te !== tg) { out.push(`At ${path}: expected ${te === 'null' ? 'null' : 'a ' + te}, but found ${tg === 'null' ? 'null' : 'a ' + tg}.`); return out; }
    if (te === 'object') {
      Object.keys(exp).forEach((k) => {
        if (!(k in got)) out.push(`Missing key "${k}" in ${path}.`);
        else diff(exp[k], got[k], `${path}.${k}`, out);
      });
      Object.keys(got).forEach((k) => { if (!(k in exp)) out.push(`Unexpected key "${k}" in ${path}.`); });
    } else if (te === 'array') {
      if (exp.length !== got.length) out.push(`${path} should have ${exp.length} item${exp.length === 1 ? '' : 's'}, but has ${got.length}.`);
      const pool = got.slice(), rest = [];
      exp.forEach((e) => { const i = pool.findIndex((g) => canon(g) === canon(e)); if (i >= 0) pool.splice(i, 1); else rest.push(e); });
      rest.forEach((e, k) => { if (pool[k] !== undefined) diff(e, pool[k], `${path}[…]`, out); });
    } else if (exp !== got) {
      out.push(`At ${path}: expected ${JSON.stringify(exp)}, but found ${JSON.stringify(got)}.`);
    }
    return out;
  };

  /* ---------------- XML ---------------- */
  X.parseXML = function (text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    const err = doc.querySelector('parsererror');
    if (!err) return { ok: true, doc };
    const raw = (err.textContent || '').replace(/\s+/g, ' ').trim();
    const hints = [];
    if (/<[^<>]*\s[\w:-]+\s*=\s*[^"'\s>][^<>]*>/.test(text)) hints.push('An attribute value must be in quotes, e.g. id="101".');
    const open = (text.match(/<[A-Za-z][^<>]*[^/]>/g) || []).length, close = (text.match(/<\/[A-Za-z][^<>]*>/g) || []).length;
    if (open !== close) hints.push('Every opening tag needs a closing tag (or be self-closing like <br/>).');
    const names = [...text.matchAll(/<(\/?)([A-Za-z][\w:-]*)/g)];
    const stack = [];
    for (const m of names) {
      if (m[1]) { const top = stack.pop(); if (top && top !== m[2] && top.toLowerCase() === m[2].toLowerCase()) { hints.push(`<${top}> is closed by </${m[2]}>. XML tag names are case-sensitive.`); break; } }
      else stack.push(m[2]);
    }
    if (!text.trim()) hints.push('Start with a root element, e.g. <student> … </student>.');
    return { ok: false, error: raw.replace(/^This page contains the following errors:/i, '').replace(/Below is a rendering of the page up to the first error\.?/i, '').trim(), hints };
  };

  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  X.xmlToTree = function (el) {
    const attrs = {};
    [...el.attributes].forEach((a) => { attrs[a.name] = a.value; });
    const kids = [...el.children].map(X.xmlToTree);
    const text = norm([...el.childNodes].filter((n) => n.nodeType === 3 || n.nodeType === 4).map((n) => n.data).join(' '));
    return { name: el.tagName, attrs, text, kids };
  };

  X.diffXML = function diff(exp, got, path, out) {
    path = path || ''; out = out || [];
    const here = `${path}/${exp.name}`;
    if (exp.name !== got.name) { out.push(`Expected an element <${exp.name}> at ${path || '/'}, but found <${got.name}>.`); return out; }
    Object.keys(exp.attrs).forEach((k) => {
      if (!(k in got.attrs)) out.push(`<${exp.name}> is missing the attribute ${k}="${exp.attrs[k]}".`);
      else if (got.attrs[k] !== exp.attrs[k]) out.push(`Attribute ${k} on <${exp.name}> should be "${exp.attrs[k]}", not "${got.attrs[k]}".`);
    });
    Object.keys(got.attrs).forEach((k) => { if (!(k in exp.attrs)) out.push(`<${got.name}> has an unexpected attribute ${k}.`); });
    if (exp.text !== got.text) out.push(exp.text ? `The text of <${exp.name}> should be "${exp.text}"${got.text ? `, not "${got.text}"` : ''}.` : `<${exp.name}> shouldn't contain the text "${got.text}" (the information belongs elsewhere).`);
    const names = [...new Set([...exp.kids, ...got.kids].map((k) => k.name))];
    names.forEach((n) => {
      const e = exp.kids.filter((k) => k.name === n), g = got.kids.filter((k) => k.name === n);
      if (e.length !== g.length) out.push(`${here} should contain ${e.length} <${n}> element${e.length === 1 ? '' : 's'}, but contains ${g.length}.`);
      e.forEach((ek, i) => { if (g[i]) diff(ek, g[i], here, out); });
    });
    return out;
  };

  /* ---------------- JSONPath (a practical subset) ---------------- */
  const children = (n) => (Array.isArray(n) ? n : n && typeof n === 'object' ? Object.values(n) : []);
  const descend = (n) => { const out = [n]; children(n).forEach((c) => out.push(...descend(c))); return out; };
  const lit = (s) => {
    s = s.trim();
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    if (/^'.*'$|^".*"$/.test(s)) return s.slice(1, -1);
    if (s === 'true') return true; if (s === 'false') return false; if (s === 'null') return null;
    throw new Error(`I can't read the value “${s}”. Text values need quotes, e.g. 'CS'.`);
  };
  const splitTop = (s, sep) => {
    const out = []; let cur = '', q = null;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (c === q) q = null; cur += c; continue; }
      if (c === '\'' || c === '"') { q = c; cur += c; continue; }
      if (s.startsWith(sep, i)) { out.push(cur); cur = ''; i += sep.length - 1; continue; }
      cur += c;
    }
    out.push(cur); return out;
  };
  const filterTest = (expr, item) => splitTop(expr, '||').some((orPart) => splitTop(orPart, '&&').every((cmp) => {
    const m = cmp.trim().match(/^@((?:\.[\w$]+|\['[^']+'\])*)\s*(?:(==|=|!=|<=|>=|<|>)\s*(.+))?$/);
    if (!m) throw new Error(`I can't read the filter “${cmp.trim()}”. Try something like ?(@.price < 10).`);
    let v = item;
    (m[1].match(/\.[\w$]+|\['[^']+'\]/g) || []).forEach((k) => { const key = k[0] === '.' ? k.slice(1) : k.slice(2, -2); v = v !== null && typeof v === 'object' ? v[key] : undefined; });
    if (!m[2]) return v !== undefined && v !== null && v !== false;
    const r = lit(m[3]);
    if (v === undefined || typeof v !== typeof r) return false;
    switch (m[2]) { case '=': case '==': return v === r; case '!=': return v !== r; case '<': return v < r; case '>': return v > r; case '<=': return v <= r; default: return v >= r; }
  }));

  X.jsonPath = function (expr, root) {
    try {
      const s = expr.trim();
      if (!s) throw new Error('Type a path. It starts with $ (the whole document).');
      if (s[0] !== '$') throw new Error('A JSONPath starts with $, which stands for the whole document. Example: $.name');
      let nodes = [root], i = 1;
      const ident = () => { const m = s.slice(i).match(/^[\w$-]+/); if (!m) throw new Error(`Expected a key name after “${s[i - 1]}” at position ${i}.`); i += m[0].length; return m[0]; };
      while (i < s.length) {
        if (s.startsWith('..', i)) {
          i += 2;
          if (s[i] === '*') { i++; nodes = nodes.flatMap((n) => descend(n).flatMap(children)); }
          else { const k = ident(); nodes = nodes.flatMap((n) => descend(n)).flatMap((n) => (n && typeof n === 'object' && !Array.isArray(n) && k in n ? [n[k]] : [])); }
        } else if (s[i] === '.') {
          i++;
          if (s[i] === '*') { i++; nodes = nodes.flatMap(children); }
          else { const k = ident(); nodes = nodes.flatMap((n) => (n && typeof n === 'object' && !Array.isArray(n) && k in n ? [n[k]] : [])); }
        } else if (s[i] === '[') {
          let depth = 0, j = i, q = null;
          for (; j < s.length; j++) {
            const c = s[j];
            if (q) { if (c === q) q = null; continue; }
            if (c === '\'' || c === '"') q = c; else if (c === '[' || c === '(') depth++; else if (c === ']' || c === ')') { depth--; if (!depth) break; }
          }
          if (j >= s.length) throw new Error('A [ is never closed.');
          const inner = s.slice(i + 1, j).trim();
          i = j + 1;
          if (inner === '*') nodes = nodes.flatMap(children);
          else if (/^-?\d+$/.test(inner)) { const k = Number(inner); nodes = nodes.flatMap((n) => { if (!Array.isArray(n)) return []; const v = n[k < 0 ? n.length + k : k]; return v === undefined ? [] : [v]; }); }
          else if (/^'.*'$|^".*"$/.test(inner)) { const k = inner.slice(1, -1); nodes = nodes.flatMap((n) => (n && typeof n === 'object' && !Array.isArray(n) && k in n ? [n[k]] : [])); }
          else if (inner.startsWith('?(') && inner.endsWith(')')) { const f = inner.slice(2, -1); nodes = nodes.flatMap((n) => children(n).filter((c) => filterTest(f, c))); }
          else throw new Error(`I can't read the bracket [${inner}]. Use [0], [*], ['key'] or [?(@.price < 10)].`);
        } else throw new Error(`Unexpected “${s[i]}” at position ${i}. Use . or [ ] to step into the data.`);
      }
      return { ok: true, values: nodes };
    } catch (e) { return { ok: false, error: e.message }; }
  };
  /** the display / comparison string of a JSON value */
  X.jsonKey = (v) => (typeof v === 'string' ? v : JSON.stringify(v));

  /* ---------------- XPath ---------------- */
  X.xpath = function (expr, doc) {
    if (!expr.trim()) return { ok: false, error: 'Type an XPath, e.g. //book/title' };
    try {
      const r = doc.evaluate(expr, doc, null, XPathResult.ANY_TYPE, null);
      const vals = [];
      if (r.resultType === XPathResult.NUMBER_TYPE) vals.push({ kind: 'number', text: String(r.numberValue) });
      else if (r.resultType === XPathResult.STRING_TYPE) vals.push({ kind: 'string', text: r.stringValue });
      else if (r.resultType === XPathResult.BOOLEAN_TYPE) vals.push({ kind: 'boolean', text: String(r.booleanValue) });
      else {
        let n;
        while ((n = r.iterateNext())) {
          if (n.nodeType === 2) vals.push({ kind: 'attribute', text: n.value, label: `@${n.name}` });
          else if (n.nodeType === 3) vals.push({ kind: 'text', text: norm(n.data) });
          else vals.push({ kind: 'element', text: norm(n.textContent), label: `<${n.tagName}>` });
        }
      }
      return { ok: true, values: vals };
    } catch (e) {
      return { ok: false, error: 'That is not a valid XPath expression. Check the slashes, brackets and quotes.' };
    }
  };

  /** a random permutation of 0..n-1 (Fisher-Yates) */
  X.shuffled = function (n) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  /** same multiset of strings? */
  X.sameStrings = (a, b) => a.length === b.length && [...a].sort().join('\u0001') === [...b].sort().join('\u0001');

  /* ---------------- tree views ---------------- */
  const esc = (s) => ERD.esc(s);
  X.jsonTreeHTML = function tree(v, key) {
    const k = key !== undefined ? `<span class="tkey">${esc(key)}</span>` : '';
    const t = typeOf(v);
    if (t === 'object') return `<li>${k}<span class="tkind">{ }</span><ul>${Object.keys(v).map((x) => tree(v[x], x)).join('')}</ul></li>`;
    if (t === 'array') return `<li>${k}<span class="tkind">[ ${v.length} ]</span><ul>${v.map((x, i) => tree(x, i)).join('')}</ul></li>`;
    return `<li>${k}<span class="tval ${t}">${esc(JSON.stringify(v))}</span></li>`;
  };
  X.xmlTreeHTML = function tree(el) {
    const attrs = [...el.attributes].map((a) => `<span class="tattr">@${esc(a.name)}=${esc(JSON.stringify(a.value))}</span>`).join('');
    const kids = [...el.children].map(tree).join('');
    const text = [...el.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).map((n) => `<li><span class="tval string">${esc(n.data.trim())}</span></li>`).join('');
    return `<li><span class="telem">&lt;${esc(el.tagName)}&gt;</span>${attrs}${kids || text ? `<ul>${text}${kids}</ul>` : ''}</li>`;
  };
})();
