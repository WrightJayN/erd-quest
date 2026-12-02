/* ERD Quest — JSON & XML screen: write or fix a document and get structural feedback with a live tree view. */
(function () {
  const ERD = window.ERD, X = ERD.Semi;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => ERD.esc(s);
  let api = null;
  const S = { level: null, st: null };
  const FMT = { json: 'JSON', xml: 'XML' };

  const rec = (id) => {
    const t = (api.store.semi = api.store.semi || {});
    return (t[id] = t[id] || { text: null, hints: 0, answerUsed: false, stars: 0, done: false });
  };
  const stars3 = (n) => [1, 2, 3].map((k) => `<span class="star ${n >= k ? 'on' : ''}">★</span>`).join('');

  ERD.Semi.init = function (a) {
    api = a;
    const root = $('#semi');
    root.addEventListener('click', onClick);
    root.addEventListener('input', (e) => { if (e.target.id === 'smText') { S.st.text = e.target.value; api.save(); updateDoc(); } });
    root.addEventListener('keydown', (e) => {
      if (e.target.id === 'smText' && e.key === 'Tab') { e.preventDefault(); const t = e.target, p = t.selectionStart; t.value = t.value.slice(0, p) + '  ' + t.value.slice(t.selectionEnd); t.setSelectionRange(p + 2, p + 2); t.dispatchEvent(new Event('input', { bubbles: true })); }
    });
  };

  /** @returns {{got:number, max:number}} */
  ERD.Semi.renderHome = function (el) {
    const total = ERD.SEMI_LEVELS.reduce((s, L) => s + (rec(L.id).stars || 0), 0);
    el.innerHTML = ERD.SEMI_LEVELS.map((L, i) => {
      const st = rec(L.id);
      return `<button class="lvcard semi" data-semi="${L.id}"><div class="lvnum">${i + 1}</div><div class="lvbody"><h3>${esc(L.title)}</h3>
        <div class="chips">${L.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="lvfoot"><span class="diff">${'●'.repeat(L.difficulty)}${'○'.repeat(4 - L.difficulty)}</span><span class="stars">${stars3(st.stars)}</span>
        <span class="stagebadge">Write ${FMT[L.format]}</span><span class="stagebadge ${st.done ? 'done' : ''}">Done</span></div></div></button>`;
    }).join('');
    return { got: total, max: ERD.SEMI_LEVELS.length * 3 };
  };

  function expectedDoc(L) {
    if (!L._exp) L._exp = L.format === 'json' ? X.parseJSON(L.answer).value : X.xmlToTree(X.parseXML(L.answer).doc.documentElement);
    return L._exp;
  }

  ERD.Semi.open = function (id) {
    S.level = ERD.SEMI_LEVELS.find((l) => l.id === id);
    S.st = rec(id);
    api.showScreen('semi');
    render();
    $('#semi').scrollTop = 0;
    updateDoc();
  };

  function render() {
    const L = S.level, st = S.st, i = ERD.SEMI_LEVELS.indexOf(L);
    if (st.text === null) st.text = L.starter;
    $('#semiBody').innerHTML = `<div class="normhead"><button class="btn ghost sm" data-act="back">← All levels</button>
      <span class="pill">${FMT[L.format]} ${i + 1}</span><h2>${esc(L.title)}</h2><span class="stars">${stars3(st.stars)}</span><span class="spacer"></span>
      <button class="btn hint sm" data-act="hint">💡 Hint</button><button class="btn ghost sm" data-act="answer">Answer</button><button class="btn ghost sm" data-act="reset">Reset</button></div>
      <div class="normgrid"><div class="normcol"><section class="card"><h3>Question</h3><p>${L.prompt}</p><div class="tip"><b>Ms. Allen's tip:</b> ${L.tip}</div></section>
        <section class="card"><h3>Your ${FMT[L.format]} <span class="muted small">(Tab inserts spaces)</span></h3>
          <textarea id="smText" class="sqlinput smtext" rows="14" spellcheck="false"></textarea>
          <div class="row">${L.format === 'json' ? '<button class="btn ghost sm" data-act="format">Tidy up layout</button>' : ''}</div></section></div>
        <div class="normcol"><section class="card"><h3>Check</h3><div id="smMsg"></div><div id="smHint"></div></section>
          <section class="card"><h3>What the computer sees <span class="muted small">(your document as a tree)</span></h3><div id="smTree" class="smtree"></div></section></div></div>`;
    $('#smText').value = st.text;
  }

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
    if (L.requireDeclaration && !/^\s*<\?xml\s/.test(text)) diffs.unshift('The document must start with the XML declaration: <?xml version="1.0"?>');
    tree.innerHTML = `<ul class="ttree">${L.format === 'json' ? X.jsonTreeHTML(p.value) : X.xmlTreeHTML(p.doc.documentElement)}</ul>`;
    if (!diffs.length) {
      msg.innerHTML = '<div class="stepmsg ok"><b>✓ Valid, and it holds exactly the right information.</b></div>';
      finish();
    } else {
      msg.innerHTML = `<div class="stepmsg bad"><b>Valid ${FMT[L.format]}, but not quite right yet:</b><ul class="smhints">${diffs.slice(0, 6).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>${diffs.length > 6 ? `<div class="small muted">…and ${diffs.length - 6} more.</div>` : ''}</div>`;
    }
  }

  function finish() {
    const L = S.level, st = S.st;
    if (st.done) return;
    const pen = st.hints + (st.answerUsed ? 10 : 0);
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
    if (act === 'hint') {
      const text = L.hints[Math.min(st.hints, L.hints.length - 1)];
      st.hints++; api.save();
      $('#smHint').innerHTML = `<div class="hintbox">💡 ${esc(text)}${st.hints >= L.hints.length ? '' : ' <span class="muted small">(press Hint again for a bigger one)</span>'}</div>`;
      return;
    }
    if (act === 'answer') {
      api.confirmBox('Show the model answer?', 'It gets typed in for you, and this level will be capped at 1 star.', 'Show answer', () => {
        st.answerUsed = true; st.text = L.answer; $('#smText').value = st.text; api.save(); updateDoc();
      });
      return;
    }
    if (act === 'reset') {
      api.confirmBox('Reset this level?', 'Your work and stars for this level will be cleared.', 'Reset', () => { api.store.semi[L.id] = undefined; ERD.Semi.open(L.id); });
    }
  }
})();
