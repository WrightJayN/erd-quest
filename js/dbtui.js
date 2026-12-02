/* ERD Quest — concept levels screen: multiple-choice quizzes (shuffled) and "click the offending rows" levels. */
(function () {
  const ERD = window.ERD;
  ERD.DBT = ERD.DBT || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => ERD.esc(s);
  let api = null;
  const S = { level: null, st: null, sel: new Set(), msg: null };
  const stars3 = (n) => [1, 2, 3].map((k) => `<span class="star ${n >= k ? 'on' : ''}">★</span>`).join('');
  const KIND = { quiz: 'Quiz', rows: 'Spot the rows' };
  const GROUP_NAME = { norm: 'Part 2', ra: 'Part 3', alt: 'Part 5' };

  const rec = (id) => {
    const t = (api.store.dbt = api.store.dbt || {});
    return (t[id] = t[id] || { wrong: 0, stars: 0, done: false, ans: [], ri: 0 });
  };

  ERD.DBT.init = function (a) {
    api = a;
    $('#dbt').addEventListener('click', onClick);
  };

  /** @returns {{got:number, max:number}} stars earned / available for the group */
  ERD.DBT.renderHome = function (el, group) {
    const list = ERD.DBT_LEVELS.filter((l) => l.group === group);
    el.innerHTML = list.map((L, i) => {
      const st = rec(L.id);
      return `<button class="lvcard dbt" data-dbt="${L.id}"><div class="lvnum">${i + 1}</div><div class="lvbody"><h3>${esc(L.title)}</h3>
        <div class="chips">${L.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="lvfoot"><span class="diff">${'●'.repeat(L.difficulty)}${'○'.repeat(4 - L.difficulty)}</span><span class="stars">${stars3(st.stars)}</span>
        <span class="stagebadge">${KIND[L.kind]}</span><span class="stagebadge ${st.done ? 'done' : ''}">Done</span></div></div></button>`;
    }).join('');
    return { got: list.reduce((s, L) => s + (rec(L.id).stars || 0), 0), max: list.length * 3 };
  };

  /** a fresh attempt gets a new random question order and option order; a half-finished one keeps its own */
  function ensurePerm(L, st) {
    const fresh = !st.ans.some((a) => a && a.length) && !st.ri;
    if (L.kind !== 'quiz') return;
    if (!st.perm || fresh || st.perm.q.length !== L.questions.length) {
      st.perm = { q: ERD.Semi.shuffled(L.questions.length), o: L.questions.map((q) => ERD.Semi.shuffled((q.options || L.options).length)) };
      api.save();
    }
  }

  ERD.DBT.open = function (id) {
    S.level = ERD.DBT_LEVELS.find((l) => l.id === id);
    S.st = rec(id); S.sel = new Set(); S.msg = null;
    ensurePerm(S.level, S.st);
    api.showScreen('dbt');
    render();
    $('#dbt').scrollTop = 0;
  };

  function render() {
    const L = S.level, st = S.st;
    const group = ERD.DBT_LEVELS.filter((l) => l.group === L.group), i = group.indexOf(L);
    $('#dbtBody').innerHTML = `<div class="normhead"><button class="btn ghost sm" data-act="back">← All levels</button>
      <span class="pill">${GROUP_NAME[L.group]} · ${KIND[L.kind]} ${i + 1}</span><h2>${esc(L.title)}</h2><span class="stars">${stars3(st.stars)}</span><span class="spacer"></span>
      <button class="btn ghost sm" data-act="reset">Reset</button></div>
      <div class="normgrid"><div class="normcol"><section class="card"><h3>Task</h3><p>${L.prompt}</p><div class="tip"><b>Ms. Allen's tip:</b> ${L.tip}</div></section></div>
      <div class="normcol" id="dbtMain"></div></div>`;
    renderMain();
  }
  function renderMain() {
    $('#dbtMain').innerHTML = S.level.kind === 'quiz' ? quizHTML() : rowsHTML();
  }

  /* ---------------- quiz ---------------- */
  function quizHTML() {
    const L = S.level, st = S.st;
    return st.perm.q.map((i, pos) => {
      const q = L.questions[i], opts = q.options || L.options;
      const tried = st.ans[i] || [], solved = tried.includes(q.correct);
      return `<section class="card quiz ${solved ? 'done' : ''}"><h3><span class="stepn">${pos + 1}</span> <span>${q.q}</span></h3>
        ${q.snippet ? `<pre class="sqlcode dbsnip">${esc(q.snippet)}</pre>` : ''}
        <div class="nfbtns">${st.perm.o[i].map((k) => [opts[k], k]).map(([o, k]) => `<button class="btn nfbtn ${solved && k === q.correct ? 'right' : tried.includes(k) ? 'wrongopt' : ''}" data-act="pickopt" data-q="${i}" data-o="${k}" ${solved || tried.includes(k) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
        ${solved ? `<div class="stepres">${esc(q.why)}</div>` : tried.length ? '<div class="stepmsg bad">Not that one. Look at the clues again.</div>' : ''}</section>`;
    }).join('');
  }

  /* ---------------- rows ---------------- */
  function rowsHTML() {
    const L = S.level, st = S.st, n = L.questions.length, finished = st.ri >= n;
    const done = L.questions.slice(0, st.ri).map((q) => `<div class="qdone">✓ ${q.ask}<div class="small muted">${esc(q.why)}</div></div>`).join('');
    if (finished) return `<section class="card"><h3>All done!</h3>${done}<div class="stepmsg ok"><b>Every question answered.</b></div></section>`;
    const q = L.questions[st.ri], t = L.tables[q.table];
    const table = `<div class="ratbl rowpick"><table><thead><tr><th></th>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r, k) => `<tr data-act="row" data-r="${k}" class="${S.sel.has(k) ? 'picked' : ''}"><td class="rn">${k + 1}</td>${r.map((c) => `<td class="${c === null ? 'nul' : ''}">${c === null ? 'NULL' : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `<section class="card"><h3>Question ${st.ri + 1} of ${n}</h3>${done}<p class="qask">${q.ask}</p>
      <div class="small muted"><b>${esc(t.name)}</b></div>${table}
      <div class="small muted">Selected rows: ${[...S.sel].sort((a, b) => a - b).map((k) => k + 1).join(', ') || '(none)'}</div>
      <div class="row"><button class="btn primary sm" data-act="check">Check</button><button class="btn ghost sm" data-act="clear">Clear</button></div>
      ${S.msg ? `<div class="stepmsg bad">${esc(S.msg)}</div>` : ''}</section>`;
  }

  /* ---------------- completion ---------------- */
  function finish() {
    const L = S.level, st = S.st;
    if (st.done) return;
    st.done = true; st.stars = st.wrong === 0 ? 3 : st.wrong <= 2 ? 2 : 1; api.save();
    setTimeout(() => {
      const group = ERD.DBT_LEVELS.filter((l) => l.group === L.group), i = group.indexOf(L), next = group[i + 1];
      const m = api.modal(`<div class="center"><h2>${esc(L.title)}: done! 🎉</h2><p>${stars3(st.stars)}</p><p class="small">${esc(L.lesson || '')}</p>
        <div class="row center"><button class="btn ghost" data-close>Stay here</button>${next ? `<button class="btn primary" id="dbNext">Next: ${esc(next.title)} →</button>` : '<button class="btn primary" id="dbHome">Back to levels</button>'}</div></div>`);
      const n = m.querySelector('#dbNext'), h = m.querySelector('#dbHome');
      if (n) n.onclick = () => { api.closeModal(); ERD.DBT.open(next.id); };
      if (h) h.onclick = () => { api.closeModal(); api.showScreen('home'); };
      $('#dbt').querySelectorAll('.normhead .stars').forEach((el) => { el.innerHTML = stars3(st.stars); });
    }, 450);
  }

  /* ---------------- events ---------------- */
  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !S.level) return;
    const L = S.level, st = S.st, act = b.dataset.act;
    if (act === 'back') { api.showScreen('home'); return; }
    if (act === 'pickopt') {
      const i = Number(b.dataset.q), o = Number(b.dataset.o);
      (st.ans[i] = st.ans[i] || []).push(o);
      if (o !== L.questions[i].correct) st.wrong++;
      api.save(); renderMain();
      if (L.questions.every((q, k) => (st.ans[k] || []).includes(q.correct))) finish();
      return;
    }
    if (act === 'row') { const k = Number(b.dataset.r); if (S.sel.has(k)) S.sel.delete(k); else S.sel.add(k); S.msg = null; renderMain(); return; }
    if (act === 'clear') { S.sel = new Set(); S.msg = null; renderMain(); return; }
    if (act === 'check') {
      const q = L.questions[st.ri];
      const ok = S.sel.size === q.correct.length && q.correct.every((k) => S.sel.has(k));
      if (ok) { st.ri++; S.sel = new Set(); S.msg = null; api.save(); renderMain(); if (st.ri >= L.questions.length) finish(); }
      else {
        st.wrong++; api.save();
        S.msg = S.sel.size < q.correct.length ? 'Not yet: some offending rows are still unselected.' : S.sel.size > q.correct.length ? 'Not quite: one or more selected rows are actually fine.' : 'The right number of rows, but not the right ones.';
        renderMain();
      }
      return;
    }
    if (act === 'reset') {
      api.confirmBox('Reset this level?', 'Your progress and stars for this level will be cleared.', 'Reset', () => { api.store.dbt[L.id] = undefined; ERD.DBT.open(L.id); });
    }
  }
})();
