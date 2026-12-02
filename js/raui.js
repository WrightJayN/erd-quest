/* ERD Quest — relational algebra screen: type an expression, see the steps, compare with the expected table. */
(function () {
  const ERD = window.ERD, RA = ERD.RA;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => ERD.esc(s);
  let api = null;
  const S = { level: null, st: null, hint: null, res: null };
  const SYMBOLS = [['σ', 'σ[]()', 3], ['π', 'π[]()', 3], ['ρ', 'ρ[->]()', 5], ['⋈', ' ⋈ ', 0], ['×', ' × ', 0], ['∪', ' ∪ ', 0], ['∩', ' ∩ ', 0], ['−', ' − ', 0], ['÷', ' ÷ ', 0], ['∧', ' ∧ ', 0], ['∨', ' ∨ ', 0], ['≤', '≤', 0], ['≥', '≥', 0], ['≠', '≠', 0], ['→', '->', 0]];
  const SYM_TIPS = { σ: 'select rows', π: 'project columns', ρ: 'rename', '⋈': 'natural join', '×': 'product', '∪': 'union', '∩': 'intersection', '−': 'difference', '÷': 'division', '∧': 'and', '∨': 'or' };

  const rec = (id) => {
    const t = (api.store.ra = api.store.ra || {});
    return (t[id] = t[id] || { expr: '', done: false, hints: 0, answerUsed: false, stars: 0 });
  };

  ERD.RA.init = function (a) {
    api = a;
    const root = $('#ra');
    root.addEventListener('click', onClick);
    root.addEventListener('input', (e) => { if (e.target.id === 'raInput') { S.st.expr = e.target.value; api.save(); update(); } });
    root.addEventListener('keydown', (e) => {
      if (e.target.id !== 'raInput' || e.key !== 'Tab') return;
      e.preventDefault(); insert('  ', 0);
    });
  };

  ERD.RA.renderHome = function (el) {
    const total = ERD.RA_LEVELS.reduce((s, L) => s + (rec(L.id).stars || 0), 0);
    el.innerHTML = ERD.RA_LEVELS.map((L, i) => {
      const st = rec(L.id);
      const stars = [1, 2, 3].map((k) => `<span class="star ${st.stars >= k ? 'on' : ''}">★</span>`).join('');
      return `<button class="lvcard ra" data-ra="${L.id}"><div class="lvnum">${i + 1}</div><div class="lvbody"><h3>${esc(L.title)}</h3>
        <div class="chips">${L.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="lvfoot"><span class="diff">${'●'.repeat(L.difficulty)}${'○'.repeat(4 - L.difficulty)}</span><span class="stars">${stars}</span>
        <span class="stagebadge ${st.done ? 'done' : ''}">Solved</span></div></div></button>`;
    }).join('');
    const t = $('#raStars');
    if (t) t.textContent = `${total} / ${ERD.RA_LEVELS.length * 3} ★`;
  };

  ERD.RA.open = function (id) {
    S.level = ERD.RA_LEVELS.find((l) => l.id === id);
    S.st = rec(id);
    S.hint = null; S.res = null;
    api.showScreen('ra');
    render();
    $('#ra').scrollTop = 0;
    update();
  };

  const tableHTML = (t, mark, markCls, limit) => {
    const keys = new Set((mark || []).map((r) => JSON.stringify(r)));
    const rows = t.rows.slice(0, limit || 50);
    return `<div class="ratbl"><table><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr class="${keys.has(JSON.stringify(r)) ? markCls : ''}">${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${t.rows.length > rows.length ? `<div class="small muted">+ ${t.rows.length - rows.length} more rows</div>` : ''}${t.rows.length ? '' : '<div class="small muted">(no rows)</div>'}`;
  };

  function render() {
    const L = S.level, i = ERD.RA_LEVELS.indexOf(L);
    const stars = [1, 2, 3].map((k) => `<span class="star ${S.st.stars >= k ? 'on' : ''}">★</span>`).join('');
    const rels = Object.keys(ERD.RA_DB_SHOW);
    $('#raBody').innerHTML = `<div class="normhead">
        <button class="btn ghost sm" data-act="back">← All levels</button>
        <span class="pill">Algebra ${i + 1}</span><h2>${esc(L.title)}</h2><span class="stars">${stars}</span><span class="spacer"></span>
        <button class="btn hint sm" data-act="hint">💡 Hint</button><button class="btn ghost sm" data-act="answer">Answer</button><button class="btn ghost sm" data-act="reset">Reset</button>
      </div>
      <div class="normgrid">
        <div class="normcol">
          <section class="card"><h3>Question</h3><p>${L.prompt}</p><div class="tip"><b>Ms. Allen's tip:</b> ${L.tip}</div></section>
          <section class="card"><h3>The database <span class="muted small">(click a name to use it)</span></h3>
            ${rels.map((n) => `<div class="radb"><button class="achip" data-act="rel" data-r="${n}">${n}</button><span class="small muted">${ERD.RA_DB_SHOW[n].cols.join(', ')}</span>${tableHTML(ERD.RA_DB_SHOW[n], null, '', 12)}</div>`).join('')}
          </section>
        </div>
        <div class="normcol">
          <section class="card"><h3>Your expression</h3>
            <div class="symbar">${SYMBOLS.map(([s, t, b]) => `<button class="symbtn" data-act="sym" data-t="${esc(t)}" data-b="${b}" title="${SYM_TIPS[s] || ''}">${s}</button>`).join('')}</div>
            <textarea id="raInput" class="sqlinput" rows="3" spellcheck="false" placeholder="e.g.  π[Name](σ[Major='CS'](Student))"></textarea>
            <div class="small muted">ASCII works too: <code>sigma</code> <code>pi</code> <code>rho</code> <code>join</code> <code>union</code> <code>minus</code>… Use brackets when unsure about the order.</div>
            <div id="raMsg"></div></section>
          <section class="card"><h3>Result</h3><div id="raResult"></div></section>
          <section class="card" id="raStepsCard"><h3>How it was calculated</h3><div id="raSteps"></div></section>
          <section class="card" id="raSqlCard"><h3>The same thing in SQL</h3><pre class="sqlcode" id="raSql"></pre></section>
        </div>
      </div>`;
    $('#raInput').value = S.st.expr || '';
  }

  /* ---------------- evaluate & display ---------------- */
  function run(text, db) {
    const ast = RA.parse(text);
    const r = RA.evaluate(ast, db);
    return { ast, ...r };
  }
  function update() {
    if (!S.level) return;
    const L = S.level, text = S.st.expr || '';
    const msg = $('#raMsg'), result = $('#raResult'), steps = $('#raSteps'), sql = $('#raSql');
    S.res = null;
    if (!text.trim()) {
      msg.innerHTML = '';
      result.innerHTML = `<div class="small muted">Expected result:</div>${tableHTML(L.expectShow, null, '')}`;
      steps.innerHTML = '<div class="small muted">Write an expression and each step will appear here.</div>';
      sql.textContent = '-- your expression, translated to SQL, appears here';
      return;
    }
    let shown;
    try { shown = run(text, ERD.RA_DB_SHOW); }
    catch (err) {
      if (!(err instanceof RA.RAError)) throw err;
      msg.innerHTML = `<div class="stepmsg bad">${esc(err.message)}</div>`;
      result.innerHTML = `<div class="small muted">Expected result:</div>${tableHTML(L.expectShow, null, '')}`;
      steps.innerHTML = ''; sql.textContent = '';
      return;
    }
    const cmp = RA.compare(shown.table, L.expectShow);
    let hiddenOk = false;
    if (cmp.ok) {
      try { hiddenOk = RA.compare(run(text, ERD.RA_DB_HIDDEN).table, L.expectHidden).ok; } catch (e) { hiddenOk = false; }
    }
    let status;
    if (cmp.ok && hiddenOk) status = '<div class="stepmsg ok"><b>✓ Correct!</b> It gives the right answer on this data and on a different set of data.</div>';
    else if (cmp.ok) status = '<div class="stepmsg bad"><b>Close: right on this data, but not in general.</b> Your expression matches the table below by luck (for example it may use a specific ID or value). Rewrite it so it works for any data.</div>';
    else if (!cmp.colsOk) status = `<div class="stepmsg bad">The columns are wrong. You return (${esc(shown.table.cols.join(', '))}), but the question needs (${esc(L.expectShow.cols.join(', '))}).</div>`;
    else status = `<div class="stepmsg bad">Not quite: ${cmp.missing.length ? `<b>${cmp.missing.length}</b> expected row${cmp.missing.length > 1 ? 's are' : ' is'} missing (red, right)` : ''}${cmp.missing.length && cmp.extra.length ? ' and ' : ''}${cmp.extra.length ? `<b>${cmp.extra.length}</b> row${cmp.extra.length > 1 ? 's are' : ' is'} extra (yellow, left)` : ''}.</div>`;
    msg.innerHTML = status;
    const order = L.expectShow.cols.map((a) => shown.table.cols.indexOf(a));
    const extraRows = cmp.extra.map((r) => { const back = []; order.forEach((oi, k) => { back[oi] = r[k]; }); return back; });
    result.innerHTML = `<div class="resgrid"><div><div class="small muted">Your result</div>${tableHTML(shown.table, cmp.colsOk ? extraRows : [], 'extra')}</div>
      <div><div class="small muted">Expected</div>${tableHTML(L.expectShow, cmp.missing, 'missing')}</div></div>`;
    steps.innerHTML = shown.steps.length
      ? shown.steps.map((s, i) => `<details ${i === shown.steps.length - 1 ? 'open' : ''}><summary><span class="stepno">${i + 1}</span> <code>${esc(s.label)}</code> <span class="muted small">→ ${s.rows.length} row${s.rows.length === 1 ? '' : 's'}</span></summary>${tableHTML(s, null, '', 8)}</details>`).join('')
      : '<div class="small muted">Just a relation: nothing to calculate yet.</div>';
    sql.textContent = RA.toSQL(shown.ast);
    S.res = { ok: cmp.ok && hiddenOk };
    if (S.res.ok && !S.st.done) {
      const pen = S.st.hints + (S.st.answerUsed ? 10 : 0);
      S.st.done = true; S.st.stars = pen === 0 ? 3 : pen <= 2 ? 2 : 1; api.save();
      setTimeout(celebrate, 400);
    }
  }

  function celebrate() {
    const L = S.level, i = ERD.RA_LEVELS.indexOf(L), next = ERD.RA_LEVELS[i + 1];
    const stars = [1, 2, 3].map((k) => `<span class="star ${S.st.stars >= k ? 'on' : ''}">★</span>`).join('');
    const m = api.modal(`<div class="center"><h2>${esc(L.title)}: solved! 🎉</h2><p>${stars}</p>
      <p>Model answer: <code>${esc(L.answer)}</code></p><p class="small muted">Different expressions can be right, as long as they give the same result on any data.</p>
      <div class="row center"><button class="btn ghost" data-close>Stay here</button>${next ? `<button class="btn primary" id="raNext">Next: ${esc(next.title)} →</button>` : '<button class="btn primary" id="raHome">Back to levels</button>'}</div></div>`);
    const n = m.querySelector('#raNext'), h = m.querySelector('#raHome');
    if (n) n.onclick = () => { api.closeModal(); ERD.RA.open(next.id); };
    if (h) h.onclick = () => { api.closeModal(); api.showScreen('home'); };
    $('#ra').querySelectorAll('.stars').forEach((el) => { el.innerHTML = stars; });
  }

  function insert(text, back) {
    const ta = $('#raInput');
    if (!ta) return;
    const a = ta.selectionStart, b = ta.selectionEnd;
    ta.value = ta.value.slice(0, a) + text + ta.value.slice(b);
    const pos = a + text.length - (back || 0);
    ta.focus(); ta.setSelectionRange(pos, pos);
    S.st.expr = ta.value; api.save(); update();
  }

  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !S.level) return;
    const act = b.dataset.act, L = S.level, st = S.st;
    if (act === 'back') { api.showScreen('home'); return; }
    if (act === 'sym') { insert(b.dataset.t, Number(b.dataset.b)); return; }
    if (act === 'rel') { insert(b.dataset.r, 0); return; }
    if (act === 'hint') {
      const n = Math.min(st.hints, L.hints.length - 1);
      S.hint = L.hints[n]; st.hints++; api.save();
      const msg = $('#raMsg');
      msg.insertAdjacentHTML('beforeend', `<div class="hintbox">💡 ${esc(S.hint)}${st.hints >= L.hints.length ? '' : ' <span class="muted small">(press Hint again for a bigger one)</span>'}</div>`);
      return;
    }
    if (act === 'answer') {
      api.confirmBox('Show the model answer?', 'It will be typed into the box for you, and this level will be capped at 1 star.', 'Show answer', () => {
        st.answerUsed = true; st.expr = L.answer; api.save();
        $('#raInput').value = st.expr; update();
      });
      return;
    }
    if (act === 'reset') {
      api.confirmBox('Reset this level?', 'Your expression and stars for this level will be cleared.', 'Reset', () => {
        api.store.ra[L.id] = undefined; ERD.RA.open(L.id);
      });
    }
  }
})();
