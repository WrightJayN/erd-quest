/* ERD Quest — semi-structured data helpers: JSON/XML parsing with friendly errors, structural comparison,
   a shuffle helper and tree views. */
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

  /** a random permutation of 0..n-1 (Fisher-Yates) */
  X.shuffled = function (n) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };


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
