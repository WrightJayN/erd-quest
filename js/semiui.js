/* ERD Quest — JSON & XML screen: write/fix documents, query them, and choose the right data model. */
(function () {
  const ERD = window.ERD, X = ERD.Semi;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => ERD.esc(s);
  let api = null;
  const S = { level: null, st: null };
  const FMT = { json: 'JSON', xml: 'XML' };

  const rec = (id) => {
    const t = (api.store.semi = api.store.semi || {});
    return (t[id] = t[id] || { text: null, qi: 0, qdone: [], hints: 0, answerUsed: false, stars: 0, done: false, qz: { ans: [], wrong: 0 } });
  };
  const stars3 = (n) => [1, 2, 3].map((k) => `<span class="star ${n >= k ? 'on' : ''}">★</span>`).join('');

  ERD.Semi.init = function (a) {
    api = a;
    const root = $('#semi');
    root.addEventListener('click', onClick);
    root.addEventListener('input', (e) => {
      if (e.target.id === 'smText') { S.st.text = e.target.value; api.save(); updateDoc(); }
      else if (e.target.id === 'smPath') updateQuery();
    });
    root.addEventListener('keydown', (e) => {
      if (e.target.id === 'smText' && e.key === 'Tab') { e.preventDefault(); const t = e.target, a2 = t.selectionStart; t.value = t.value.slice(0, a2) + '  ' + t.value.slice(t.selectionEnd); t.setSelectionRange(a2 + 2, a2 + 2); t.dispatchEvent(new Event('input', { bubbles: true })); }
      if (e.target.id === 'smPath' && e.key === 'Enter') { e.preventDefault(); updateQuery(true); }
    });
  };

  ERD.Semi.renderHome = function (el) {
    const total = ERD.SEMI_LEVELS.reduce((s, L) => s + (rec(L.id).stars || 0), 0);
    const kind = { doc: 'Write', query: 'Query', quiz: 'Choose' };
    el.innerHTML = ERD.SEMI_LEVELS.map((L, i) => {
      const st = rec(L.id);
      return `<button class="lvcard semi" data-semi="${L.id}"><div class="lvnum">${i + 1}</div><div class="lvbody"><h3>${esc(L.title)}</h3>
        <div class="chips">${L.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="lvfoot"><span class="diff">${'●'.repeat(L.difficulty)}${'○'.repeat(4 - L.difficulty)}</span><span class="stars">${stars3(st.stars)}</span>
        <span class="stagebadge">${kind[L.kind]}${L.format ? ' ' + FMT[L.format] : ''}</span><span class="stagebadge ${st.done ? 'done' : ''}">Done</span></div></div></button>`;
    }).join('');
    const t = $('#semiStars');
    if (t) t.textContent = `${total} / ${ERD.SEMI_LEVELS.length * 3} ★`;
  };

  /* ---------------- expected values (computed once per level) ---------------- */
  function expectedDoc(L) {
    if (!L._exp) {
      if (L.format === 'json') L._exp = X.parseJSON(L.answer).value;
      else L._exp = X.xmlToTree(X.parseXML(L.answer).doc.documentElement);
    }
    return L._exp;
  }
  function queryCtx(L) {
    if (!L._qctx) {
      if (L.format === 'json') L._qctx = { json: JSON.parse(L.document) };
      else L._qctx = { xml: X.parseXML(L.document).doc };
      L._qexp = L.queries.map((q) => runQuery(L, q.path).map((v) => v.text));
    }
    return L._qctx;
  }
  function runQuery(L, path) {
    const c = L._qctx || queryCtx(L);
    if (L.format === 'json') {
      const r = X.jsonPath(path, c.json);
      if (!r.ok) throw new Error(r.error);
      return r.values.map((v) => ({ text: X.jsonKey(v), kind: X.typeOf(v) }));
    }
    const r = X.xpath(path, c.xml);
    if (!r.ok) throw new Error(r.error);
    return r.values.map((v) => ({ text: v.text, kind: v.kind, label: v.label }));
  }

  ERD.Semi.open = function (id) {
    S.level = ERD.SEMI_LEVELS.find((l) => l.id === id);
    S.st = rec(id);
    if (S.level.kind === 'quiz') ensurePerm(S.level, S.st);
    if (S.level.kind === 'query') { queryCtx(S.level); S.st.qi = Math.min(S.st.qi, S.level.queries.length - 1); }
    api.showScreen('semi');
    render();
    $('#semi').scrollTop = 0;
    if (S.level.kind === 'doc') updateDoc(); else if (S.level.kind === 'query') updateQuery();
  };

  /* ---------------- rendering ---------------- */
  function head() {
    const L = S.level, i = ERD.SEMI_LEVELS.indexOf(L);
    return `<div class="normhead"><button class="btn ghost sm" data-act="back">← All levels</button>
      <span class="pill">${L.format ? FMT[L.format] : 'Data models'} ${i + 1}</span><h2>${esc(L.title)}</h2><span class="stars">${stars3(S.st.stars)}</span><span class="spacer"></span>
      ${L.kind === 'quiz' ? '' : '<button class="btn hint sm" data-act="hint">💡 Hint</button><button class="btn ghost sm" data-act="answer">Answer</button>'}
      <button class="btn ghost sm" data-act="reset">Reset</button></div>`;
  }
  const scenario = (L) => `<section class="card"><h3>${L.kind === 'quiz' ? 'Task' : 'Question'}</h3><p>${L.prompt}</p><div class="tip"><b>Ms. Allen's tip:</b> ${L.tip}</div></section>`;

  function render() {
    const L = S.level, st = S.st, body = $('#semiBody');
    if (L.kind === 'doc') {
      if (st.text === null) st.text = L.starter;
      body.innerHTML = `${head()}<div class="normgrid"><div class="normcol">${scenario(L)}
        <section class="card"><h3>Your ${FMT[L.format]} <span class="muted small">(Tab inserts spaces)</span></h3>
          <textarea id="smText" class="sqlinput smtext" rows="${L.format === 'xml' ? 14 : 14}" spellcheck="false"></textarea>
          <div class="row">${L.format === 'json' ? '<button class="btn ghost sm" data-act="format">Tidy up layout</button>' : ''}</div></section></div>
        <div class="normcol"><section class="card"><h3>Check</h3><div id="smMsg"></div><div id="smHint"></div></section>
          <section class="card"><h3>What the computer sees <span class="muted small">(your document as a tree)</span></h3><div id="smTree" class="smtree"></div></section></div></div>`;
      $('#smText').value = st.text;
    } else if (L.kind === 'query') {
      body.innerHTML = `${head()}<div class="normgrid"><div class="normcol">${scenario(L)}
        <section class="card"><h3>The ${FMT[L.format]} document</h3><pre class="sqlcode smdoc">${esc(L.document)}</pre></section></div>
        <div class="normcol"><section class="card" id="smQuery"></section></div></div>`;
      renderQuery();
    } else {
      body.innerHTML = `${head()}<div class="normgrid"><div class="normcol">${scenario(L)}</div><div class="normcol" id="smQuiz"></div></div>`;
      renderQuiz();
    }
  }

  /* ---------------- doc levels ---------------- */
  function updateDoc() {
    const L = S.level, st = S.st, msg = $('#smMsg'), tree = $('#smTree');
    if (!msg) return;
    const text = st.text || '';
    const p = L.format === 'json' ? X.parseJSON(text) : X.parseXML(text);
    if (!p.ok) {
      msg.innerHTML = `<div class="stepmsg bad"><b>Doesn't parse yet.</b><br><span class="small">${esc(p.error)}</span>${p.hints.length ? `<ul class="smhints">${p.hints.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}</div>`;
      tree.innerHTML = '<div class="small muted">Fix the syntax and the structure appears here.</div>';
      return;
    }
    const diffs = L.format === 'json' ? X.diffJSON(expectedDoc(L), p.value) : X.diffXML(expectedDoc(L), X.xmlToTree(p.doc.documentElement));
    tree.innerHTML = `<ul class="ttree">${L.format === 'json' ? X.jsonTreeHTML(p.value) : X.xmlTreeHTML(p.doc.documentElement)}</ul>`;
    if (!diffs.length) {
      msg.innerHTML = '<div class="stepmsg ok"><b>✓ Valid, and it holds exactly the right information.</b></div>';
      finish();
    } else {
      msg.innerHTML = `<div class="stepmsg bad"><b>Valid ${FMT[L.format]}, but not quite right yet:</b><ul class="smhints">${diffs.slice(0, 6).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>${diffs.length > 6 ? `<div class="small muted">…and ${diffs.length - 6} more.</div>` : ''}</div>`;
    }
  }

  /* ---------------- query levels ---------------- */
  function renderQuery() {
    const L = S.level, st = S.st, n = L.queries.length, q = L.queries[st.qi];
    const done = st.qdone.map((p, i) => `<div class="qdone">✓ <span>${L.queries[i].ask}</span> <code>${esc(p)}</code></div>`).join('');
    const finished = st.qdone.length >= n;
    $('#smQuery').innerHTML = `<h3>Query ${Math.min(st.qi + 1, n)} of ${n}</h3>${done}
      ${finished ? '<div class="stepmsg ok"><b>All queries answered!</b></div>' : `<p class="qask">${q.ask}</p>
      <input id="smPath" class="smpath" spellcheck="false" autocomplete="off" placeholder="${L.format === 'json' ? '$.products[*].name' : '//book/title'}">
      <div id="smQMsg"></div><div id="smHint"></div>`}`;
    if (!finished) { $('#smPath').value = st.path || ''; $('#smPath').focus(); }
  }
  function updateQuery(enter) {
    const L = S.level, st = S.st, input = $('#smPath');
    if (!input || st.qdone.length >= L.queries.length) return;
    const path = input.value;
    st.path = path;
    const box = $('#smQMsg');
    let vals;
    try { vals = runQuery(L, path); }
    catch (err) { box.innerHTML = path.trim() ? `<div class="stepmsg bad">${esc(err.message)}</div>` : ''; return; }
    const exp = L._qexp[st.qi];
    const ok = X.sameStrings(vals.map((v) => v.text), exp);
    const list = vals.length ? `<div class="qres">${vals.map((v) => `<span class="qchip ${v.kind}">${v.label ? `<i>${esc(v.label)}</i> ` : ''}${esc(v.text)}</span>`).join('')}</div>` : '<div class="small muted">Selected nothing.</div>';
    box.innerHTML = `<div class="small muted">Your expression selects ${vals.length} value${vals.length === 1 ? '' : 's'}:</div>${list}
      ${ok ? '<div class="stepmsg ok"><b>✓ Correct.</b></div>' : `<div class="stepmsg bad">${vals.length === exp.length ? 'Right number of values, but not the right ones.' : `The question expects ${exp.length} value${exp.length === 1 ? '' : 's'}, not ${vals.length}.`}</div>`}`;
    if (ok) {
      st.qdone.push(path); st.qi = Math.min(st.qi + 1, L.queries.length - 1); st.path = '';
      api.save();
      if (st.qdone.length >= L.queries.length) { renderQuery(); finish(); }
      else setTimeout(() => { if (S.level === L) renderQuery(); }, 700);
    }
  }

  /* ---------------- quiz ---------------- */
  /** a fresh attempt gets a new random question order and option order; a half-finished one keeps its own */
  function ensurePerm(L, st) {
    const fresh = !st.qz.ans.some((a) => a && a.length);
    if (!st.perm || fresh || st.perm.q.length !== L.questions.length) {
      st.perm = { q: X.shuffled(L.questions.length), o: L.questions.map(() => X.shuffled(L.options.length)) };
      api.save();
    }
  }
  function renderQuiz() {
    const L = S.level, st = S.st;
    $('#smQuiz').innerHTML = st.perm.q.map((i, pos) => {
      const q = L.questions[i];
      const tried = st.qz.ans[i] || [];
      const solved = tried.includes(q.correct);
      return `<section class="card quiz ${solved ? 'done' : ''}"><h3><span class="stepn">${pos + 1}</span> ${esc(q.q)}</h3>
        <div class="nfbtns">${st.perm.o[i].map((k) => [L.options[k], k]).map(([o, k]) => `<button class="btn nfbtn ${solved && k === q.correct ? 'right' : tried.includes(k) ? 'wrongopt' : ''}" data-act="pickopt" data-q="${i}" data-o="${k}" ${solved || tried.includes(k) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
        ${solved ? `<div class="stepres">${esc(q.why)}</div>` : tried.length ? '<div class="stepmsg bad">Not the best fit. Think about the main access pattern and try again.</div>' : ''}</section>`;
    }).join('');
  }

  /* ---------------- completion ---------------- */
  function finish() {
    const L = S.level, st = S.st;
    if (st.done) return;
    const pen = st.hints + (st.answerUsed ? 10 : 0) + (st.qz ? st.qz.wrong : 0);
    st.done = true; st.stars = pen === 0 ? 3 : pen <= 2 ? 2 : 1; api.save();
    setTimeout(() => {
      const i = ERD.SEMI_LEVELS.indexOf(L), next = ERD.SEMI_LEVELS[i + 1];
      const m = api.modal(`<div class="center"><h2>${esc(L.title)}: done! 🎉</h2><p>${stars3(st.stars)}</p><p class="small">${esc(L.lesson || '')}</p>
        <div class="row center"><button class="btn ghost" data-close>Stay here</button>${next ? `<button class="btn primary" id="smNext">Next: ${esc(next.title)} →</button>` : '<button class="btn primary" id="smHome">Back to levels</button>'}</div></div>`);
      const n = m.querySelector('#smNext'), h = m.querySelector('#smHome');
      if (n) n.onclick = () => { api.closeModal(); ERD.Semi.open(next.id); };
      if (h) h.onclick = () => { api.closeModal(); api.showScreen('home'); };
      $('#semi').querySelectorAll('.normhead .stars').forEach((el) => { el.innerHTML = stars3(st.stars); });
    }, 450);
  }

  /* ---------------- events ---------------- */
  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !S.level) return;
    const L = S.level, st = S.st, act = b.dataset.act;
    if (act === 'back') { api.showScreen('home'); return; }
    if (act === 'format') {
      const p = X.parseJSON($('#smText').value);
      if (!p.ok) { api.toast('Fix the syntax errors first, then I can tidy it.', 'warn'); return; }
      st.text = X.prettyJSON(p.value); $('#smText').value = st.text; api.save(); updateDoc(); return;
    }
    if (act === 'pickopt') {
      const i = Number(b.dataset.q), o = Number(b.dataset.o), q = L.questions[i];
      (st.qz.ans[i] = st.qz.ans[i] || []).push(o);
      if (o !== q.correct) st.qz.wrong++;
      api.save(); renderQuiz();
      if (L.questions.every((qq, k) => (st.qz.ans[k] || []).includes(qq.correct))) finish();
      return;
    }
    if (act === 'hint') {
      const text = L.hints[Math.min(st.hints, L.hints.length - 1)];
      st.hints++; api.save();
      const box = $('#smHint');
      if (box) box.innerHTML = `<div class="hintbox">💡 ${esc(text)}${st.hints >= L.hints.length ? '' : ' <span class="muted small">(press Hint again for a bigger one)</span>'}</div>`;
      return;
    }
    if (act === 'answer') {
      api.confirmBox('Show the model answer?', 'It gets typed in for you, and this level will be capped at 1 star.', 'Show answer', () => {
        st.answerUsed = true;
        if (L.kind === 'doc') { st.text = L.answer; $('#smText').value = st.text; api.save(); updateDoc(); }
        else if (L.kind === 'query') { const p = L.queries[st.qi]; if (p) { $('#smPath').value = p.path; updateQuery(); } }
        api.save();
      });
      return;
    }
    if (act === 'reset') {
      api.confirmBox('Reset this level?', 'Your work and stars for this level will be cleared.', 'Reset', () => {
        api.store.semi[L.id] = undefined; ERD.Semi.open(L.id);
      });
    }
  }
})();
