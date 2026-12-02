/* ERD Quest — SQL practice engine: builds the company database in sql.js (SQLite), runs a student's statements
   and marks them by comparing results/changes with the model answer on two datasets. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const SX = (ERD.SQLX = ERD.SQLX || {});

  SX.SCHEMA = {
    Department: [['deptID', 'INTEGER PRIMARY KEY'], ['deptName', 'TEXT'], ['location', 'TEXT']],
    Employee: [['empID', 'INTEGER PRIMARY KEY'], ['firstName', 'TEXT'], ['lastName', 'TEXT'], ['position', 'TEXT'], ['hireDate', 'TEXT'], ['salary', 'REAL'], ['deptID', 'INTEGER'], ['managerID', 'INTEGER']],
    Client: [['clientID', 'INTEGER PRIMARY KEY'], ['firstName', 'TEXT'], ['lastName', 'TEXT'], ['email', 'TEXT']],
    Project: [['projectID', 'INTEGER PRIMARY KEY'], ['projectName', 'TEXT'], ['status', 'TEXT'], ['budget', 'REAL'], ['clientID', 'INTEGER'], ['empID', 'INTEGER']],
  };
  SX.FKS = ['Employee.deptID → Department', 'Employee.managerID → Employee', 'Project.clientID → Client', 'Project.empID → Employee'];

  const q = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
  SX.makeDb = function (SQL, data) {
    const db = new SQL.Database();
    Object.entries(SX.SCHEMA).forEach(([t, cols]) => {
      db.run(`CREATE TABLE ${t} (${cols.map(([n, ty]) => `${n} ${ty}`).join(', ')});`);
      (data[t] || []).forEach((r) => db.run(`INSERT INTO ${t} VALUES (${r.map(q).join(', ')});`));
    });
    return db;
  };

  /** run SQL text; returns the last result set that has columns ({cols, rows}) or null */
  SX.runLast = function (db, sql) {
    const sets = db.exec(sql);
    if (!sets.length) return null;
    const s = sets[sets.length - 1];
    return { cols: s.columns, rows: s.values };
  };
  const roundv = (v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v);
  SX.normRows = (rows) => rows.map((r) => r.map(roundv));

  /** compare result rows (column names ignored). Unordered unless `ordered`. */
  SX.sameRows = function (got, want, ordered) {
    const g = SX.normRows(got).map((r) => JSON.stringify(r)), w = SX.normRows(want).map((r) => JSON.stringify(r));
    if (g.length !== w.length) return false;
    if (ordered) return g.every((x, i) => x === w[i]);
    return [...g].sort().join('\n') === [...w].sort().join('\n');
  };
  SX.diffRows = function (got, want) {
    const g = SX.normRows(got).map((r) => JSON.stringify(r)), w = SX.normRows(want).map((r) => JSON.stringify(r));
    const pool = [...g];
    const missing = [];
    w.forEach((x) => { const i = pool.indexOf(x); if (i >= 0) pool.splice(i, 1); else missing.push(JSON.parse(x)); });
    return { missing, extra: pool.map((x) => JSON.parse(x)) };
  };

  const errMsg = (e) => String((e && e.message) || e).replace(/^Error:\s*/, '');
  SX.friendlyError = function (m) {
    if (/no such column/i.test(m)) return `${m}. Check the column name and which table it belongs to.`;
    if (/no such table/i.test(m)) return `${m}. Tables: ${Object.keys(SX.SCHEMA).join(', ')}.`;
    if (/syntax error/i.test(m)) return `${m}. Look for a missing comma, quote, bracket or keyword.`;
    if (/ambiguous column/i.test(m)) return `${m}. Put the table name (or alias) in front of it, e.g. e.deptID.`;
    if (/constraint failed/i.test(m)) return `${m}. A rule on the table rejected this statement.`;
    return m;
  };

  /**
   * Mark a student's SQL against a level on both datasets.
   * @returns {Promise<{ ok, error?, message, shown?: {got, want}, checks?: [{label, ok}] }>}
   */
  SX.grade = async function (level, sql) {
    const SQL = await ERD.loadSqlJs();
    const sets = [ERD.SQL_DATA_SHOW, ERD.SQL_DATA_HIDDEN];
    const out = { ok: true, perSet: [] };
    for (let k = 0; k < sets.length; k++) {
      const res = { ok: true };
      const stu = SX.makeDb(SQL, sets[k]), model = SX.makeDb(SQL, sets[k]);
      try {
        if (level.kind === 'select') {
          const got = SX.runLast(stu, sql), want = SX.runLast(model, level.answer);
          if (!got) throw new Error('Your statement did not return any rows. A query starts with SELECT.');
          res.got = got; res.want = want;
          res.ok = got.cols.length === want.cols.length && SX.sameRows(got.rows, want.rows, level.ordered);
          if (got.cols.length !== want.cols.length) res.msg = `The question needs ${want.cols.length} column${want.cols.length > 1 ? 's' : ''}, but you returned ${got.cols.length}.`;
        } else if (level.kind === 'dml') {
          stu.exec(sql); model.exec(level.answer);
          const sel = `SELECT * FROM ${level.table} ORDER BY 1`;
          const got = SX.runLast(stu, sel), want = SX.runLast(model, sel);
          res.got = got; res.want = want;
          res.ok = SX.sameRows(got.rows, want.rows, true);
        } else if (level.kind === 'view') {
          stu.exec(sql); model.exec(level.answer);
          const sel = `SELECT * FROM ${level.view}`;
          let got;
          try { got = SX.runLast(stu, sel); } catch (e) { throw new Error(`I couldn't find a view called ${level.view}. Name it exactly that.`); }
          const want = SX.runLast(model, sel);
          res.got = got; res.want = want;
          res.ok = !!got && got.cols.length === want.cols.length && SX.sameRows(got.rows, want.rows, false);
        } else if (level.kind === 'ddl') {
          stu.exec(sql);
          res.checks = [];
          for (const c of level.checks) {
            const db = SX.makeDb(SQL, sets[k]);
            let pass = false, why = '';
            try {
              db.exec(sql);
              if (c.expect === 'ok' || c.expect === 'error') {
                const stmts = c.run;
                try { stmts.forEach((s) => db.exec(s)); pass = c.expect === 'ok'; if (!pass) why = 'That should have been rejected.'; }
                catch (e) { pass = c.expect === 'error'; if (!pass) why = SX.friendlyError(errMsg(e)); }
              } else {
                (c.run || []).forEach((s) => db.exec(s));
                const r = SX.runLast(db, c.query);
                pass = !!r && SX.sameRows(r.rows, c.rows, false);
                if (!pass) why = r ? `Got ${JSON.stringify(SX.normRows(r.rows))}, expected ${JSON.stringify(c.rows)}.` : 'No rows.';
              }
            } catch (e) { why = SX.friendlyError(errMsg(e)); }
            res.checks.push({ label: c.label, ok: pass, why });
          }
          res.ok = res.checks.every((c) => c.ok);
        }
      } catch (e) {
        res.ok = false; res.error = SX.friendlyError(errMsg(e));
      }
      stu.close(); model.close();
      out.perSet.push(res);
      if (!res.ok) out.ok = false;
    }
    const a = out.perSet[0], b = out.perSet[1];
    out.shown = a;
    out.error = a.error || b.error;
    out.luckyOnly = a.ok && !b.ok && !b.error;
    out.checks = a.checks;
    out.message = a.msg;
    return out;
  };
})();
