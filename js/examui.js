/* ERD Quest — final exam screen: start → answer → results with review. */
(function () {
  const ERD = window.ERD, EX = ERD.EXAM, SM = ERD.Semi;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => ERD.esc(s);
  let api = null, timer = null;
  const S = { qs: null, view: 'start' };
  const LIMIT = 45 * 60 * 1000;
  const GRADES = [[80, 'A', 'Distinction'], [70, 'B', 'Merit'], [60, 'C', 'Pass'], [50, 'D', 'Borderline'], [0, 'F', 'Not yet']];
  const gradeOf = (pct) => GRADES.find((g) => pct >= g[0]);

  const ex = () => (api.store.exam = api.store.exam || { best: null, attempts: 0, run: null });

  ERD.EXAM.init = function (a) {
    api = a;
    const root = $('#exam');
    root.addEventListener('click', onClick);
    root.addEventListener('input', (e) => {
      const run = ex().run;
      if (!run || !e.target.dataset.ans) return;
      run.answers[e.target.dataset.ans] = e.target.value; api.save(); updateNav();
    });
  };

  ERD.EXAM.renderHome = function (el) {
    const e = ex(), g = e.best !== null ? gradeOf(e.best) : null;
    el.innerHTML = `<button class="lvcard exam" data-exam="start"><div class="lvnum">★</div><div class="lvbody"><h3>Final Exam Challenge</h3>
      <div class="chips"><span class="chip">ERDs</span><span class="chip">Normalization</span><span class="chip">Relational algebra</span><span class="chip">SQL</span><span class="chip">JSON, XML &amp; NoSQL</span></div>
      <div class="lvfoot"><span class="diff">●●●●</span><span class="stagebadge">19 questions · 100 marks · 45 min</span>${g ? `<span class="stagebadge done">Best ${e.best}% (${g[1]})</span>` : ''}${e.run ? '<span class="stagebadge">In progress</span>' : ''}</div></div></button>`;
    const t = $('#examBest');
    if (t) t.textContent = g ? `Best: ${e.best}% (${g[1]})` : '';
  };

  ERD.EXAM.open = function () {
    const e = ex();
    S.view = e.run && !e.run.submitted ? 'run' : 'start';
    if (S.view === 'run') S.qs = EX.build(e.run.seed);
    api.showScreen('exam');
    render();
    $('#exam').scrollTop = 0;
  };

  /* ---------------- grading ---------------- */
  const RAEVAL = (text, db) => { const r = ERD.RA.evaluate(ERD.RA.parse(text), db); return r.table; };
  async function grade(q, ans) {
    const blank = ans === undefined || ans === null || String(ans).trim() === '';
    const model = q.kind === 'mcq' ? `${q.options[q.correct]}` : q.kind === 'sql' ? ERD.SQL_LEVELS.find((l) => l.id === q.level).answer : q.answer;
    if (blank) return { score: 0, state: 'blank', note: 'No answer.', model };
    if (q.kind === 'mcq') return { score: ans === q.correct ? q.marks : 0, state: ans === q.correct ? 'correct' : 'wrong', note: q.why, model };
    if (q.kind === 'ra') {
      try {
        const a1 = RAEVAL(ans, ERD.RA_DB_SHOW), e1 = RAEVAL(q.answer, ERD.RA_DB_SHOW);
        const a2 = RAEVAL(ans, ERD.RA_DB_HIDDEN), e2 = RAEVAL(q.answer, ERD.RA_DB_HIDDEN);
        const ok1 = ERD.RA.compare(a1, e1).ok, ok2 = ERD.RA.compare(a2, e2).ok;
        if (ok1 && ok2) return { score: q.marks, state: 'correct', note: 'Correct on both the visible data and a different dataset.', model };
        if (ok1) return { score: Math.round(q.marks / 2), state: 'partial', note: 'Right on the sample data but wrong on different data, so half marks.', model };
        return { score: 0, state: 'wrong', note: 'The result is not what the question asks for.', model };
      } catch (err) { return { score: 0, state: 'wrong', note: `Could not evaluate: ${err.message}`, model }; }
    }
    if (q.kind === 'json') {
      const p = SM.parseJSON(ans);
      if (!p.ok) return { score: 0, state: 'wrong', note: `Not valid JSON: ${p.error}`, model };
      const d = SM.diffJSON(JSON.parse(q.answer), p.value);
      if (!d.length) return { score: q.marks, state: 'correct', note: 'Valid and exactly right.', model };
      if (d.length <= 2) return { score: Math.round(q.marks / 2), state: 'partial', note: `Valid JSON, but: ${d.join(' ')}`, model };
      return { score: 0, state: 'wrong', note: `Valid JSON, but: ${d.slice(0, 3).join(' ')}`, model };
    }
    if (q.kind === 'xml') {
      const p = SM.parseXML(ans);
      if (!p.ok) return { score: 0, state: 'wrong', note: `Not well-formed XML: ${p.error}`, model };
      const d = SM.diffXML(SM.xmlToTree(SM.parseXML(q.answer).doc.documentElement), SM.xmlToTree(p.doc.documentElement));
      if (q.requireDeclaration && !/^s*<?xmls/.test(ans)) d.unshift('The XML declaration is missing.');
      if (!d.length) return { score: q.marks, state: 'correct', note: 'Well-formed and exactly right.', model };
      if (d.length <= 2) return { score: Math.round(q.marks / 2), state: 'partial', note: `Well-formed XML, but: ${d.join(' ')}`, model };
      return { score: 0, state: 'wrong', note: `Well-formed XML, but: ${d.slice(0, 3).join(' ')}`, model };
    }
    // sql
    try {
      const L = ERD.SQL_LEVELS.find((l) => l.id === q.level);
      const r = await ERD.SQLX.grade(L, ans);
      if (r.ok) return { score: q.marks, state: 'correct', note: 'Correct on both the sample data and a different dataset.', model };
      if (r.luckyOnly) return { score: Math.round(q.marks / 2), state: 'partial', note: 'Right on the sample data but wrong on different data, so half marks.', model };
      return { score: 0, state: 'wrong', note: r.error ? `SQL error: ${r.error}` : 'The result is not what the question asks for.', model };
    } catch (err) { return { score: 0, state: 'wrong', note: `Could not run it: ${err.message}`, model }; }
  }

  /* ---------------- rendering ---------------- */
  const schemaHTML = () => Object.entries(ERD.RA_DB_SHOW).map(([n, t]) => `<div><b>${n}</b>(${t.cols.join(', ')})</div>`).join('');

  function render() {
    const body = $('#examBody');
    if (S.view === 'start') body.innerHTML = startHTML();
    else if (S.view === 'run') { body.innerHTML = runHTML(); startTimer(); updateNav(); }
    else body.innerHTML = resultHTML();
  }

  function startHTML() {
    const e = ex(), g = e.best !== null ? gradeOf(e.best) : null;
    return `<div class="normhead"><button class="btn ghost sm" data-act="back">← All levels</button><h2>Final Exam Challenge</h2><span class="spacer"></span>${g ? `<span class="pill">Best ${e.best}% (${g[1]})</span>` : ''}</div>
      <section class="card"><h3>Before you start</h3>
        <ul class="examrules"><li><b>19 questions, 100 marks</b>, in five sections: ERDs &amp; relational notation, relational model &amp; normalization, relational algebra, alternatives to databases (JSON, XML, NoSQL), and SQL.</li>
        <li>Every attempt is a <b>different paper</b>, drawn from a bigger question bank, with the options shuffled.</li>
        <li>Multiple choice is all-or-nothing. Typed answers (algebra, SQL, JSON, XML) are marked by running or comparing them; a wrong-on-other-data answer earns <b>half marks</b>.</li>
        <li>You can move between questions and change answers until you submit. You will see the model answers and explanations afterwards.</li></ul>
        <div class="row"><button class="btn primary" data-act="begin" data-mode="timed">Start exam (45 minutes)</button><button class="btn ghost" data-act="begin" data-mode="practice">Practice mode (no timer)</button></div>
        <p class="small muted">${e.attempts ? `Attempts so far: ${e.attempts}.` : 'Good luck!'}</p></section>`;
  }

  function runHTML() {
    const run = ex().run, q = S.qs[run.idx];
    const secs = EX.SECTIONS.map((s) => `<div class="exsec"><div class="small muted">${s.id}. ${esc(s.title)}</div><div class="exnav">${S.qs.filter((x) => x.sec === s.id).map((x) => `<button class="exq" data-act="goto" data-i="${x.id - 1}" id="nav${x.id}">${x.id}</button>`).join('')}</div></div>`).join('');
    const sec = EX.SECTIONS.find((s) => s.id === q.sec);
    let input = '';
    const val = run.answers[q.id];
    if (q.kind === 'mcq') {
      input = `<div class="exopts">${q.options.map((o, i) => `<label class="exopt ${val === i ? 'on' : ''}"><input type="radio" name="q${q.id}" data-act="opt" data-o="${i}" ${val === i ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`;
    } else if (q.kind === 'ra') {
      input = `<details class="schema" open><summary>Database schema</summary>${schemaHTML()}</details>
        <div class="symbar">${['σ[]()', 'π[]()', 'ρ[->]()', ' ⋈ ', ' × ', ' ∪ ', ' ∩ ', ' − ', ' ÷ ', ' ∧ ', ' ∨ ', '≤', '≥', '≠'].map((s) => `<button class="symbtn" data-act="sym" data-t="${esc(s)}" data-b="${s.endsWith(')') ? (s.startsWith('ρ') ? 5 : 3) : 0}">${s.trim().slice(0, 1)}</button>`).join('')}</div>
        <textarea id="exInput" class="sqlinput" rows="3" spellcheck="false" data-ans="${q.id}" placeholder="e.g.  π[Name](σ[Major='CS'](Student))">${esc(val || '')}</textarea>`;
    } else if (q.kind === 'json') {
      input = `<textarea id="exInput" class="sqlinput smtext" rows="9" spellcheck="false" data-ans="${q.id}" placeholder="{ … }">${esc(val || '')}</textarea>`;
    } else if (q.kind === 'xml') {
      input = `<textarea id="exInput" class="sqlinput smtext" rows="9" spellcheck="false" data-ans="${q.id}" placeholder="<root> … </root>">${esc(val || '')}</textarea>`;
    } else {
      input = `<details class="schema" open><summary>Database schema</summary>${Object.entries(ERD.SQLX.SCHEMA).map(([n, cols]) => `<div><b>${n}</b>(${cols.map((c) => c[0]).join(', ')})</div>`).join('')}<div class="small muted">Foreign keys: ${ERD.SQLX.FKS.join('; ')}. SQLite dialect (join text with ||).</div></details>
        <textarea id="exInput" class="sqlinput" rows="6" spellcheck="false" data-ans="${q.id}" placeholder="Write your SQL statement here">${esc(val || '')}</textarea>`;
    }
    const timer = run.mode === 'timed' ? '<span class="extimer" id="exTimer"></span>' : '<span class="pill">Practice</span>';
    return `<div class="normhead"><h2>Final Exam</h2>${timer}<span class="spacer"></span><button class="btn ghost sm" data-act="quit">Save &amp; leave</button><button class="btn primary sm" data-act="submit">Submit exam</button></div>
      <div class="exgrid"><aside class="card exside">${secs}<div class="small muted" id="exProg"></div></aside>
      <section class="card"><div class="small muted">Section ${sec.id}: ${esc(sec.title)} · ${q.marks} marks</div><h3 class="exq-title">Question ${q.id} of ${S.qs.length}</h3>
        <div class="exqtext">${q.text}</div>${q.snippet ? `<pre class="sqlcode dbsnip">${esc(q.snippet)}</pre>` : ''}${input}
        <div class="row"><button class="btn ghost" data-act="prev" ${run.idx === 0 ? 'disabled' : ''}>← Previous</button><button class="btn ghost" data-act="next" ${run.idx === S.qs.length - 1 ? 'disabled' : ''}>Next →</button></div></section></div>`;
  }

  function updateNav() {
    const run = ex().run;
    if (!run || S.view !== 'run') return;
    let n = 0;
    S.qs.forEach((q) => {
      const a = run.answers[q.id], done = a !== undefined && String(a).trim() !== '';
      if (done) n++;
      const b = $(`#nav${q.id}`);
      if (b) { b.classList.toggle('done', done); b.classList.toggle('cur', q.id - 1 === run.idx); }
    });
    const p = $('#exProg'); if (p) p.textContent = `${n} of ${S.qs.length} answered`;
  }

  /* ---------------- timer ---------------- */
  function startTimer() {
    clearInterval(timer);
    const run = ex().run;
    if (!run || run.mode !== 'timed') return;
    const tick = () => {
      if (document.body.dataset.screen !== 'exam' || S.view !== 'run') { clearInterval(timer); return; }
      const left = run.start + LIMIT - Date.now();
      const el = $('#exTimer');
      if (left <= 0) { clearInterval(timer); submit(true); return; }
      if (el) { const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000); el.textContent = `⏱ ${m}:${String(s).padStart(2, '0')}`; el.classList.toggle('low', left < 5 * 60000); }
    };
    tick(); timer = setInterval(tick, 1000);
  }

  /* ---------------- submit & results ---------------- */
  async function submit(auto) {
    const e = ex(), run = e.run;
    clearInterval(timer);
    const body = $('#examBody');
    if (body) body.insertAdjacentHTML('afterbegin', '<div class="stepmsg ok">Marking your paper…</div>');
    const results = await Promise.all(S.qs.map(async (q) => ({ q, a: run.answers[q.id], g: await grade(q, run.answers[q.id]) })));
    const total = results.reduce((s, r) => s + r.g.score, 0);
    const max = results.reduce((s, r) => s + r.q.marks, 0);
    const pct = Math.round((total / max) * 100);
    e.attempts++; if (e.best === null || pct > e.best) e.best = pct;
    e.last = { total, max, pct, auto: !!auto, results: results.map((r) => ({ id: r.q.id, a: r.a, ...r.g })) };
    e.run = null; api.save();
    S.view = 'result'; S.result = { results, total, max, pct, auto: !!auto };
    render();
    $('#exam').scrollTop = 0;
  }
  function resultHTML() {
    const { results, total, max, pct, auto } = S.result, g = gradeOf(pct);
    const bySec = EX.SECTIONS.map((s) => {
      const rs = results.filter((r) => r.q.sec === s.id);
      const got = rs.reduce((a, r) => a + r.g.score, 0), mx = rs.reduce((a, r) => a + r.q.marks, 0);
      return `<div class="secbar"><div class="small"><b>${s.id}.</b> ${esc(s.title)}</div><div class="bar"><i style="width:${(got / mx) * 100}%"></i></div><div class="small muted">${got} / ${mx}</div></div>`;
    }).join('');
    const weak = EX.SECTIONS.map((s) => { const rs = results.filter((r) => r.q.sec === s.id); return { s, f: rs.reduce((a, r) => a + r.g.score, 0) / rs.reduce((a, r) => a + r.q.marks, 0) }; }).sort((a, b) => a.f - b.f)[0];
    const review = results.map((r) => {
      const ansTxt = r.q.kind === 'mcq' ? (r.a !== undefined ? r.q.options[r.a] : '') : (r.a || '');
      return `<details class="exrev ${r.g.state}"><summary><span class="exmark">${r.g.state === 'correct' ? '✓' : r.g.state === 'partial' ? '½' : r.g.state === 'blank' ? '–' : '✗'}</span> Q${r.q.id} <span class="muted small">${r.g.score}/${r.q.marks}</span> <span class="exqs">${r.q.text.replace(/<[^>]+>/g, '').slice(0, 90)}…</span></summary>
        <div class="exrevbody"><div class="exqtext">${r.q.text}</div>${r.q.snippet ? `<pre class="sqlcode dbsnip">${esc(r.q.snippet)}</pre>` : ''}
        <p><b>Your answer:</b> ${ansTxt ? `<code>${esc(ansTxt)}</code>` : '<i>(none)</i>'}</p><p><b>Model answer:</b> <code>${esc(r.g.model)}</code></p><p class="small">${esc(r.g.note)}</p></div></details>`;
    }).join('');
    return `<div class="normhead"><button class="btn ghost sm" data-act="back">← All levels</button><h2>Exam results</h2></div>
      <section class="card examscore"><div class="bigscore ${g[1] === 'F' ? 'low' : ''}">${pct}%</div><div><div class="biggrade">Grade ${g[1]}: ${g[2]}</div><div class="muted">${total} / ${max} marks${auto ? ' · time ran out, so your answers were submitted automatically' : ''}</div>
        <div class="small" style="margin-top:6px">Weakest section: <b>${esc(weak.s.title)}</b>. ${weak.f < 1 ? 'Revisit that part of the game, then try again.' : 'Full marks everywhere!'}</div></div></section>
      <section class="card"><h3>By section</h3>${bySec}</section>
      <section class="card"><h3>Review your answers</h3>${review}</section>
      <div class="row"><button class="btn primary" data-act="again">Try a new paper</button><button class="btn ghost" data-act="back">Back to levels</button></div>`;
  }

  /* ---------------- events ---------------- */
  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act, run = ex().run;
    if (act === 'back') { clearInterval(timer); api.showScreen('home'); return; }
    if (act === 'begin' || act === 'again') {
      const mode = b.dataset.mode || 'timed';
      if (act === 'again') { S.view = 'start'; render(); return; }
      const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
      ex().run = { seed, mode, start: Date.now(), answers: {}, idx: 0 };
      S.qs = EX.build(seed); S.view = 'run'; api.save(); render(); return;
    }
    if (!run) return;
    if (act === 'opt') { run.answers[S.qs[run.idx].id] = Number(b.dataset.o); api.save(); document.querySelectorAll('.exopt').forEach((l, i) => l.classList.toggle('on', i === Number(b.dataset.o))); updateNav(); return; }
    if (act === 'goto') { run.idx = Number(b.dataset.i); api.save(); render(); return; }
    if (act === 'prev' || act === 'next') { run.idx += act === 'next' ? 1 : -1; api.save(); render(); return; }
    if (act === 'sym') {
      const ta = $('#exInput'); if (!ta) return;
      const t = b.dataset.t, back = Number(b.dataset.b), a = ta.selectionStart;
      ta.value = ta.value.slice(0, a) + t + ta.value.slice(ta.selectionEnd);
      const pos = a + t.length - back; ta.focus(); ta.setSelectionRange(pos, pos);
      run.answers[S.qs[run.idx].id] = ta.value; api.save(); updateNav(); return;
    }
    if (act === 'quit') { clearInterval(timer); api.showScreen('home'); return; }
    if (act === 'submit') {
      const left = S.qs.filter((q) => { const a = run.answers[q.id]; return a === undefined || String(a).trim() === ''; }).length;
      api.confirmBox('Submit the exam?', left ? `You have <b>${left}</b> unanswered question${left > 1 ? 's' : ''}. You can't change answers after submitting.` : 'You can\'t change answers after submitting.', 'Submit', () => submit(false));
    }
  }
})();
