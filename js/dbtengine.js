/* ERD Quest — small engines behind the "types of database" levels:
   a mini key-value store (Redis-style commands), row-vs-column block counting, shard-key distribution, graph hops. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const D = (ERD.DBT = ERD.DBT || {});

  /* ---------------- key-value store ---------------- */
  D.kvNew = () => ({ str: {}, ttl: {}, hash: {}, list: {}, set: {} });
  D.kvTokens = function (line) {
    const out = []; let cur = '', q = null, has = false;
    for (const c of line.trim()) {
      if (q) { if (c === q) q = null; else cur += c; continue; }
      if (c === '"' || c === '\'') { q = c; has = true; continue; }
      if (/\s/.test(c)) { if (cur || has) out.push(cur); cur = ''; has = false; continue; }
      cur += c;
    }
    if (q) return null;
    if (cur || has) out.push(cur);
    return out;
  };
  const numbered = (arr) => (arr.length ? arr.map((x, i) => `${i + 1}) "${x}"`).join('\n') : '(empty list or set)');
  /** run one command; returns the text Redis would print */
  D.kvExec = function (s, line) {
    const t = D.kvTokens(line);
    if (t === null) return '(error) ERR unbalanced quotes';
    if (!t.length) return '';
    const cmd = t[0].toUpperCase(), a = t.slice(1);
    const need = (n, exact) => (exact ? a.length === n : a.length >= n);
    const bad = () => `(error) ERR wrong number of arguments for '${cmd.toLowerCase()}' command`;
    const exists = (k) => k in s.str || k in s.hash || k in s.list || k in s.set;
    switch (cmd) {
      case 'SET': {
        if (!need(2)) return bad();
        const ex = a.findIndex((x, i) => i >= 2 && x.toUpperCase() === 'EX');
        const n = ex >= 0 ? Number(a[ex + 1]) : null;
        if (ex >= 0 && (!Number.isInteger(n) || n <= 0)) return '(error) ERR invalid expire time in set';
        s.str[a[0]] = a[1]; delete s.ttl[a[0]];
        if (ex >= 0) s.ttl[a[0]] = n;
        return 'OK';
      }
      case 'GET': if (!need(1, true)) return bad(); if (a[0] in s.hash || a[0] in s.list || a[0] in s.set) return '(error) WRONGTYPE Operation against a key holding the wrong kind of value'; return a[0] in s.str ? `"${s.str[a[0]]}"` : '(nil)';
      case 'DEL': { if (!need(1)) return bad(); let n = 0; a.forEach((k) => { if (exists(k)) { delete s.str[k]; delete s.hash[k]; delete s.list[k]; delete s.set[k]; delete s.ttl[k]; n++; } }); return `(integer) ${n}`; }
      case 'EXISTS': return need(1, true) ? `(integer) ${exists(a[0]) ? 1 : 0}` : bad();
      case 'INCR': {
        if (!need(1, true)) return bad();
        const v = a[0] in s.str ? Number(s.str[a[0]]) : 0;
        if (!Number.isInteger(v)) return '(error) ERR value is not an integer or out of range';
        s.str[a[0]] = String(v + 1); return `(integer) ${v + 1}`;
      }
      case 'TTL': return need(1, true) ? `(integer) ${a[0] in s.ttl ? s.ttl[a[0]] : exists(a[0]) ? -1 : -2}` : bad();
      case 'HSET': {
        if (a.length < 3 || a.length % 2 === 0) return bad();
        const h = (s.hash[a[0]] = s.hash[a[0]] || {}); let n = 0;
        for (let i = 1; i < a.length; i += 2) { if (!(a[i] in h)) n++; h[a[i]] = a[i + 1]; }
        return `(integer) ${n}`;
      }
      case 'HGET': return need(2, true) ? (s.hash[a[0]] && a[1] in s.hash[a[0]] ? `"${s.hash[a[0]][a[1]]}"` : '(nil)') : bad();
      case 'HGETALL': return need(1, true) ? (s.hash[a[0]] ? numbered(Object.entries(s.hash[a[0]]).flat()) : '(empty list or set)') : bad();
      case 'RPUSH': case 'LPUSH': {
        if (!need(2)) return bad();
        const l = (s.list[a[0]] = s.list[a[0]] || []);
        a.slice(1).forEach((v) => (cmd === 'RPUSH' ? l.push(v) : l.unshift(v)));
        return `(integer) ${l.length}`;
      }
      case 'LRANGE': {
        if (!need(3, true)) return bad();
        const l = s.list[a[0]] || [], n = l.length;
        let i = Number(a[1]), j = Number(a[2]);
        if (!Number.isInteger(i) || !Number.isInteger(j)) return '(error) ERR value is not an integer or out of range';
        if (i < 0) i = Math.max(0, n + i); if (j < 0) j = n + j;
        return numbered(l.slice(i, j + 1));
      }
      case 'SADD': {
        if (!need(2)) return bad();
        const m = (s.set[a[0]] = s.set[a[0]] || []); let n = 0;
        a.slice(1).forEach((v) => { if (!m.includes(v)) { m.push(v); n++; } });
        return `(integer) ${n}`;
      }
      case 'SMEMBERS': return need(1, true) ? numbered(s.set[a[0]] || []) : bad();
      case 'KEYS': return numbered([...new Set([...Object.keys(s.str), ...Object.keys(s.hash), ...Object.keys(s.list), ...Object.keys(s.set)])]);
      default: return `(error) ERR unknown command '${t[0]}'`;
    }
  };

  /* ---------------- row store vs column store ---------------- */
  /** blocks touched when reading `cells` ([row, col] pairs) from a table of nRows × nCols stored in `layout` ('row'|'col') */
  D.blocksTouched = function (nRows, nCols, blockSize, layout, cells) {
    const idx = (r, c) => (layout === 'row' ? r * nCols + c : c * nRows + r);
    const blocks = new Set(cells.map(([r, c]) => Math.floor(idx(r, c) / blockSize)));
    return { blocks, total: Math.ceil((nRows * nCols) / blockSize), idx };
  };

  /* ---------------- sharding ---------------- */
  D.hashStr = (s) => [...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0);

  /* ---------------- graphs ---------------- */
  D.neighbours = (edges, n) => edges.filter(([a, b]) => a === n || b === n).map(([a, b]) => (a === n ? b : a));
  D.hops = function (edges, from) {
    const dist = { [from]: 0 }, q = [from];
    while (q.length) { const n = q.shift(); D.neighbours(edges, n).forEach((m) => { if (!(m in dist)) { dist[m] = dist[n] + 1; q.push(m); } }); }
    return dist;
  };
})();
