/* ERD Quest — SQL screen: write a statement, run it on a real SQLite engine, compare with the expected result. */
(function () {
  const ERD = window.ERD, SX = ERD.SQLX;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => ERD.esc(s);
  let api = null;
  const S = { level: null, st: null, busy: false };
  const stars3 = (n) => [1, 2, 3].map((k) => `<span class="star ${n >= k ? 'on' : ''}">★</span>`).join('');
  const KIND = { select: 'Query', dml: 'Change data', ddl: 'Define tables', view: 'View' };

  const rec = (id) => {
    const t = (api.store.sql = api.store.sql || {});
    return (t[id] = t[id] || { text: '', done: false, hints: 0, answerUsed: false, stars: 0 });
  };

  ERD.SQLX.init = function (a) {
    api = a;
    const root = $('#sqlpage');
    root.addEventListener('click', onClick);
    root.addEventListener('input', (e) => { if (e.target.id === 'sqInput') { S.st.text = e.target.value; api.save(); } });
    root.addEventListener('keydown', (e) => {
      if (e.target.id !== 'sqInput') return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
      if (e.key === 'Tab') { e.preventDefault(); const t = e.target, p = t.selectionStart; t.value = t.value.slice(0, p) + '  ' + t.value.slice(t.selectionEnd); t.setSelectionRange(p + 2, p + 2); S.st.text = t.value; }
    });
  };

  ERD.SQLX.renderHome = function (el) {
    const total = ERD.SQL_LEVELS.reduce((s, L) => s + (rec(L.id).stars || 0), 0);
    el.innerHTML = ERD.SQL_LEVELS.map((L, i) => {
      const st = rec(L.id);
      return `<button class="lvcard sqlc" data-sql="${L.id}"><div class="lvnum">${i + 1}</div><div class="lvbody"><h3>${esc(L.title)}</h3>
        <div class="chips">${L.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="lvfoot"><span class="diff">${'●'.repeat(L.difficulty)}${'○'.repeat(4 - L.difficulty)}</span><span class="stars">${stars3(st.stars)}</span>
        <span class="stagebadge">${KIND[L.kind]}</span><span class="stagebadge ${st.done ? 'done' : ''}">Done</span></div></div></button>`;
    }).join('');
    return { got: total, max: ERD.SQL_LEVELS.length * 3 };
  };

  ERD.SQLX.open = function (id) {
    S.level = ERD.SQL_LEVELS.find((l) => l.id === id);
    S.st = rec(id);
    api.showScreen('sqlpage');
    render();
    $('#sqlpage').scrollTop = 0;
  };

  const tableHTML = (cols, rows, mark, cls, limit) => {
    const keys = new Set((mark || []).map((r) => JSON.stringify(r)));
    const shown = rows.slice(0, limit || 30);
    return `<div class="ratbl"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${shown.map((r) => `<tr class="${keys.has(JSON.stringify(SX.normRows([r])[0])) ? cls : ''}">${r.map((c) => `<td class="${c === null ? 'nul' : ''}">${c === null ? 'NULL' : esc(typeof c === 'number' ? Math.round(c * 1e4) / 1e4 : c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${rows.length > shown.length ? `<div class="small muted">+ ${rows.length - shown.length} more rows</div>` : ''}${rows.length ? '' : '<div class="small muted">(no rows)</div>'}`;
  };

  function render() {
    const L = S.level, i = ERD.SQL_LEVELS.indexOf(L), st = S.st;
    const schema = Object.entries(SX.SCHEMA).map(([t, cols]) => `<details class="sqtbl"><summary><b>${t}</b>(${cols.map(([n], k) => (k === 0 ? `<u>${n}</u>` : n)).join(', ')})</summary>${tableHTML(cols.map((c) => c[0]), ERD.SQL_DATA_SHOW[t], null, '', 12)}</details>`).join('');
    $('#sqpBody').innerHTML = `<div class="normhead"><button class="btn ghost sm" data-act="back">← All levels</button>
        <span class="pill">SQL ${i + 1}</span><h2>${esc(L.title)}</h2><span class="stars">${stars3(st.stars)}</span><span class="spacer"></span>
        <button class="btn hint sm" data-act="hint">💡 Hint</button><button class="btn ghost sm" data-act="answer">Answer</button><button class="btn ghost sm" data-act="reset">Reset</button></div>
      <div class="normgrid"><div class="normcol">
        <section class="card"><h3>Task</h3><p>${L.prompt}</p><div class="tip"><b>Ms. Allen's tip:</b> ${L.tip}</div><div id="sqHint"></div></section>
        <section class="card"><h3>The database <span class="muted small">(click a table to see its rows)</span></h3>${schema}
          <div class="small muted" style="margin-top:6px">Foreign keys: ${SX.FKS.join('; ')}.</div></section></div>
        <div class="normcol"><section class="card"><h3>Your SQL</h3>
          <textarea id="sqInput" class="sqlinput" rows="7" spellcheck="false" placeholder="Write your statement here, then press Run (or Ctrl+Enter)"></textarea>
          <div class="row"><button class="btn primary" data-act="run" id="sqRun">▶ Run</button><span class="small muted" style="align-self:center">Runs on a fresh copy of the database each time, so you can't break anything.</span></div></section>
        <section class="card"><h3>Result</h3><div id="sqOut" class="small muted">Run your SQL to see the result here.</div></section></div></div>`;
    $('#sqInput').value = st.text || '';
  }

  async function run() {
    const L = S.level, st = S.st;
    const sql = ($('#sqInput').value || '').trim();
    const out = $('#sqOut'), btn = $('#sqRun');
    if (!sql) { out.innerHTML = '<div class="stepmsg bad">Type a statement first.</div>'; return; }
    if (S.busy) return;
    S.busy = true; btn.disabled = true; out.innerHTML = '<div class="small muted">Running…</div>';
    try {
      const r = await SX.grade(L, sql);
      out.innerHTML = resultHTML(L, r);
      if (r.ok && !st.done) {
        const pen = st.hints + (st.answerUsed ? 10 : 0);
        st.done = true; st.stars = pen === 0 ? 3 : pen <= 2 ? 2 : 1; api.save();
        setTimeout(celebrate, 450);
      }
    } catch (e) {
      out.innerHTML = `<div class="stepmsg bad">${esc(e.message || e)}</div>`;
    } finally { S.busy = false; btn.disabled = false; }
  }

  function resultHTML(L, r) {
    const a = r.shown;
    if (r.error) return `<div class="stepmsg bad"><b>Error:</b> ${esc(r.error)}</div>`;
    let status;
    if (r.ok) status = '<div class="stepmsg ok"><b>✓ Correct!</b> It works on this data and on a different set of data.</div>';
    else if (r.luckyOnly) status = '<div class="stepmsg bad"><b>Close: right on this data, but not in general.</b> Your SQL happens to match here (maybe it uses a specific ID, a LIMIT, or the wrong comparison). Make it work for any data.</div>';
    else if (L.kind === 'ddl') status = '<div class="stepmsg bad"><b>Not quite.</b> Some of the checks below failed.</div>';
    else status = `<div class="stepmsg bad"><b>Not quite.</b> ${esc(a.msg || 'The result is different from what the task asks for.')}</div>`;
    if (L.kind === 'ddl') {
      return `${status}<ul class="cplist">${a.checks.map((c) => `<li class="${c.ok ? 'done' : ''}"><span>${c.ok ? '✓' : '✗'}</span> ${esc(c.label)}${!c.ok && c.why ? `<div class="small muted">${esc(c.why)}</div>` : ''}</li>`).join('')}</ul>`;
    }
    const diff = a.got && a.want && a.got.cols.length === a.want.cols.length ? SX.diffRows(a.got.rows, a.want.rows) : { missing: [], extra: [] };
    const gotLabel = L.kind === 'dml' ? `${L.table} after your statement` : L.kind === 'view' ? `Your view (${L.view})` : 'Your result';
    const wantLabel = L.kind === 'dml' ? `${L.table} after the expected statement` : 'Expected';
    return `${status}<div class="resgrid"><div><div class="small muted">${gotLabel}</div>${tableHTML(a.got.cols, a.got.rows, diff.extra, 'extra')}</div>
      <div><div class="small muted">${wantLabel}</div>${tableHTML(a.want.cols, a.want.rows, diff.missing, 'missing')}</div></div>
      <div class="small muted">Yellow rows are extra in yours; red rows are missing from yours.${L.ordered ? ' This task also checks the order of the rows.' : ''}</div>`;
  }

  function celebrate() {
    const L = S.level, i = ERD.SQL_LEVELS.indexOf(L), next = ERD.SQL_LEVELS[i + 1];
    const m = api.modal(`<div class="center"><h2>${esc(L.title)}: solved! 🎉</h2><p>${stars3(S.st.stars)}</p>
      <p class="small muted">Model answer:</p><pre class="sqlcode" style="text-align:left">${esc(L.answer)}</pre>
      <div class="row center"><button class="btn ghost" data-close>Stay here</button>${next ? `<button class="btn primary" id="sqNext">Next: ${esc(next.title)} →</button>` : '<button class="btn primary" id="sqHome">Back to levels</button>'}</div></div>`);
    const n = m.querySelector('#sqNext'), h = m.querySelector('#sqHome');
    if (n) n.onclick = () => { api.closeModal(); ERD.SQLX.open(next.id); };
    if (h) h.onclick = () => { api.closeModal(); api.showScreen('home'); };
    $('#sqlpage').querySelectorAll('.normhead .stars').forEach((el) => { el.innerHTML = stars3(S.st.stars); });
  }

  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !S.level) return;
    const act = b.dataset.act, L = S.level, st = S.st;
    if (act === 'back') { api.showScreen('home'); return; }
    if (act === 'run') { run(); return; }
    if (act === 'hint') {
      const text = L.hints[Math.min(st.hints, L.hints.length - 1)];
      st.hints++; api.save();
      $('#sqHint').innerHTML = `<div class="hintbox">💡 ${esc(text)}${st.hints >= L.hints.length ? '' : ' <span class="muted small">(press Hint again for a bigger one)</span>'}</div>`;
      return;
    }
    if (act === 'answer') {
      api.confirmBox('Show the model answer?', 'It gets typed in for you, and this level will be capped at 1 star.', 'Show answer', () => {
        st.answerUsed = true; st.text = L.answer; api.save(); $('#sqInput').value = L.answer; run();
      });
      return;
    }
    if (act === 'reset') {
      api.confirmBox('Reset this level?', 'Your SQL and stars for this level will be cleared.', 'Reset', () => { api.store.sql[L.id] = undefined; ERD.SQLX.open(L.id); });
    }
  }
})();
