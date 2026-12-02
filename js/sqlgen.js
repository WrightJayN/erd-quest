/* ERD Quest — relational schema → SQL (CREATE TABLE + sample data) and a lazy sql.js loader.
   Input relations have the shape produced by ERD.toRelational / the student's notation:
   { name, attrs: [{ name, pk, fk }], fks: [{ attrs: [names], ref: relationName }] } */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  const RESERVED = new Set(('order group select from where table index key values default check references primary foreign unique ' +
    'user set update delete insert into create drop alter column constraint join left right inner outer on as by having limit offset ' +
    'union all distinct case when then else end and or not null in is like between exists desc asc transaction view trigger ' +
    'rank role end grant to to_date date time timestamp year month day').split(' '));

  const ident = (s) => {
    let t = String(s || '').trim().replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    if (!t) t = 'unnamed';
    if (/^[0-9]/.test(t)) t = '_' + t;
    return RESERVED.has(t.toLowerCase()) ? `"${t}"` : t;
  };
  ERD.sqlIdent = ident;

  /* guess a column type from its name (a teaching default, not a rule) */
  function guessType(name) {
    const n = ERD.norm(name);
    if (/(dob|date|^day$)/.test(n)) return 'DATE';
    if (/(amount|budget|price|cost|salary|fee|balance|total|rate)/.test(n)) return 'DECIMAL(10,2)';
    if (/(^id$|id$|no$|^no|number|count|credits|quantity|qty|age|year|hours|duration)/.test(n) && !/(email|name|description)/.test(n)) return 'INTEGER';
    return 'VARCHAR(100)';
  }

  /** order tables so parents come before children (cycles and self-references are tolerated) */
  function orderTables(rels) {
    const byName = new Map(rels.map((r) => [r.name, r]));
    const out = [], state = new Map();
    const visit = (r) => {
      if (state.get(r.name)) return;
      state.set(r.name, 1);
      (r.fks || []).forEach((f) => { const p = byName.get(f.ref); if (p && p !== r) visit(p); });
      out.push(r);
    };
    rels.forEach(visit);
    return out;
  }

  /**
   * @returns {{ ddl: string, seed: string, tables: string[], warnings: string[] }}
   */
  ERD.toSQL = function (relations, opts) {
    const rows = (opts && opts.rows) || 4;
    const warnings = [];
    const rels = relations.filter((r) => r.name && r.name !== '(unnamed)' && r.attrs.some((a) => a.name));
    if (!rels.length) return { ddl: '', seed: '', tables: [], warnings: ['No relations yet.'] };
    const byName = new Map(rels.map((r) => [r.name, r]));
    const tableName = new Map(rels.map((r) => [r.name, ident(r.name)]));
    const pkCols = (r) => r.attrs.filter((a) => a.pk && a.name);
    const typeOf = new Map(); // "Rel.col" -> type
    const colType = (r, a) => {
      const k = `${r.name}.${a.name}`;
      if (typeOf.has(k)) return typeOf.get(k);
      let t = null;
      if (a.fk) {
        // inherit the type of the referenced key
        const f = (r.fks || []).find((g) => g.attrs.includes(a.name));
        const p = f && byName.get(f.ref);
        if (p && p !== r) {
          const pp = pkCols(p);
          const i = f.attrs.indexOf(a.name);
          const src = pp[i] || pp[0];
          if (src) t = colType(p, src);
        }
      }
      if (!t) t = guessType(a.name);
      typeOf.set(k, t);
      return t;
    };

    const ordered = orderTables(rels);
    const ddl = ordered.map((r) => {
      const lines = [];
      const pks = pkCols(r);
      r.attrs.filter((a) => a.name).forEach((a) => {
        lines.push(`  ${ident(a.name)} ${colType(r, a)}${a.pk ? ' NOT NULL' : ''}`);
      });
      if (pks.length) lines.push(`  PRIMARY KEY (${pks.map((a) => ident(a.name)).join(', ')})`);
      else warnings.push(`${r.name} has no primary key.`);
      (r.fks || []).forEach((f) => {
        const p = byName.get(f.ref);
        if (!p) { warnings.push(`${r.name}: a foreign key points to a relation that isn't named yet.`); return; }
        const pp = pkCols(p);
        const refCols = pp.length === f.attrs.length ? pp.map((a) => ident(a.name)).join(', ') : '';
        if (!refCols) warnings.push(`${r.name}: foreign key (${f.attrs.join(', ')}) doesn't line up with the key of ${p.name}.`);
        lines.push(`  FOREIGN KEY (${f.attrs.map(ident).join(', ')}) REFERENCES ${tableName.get(p.name)}${refCols ? ` (${refCols})` : ''}`);
      });
      return `CREATE TABLE ${tableName.get(r.name)} (\n${lines.join(',\n')}\n);`;
    }).join('\n\n');

    /* sample data: parents first; each FK group copies the key of one parent row */
    const data = new Map(); // rel name -> array of {col: value}
    const lit = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
    const sample = (r, a, i) => {
      const t = colType(r, a), n = ERD.norm(a.name);
      if (t === 'INTEGER') return i + 1;
      if (t === 'DECIMAL(10,2)') return Math.round((50 + i * 37.5) * 100) / 100;
      if (t === 'DATE') return `2025-0${(i % 9) + 1}-1${i % 9}`;
      if (/email/.test(n)) return `${r.name.toLowerCase().replace(/\W/g, '')}${i + 1}@example.com`;
      return `${a.name} ${i + 1}`;
    };
    ordered.forEach((r) => {
      const list = [];
      for (let i = 0; i < rows; i++) {
        const row = {};
        r.attrs.filter((a) => a.name).forEach((a) => { row[a.name] = sample(r, a, i); });
        (r.fks || []).forEach((f, g) => {
          const p = byName.get(f.ref);
          const pp = p ? pkCols(p) : [];
          const parentRows = p === r ? list : (p && data.get(p.name)) || [];
          if (!p || pp.length !== f.attrs.length || !parentRows.length) return;
          const src = p === r ? null : parentRows[(i + g) % parentRows.length];
          f.attrs.forEach((c, k) => {
            // a self-reference points at the previous row (the first row has no parent, like a top boss)
            row[c] = src ? src[pp[k].name] : (i === 0 ? null : list[i - 1][pp[k].name]);
          });
        });
        list.push(row);
      }
      data.set(r.name, list);
    });
    const seed = ordered.map((r) => {
      const cols = r.attrs.filter((a) => a.name);
      return data.get(r.name).map((row) => `INSERT INTO ${tableName.get(r.name)} (${cols.map((a) => ident(a.name)).join(', ')}) VALUES (${cols.map((a) => lit(row[a.name])).join(', ')});`).join('\n');
    }).join('\n');

    return { ddl, seed, tables: ordered.map((r) => tableName.get(r.name)), warnings: [...new Set(warnings)] };
  };

  /* ---------- sql.js, loaded on demand (asm.js build: no .wasm fetch, so it also works from file://) ---------- */
  const SQLJS_URL = 'js/vendor/sql-asm.js?v=11'; // sql.js 1.10.3 (asm.js build), bundled so SQL works offline
  let sqlPromise = null;
  ERD.loadSqlJs = function () {
    if (sqlPromise) return sqlPromise;
    sqlPromise = new Promise((resolve, reject) => {
      const ready = () => (window.initSqlJs ? window.initSqlJs({}).then(resolve, reject) : reject(new Error('sql.js did not initialise')));
      if (window.initSqlJs) return ready();
      const s = document.createElement('script');
      s.src = SQLJS_URL;
      s.onload = ready;
      s.onerror = () => { sqlPromise = null; reject(new Error('Could not download the SQL engine. Check your internet connection.')); };
      document.head.appendChild(s);
    });
    return sqlPromise;
  };
})();
