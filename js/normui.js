/* ERD Quest — normalization screen: three steps per level (find the key, name the normal form, decompose). */
(function () {
  const ERD = window.ERD, N = ERD.Norm;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => ERD.esc(s);
  let api = null; // supplied by app.js: { store, save, toast, modal, closeModal, confirmBox, showScreen }
  const NFS = ['1NF', '2NF', '3NF', 'BCNF', '4NF'];
  const S = { level: null, st: null, keySel: [], nfMsg: null, hint: null };

  const rec = (id) => {
    const t = (api.store.norm = api.store.norm || {});
    return (t[id] = t[id] || { keyDone: false, nfDone: false, decompDone: false, hints: 0, nfWrong: 0, answerUsed: false, stars: 0, parts: [] });
  };
  const uid = () => Math.random().toString(36).slice(2, 8);
  const stepNow = () => (!S.st.keyDone ? 1 : !S.st.nfDone ? 2 : 3);
  const ex = () => N.analyse(S.level.attrs, S.level.fds, S.level.mvds);

  ERD.Norm.init = function (a) {
    api = a;
    const root = $('#norm');
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
  };

  /* ---------------- home cards ---------------- */
  ERD.Norm.renderHome = function (el) {
    const total = ERD.NORM_LEVELS.reduce((s, L) => s + (rec(L.id).stars || 0), 0);
    el.innerHTML = ERD.NORM_LEVELS.map((L, i) => {
      const st = rec(L.id);
      const stars = [1, 2, 3].map((k) => `<span class="star ${st.stars >= k ? 'on' : ''}">★</span>`).join('');
      return `<button class="lvcard norm" data-norm="${L.id}"><div class="lvnum">${i + 1}</div><div class="lvbody"><h3>${esc(L.title)}</h3>
        <div class="chips">${L.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="lvfoot"><span class="diff">${'●'.repeat(L.difficulty)}${'○'.repeat(4 - L.difficulty)}</span><span class="stars">${stars}</span>
        <span class="stagebadge ${st.keyDone ? 'done' : ''}">Key</span><span class="stagebadge ${st.nfDone ? 'done' : ''}">Form</span><span class="stagebadge ${st.decompDone ? 'done' : ''}">${esc(L.target)}</span></div></div></button>`;
    }).join('');
    return { got: total, max: ERD.NORM_LEVELS.length * 3 };
  };

  ERD.Norm.open = function (id) {
    S.level = ERD.NORM_LEVELS.find((l) => l.id === id);
    S.st = rec(id);
    S.keySel = [];
    S.nfMsg = null; S.hint = null;
    if (!S.st.parts.length) S.st.parts = [{ id: uid(), name: '', attrs: [] }, { id: uid(), name: '', attrs: [] }];
    api.showScreen('norm');
    render();
    $('#norm').scrollTop = 0;
  };

  /* ---------------- rendering ---------------- */
  const chip = (a, cls, attrs) => `<button class="achip ${cls || ''}" ${attrs}>${esc(a)}</button>`;

  function tableHTML(L) {
    return `<div class="normtbl"><table><thead><tr>${L.attrs.map((a) => `<th>${esc(a)}</th>`).join('')}</tr></thead>
      <tbody>${L.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function keyStep() {
    const L = S.level, sel = S.keySel;
    const cl = [...N.closure(sel, L.fds)];
    const isSuper = sel.length && L.attrs.every((a) => cl.includes(a));
    const minimal = isSuper && sel.every((a) => !L.attrs.every((x) => N.closure(sel.filter((s) => s !== a), L.fds).has(x)));
    let verdict = '<span class="muted">Click attributes to build a key. I will show what they determine.</span>';
    if (sel.length) {
      const miss = L.attrs.filter((a) => !cl.includes(a));
      if (isSuper && minimal) verdict = `<b class="okc">✓ {${sel.join(', ')}} is a candidate key.</b> It determines everything, and nothing can be removed.`;
      else if (isSuper) verdict = `<b class="warnc">It determines everything, but it isn't minimal.</b> Try removing an attribute.`;
      else verdict = `<b class="badc">Not a key yet.</b> It doesn't determine: ${miss.map(esc).join(', ')}.`;
    }
    const done = S.st.keyDone;
    return `<section class="card step ${done ? 'done' : ''}" data-step="1"><h3><span class="stepn">1</span> Find a candidate key</h3>
      <p class="small muted">A candidate key is a smallest set of attributes that determines every other attribute. Pick attributes below.</p>
      <div class="achips">${L.attrs.map((a) => chip(a, sel.includes(a) ? 'on' : '', `data-act="key" data-a="${esc(a)}"`)).join('')}</div>
      <div class="closure"><div><span class="muted small">They determine (closure):</span> ${cl.length ? cl.map((a) => `<span class="mini">${esc(a)}</span>`).join('') : '—'}</div><div>${verdict}</div></div>
      ${done ? `<div class="stepres">All candidate keys of this table: ${ex().keys.map((k) => `<b>{${k.map(esc).join(', ')}}</b>`).join(' and ')}</div>` : ''}
      ${hintBox(1)}</section>`;
  }

  function nfStep() {
    const locked = !S.st.keyDone, done = S.st.nfDone;
    const an = ex();
    return `<section class="card step ${done ? 'done' : ''} ${locked ? 'locked' : ''}" data-step="2"><h3><span class="stepn">2</span> What is the highest normal form it is in?</h3>
      <p class="small muted">Each form includes the ones before it. Use the dependencies above and the key you found.</p>
      <div class="nfbtns">${NFS.map((f) => `<button class="btn nfbtn ${done && f === an.nf ? 'right' : ''}" data-act="nf" data-nf="${f}" ${done ? 'disabled' : ''}>${f}</button>`).join('')}</div>
      ${S.nfMsg ? `<div class="stepmsg ${S.nfMsg.ok ? 'ok' : 'bad'}">${S.nfMsg.text}</div>` : ''}
      ${done ? `<div class="stepres">${esc(N.explain(an))}</div>` : ''}
      ${hintBox(2)}</section>`;
  }

  function partCard(p, res) {
    const L = S.level;
    const info = res.infos.find((i) => i.part === p || i.part.id === p.id);
    const ok = info && N.NF_RANK[info.an.nf] >= N.NF_RANK[L.target];
    const badge = info ? `<span class="nfbadge ${ok ? 'ok' : 'bad'}">${info.an.nf}</span>` : '<span class="nfbadge">empty</span>';
    const key = info ? `<div class="small muted">Key: ${info.an.keys.map((k) => `<b>{${k.map(esc).join(', ')}}</b>`).join(' / ')}</div>` : '';
    const why = info && !ok ? `<div class="small badc">${esc(N.explain(info.an))}</div>` : '';
    return `<div class="partcard ${info ? (ok ? 'ok' : 'bad') : ''}" data-part="${p.id}">
      <div class="parthead"><input class="partname" data-pn="${p.id}" value="${esc(p.name)}" placeholder="Table name">${badge}<button class="iconbtn" data-act="delpart" data-p="${p.id}" title="Remove table">🗑</button></div>
      <div class="achips">${L.attrs.map((a) => chip(a, p.attrs.includes(a) ? 'on' : '', `data-act="pick" data-p="${p.id}" data-a="${esc(a)}"`)).join('')}</div>
      ${key}${why}
      ${p.attrs.length ? `<div class="keyrow"><span class="small muted">Primary key:</span> ${p.attrs.map((a) => chip(a, (p.pk || []).includes(a) ? 'pkon' : '', `data-act="pk" data-p="${p.id}" data-a="${esc(a)}"`)).join('')}</div>
      <div class="keyrow"><span class="small muted">Foreign key:</span> ${p.attrs.map((a) => chip(a, (p.fk || []).includes(a) ? 'fkon' : '', `data-act="fk" data-p="${p.id}" data-a="${esc(a)}"`)).join('')}</div>` : ''}</div>`;
  }

  function decompStep() {
    const L = S.level, locked = !S.st.nfDone, done = S.st.decompDone;
    const res = N.checkDecomposition(L, S.st.parts);
    const cps = res.cps.map((c) => `<li class="${c.done ? 'done' : ''}"><span>${c.done ? '✓' : '○'}</span> ${esc(c.label)}${!c.done && c.hint ? `<div class="small muted">${esc(c.hint)}</div>` : ''}</li>`).join('');
    const lostNote = L.target === 'BCNF' && res.lost.length && res.lossless ? `<div class="stepres">⚠ Dependency not preserved: <b>${res.lost.map((f) => esc(N.fdText(f))).join('; ')}</b> can't be checked within one table any more. ${L.lesson ? esc(L.lesson) : ''}</div>` : '';
    return `<section class="card step ${done ? 'done' : ''} ${locked ? 'locked' : ''}" data-step="3"><h3><span class="stepn">3</span> Decompose into ${esc(L.target)}</h3>
      <p class="small muted">Split the table. Click attributes to put them in a table. An attribute can appear in more than one table (that's how tables link). Every table must reach <b>${esc(L.target)}</b>${L.target === '4NF' ? ' (at least)' : ''}. Then mark each table's <b>primary key</b> and its <b>foreign keys</b>, as the exam asks.</p>
      <div class="parts">${S.st.parts.map((p) => partCard(p, res)).join('')}</div>
      <div class="row"><button class="btn ghost sm" data-act="addpart">+ Add table</button></div>
      <ul class="cplist">${cps}</ul>${lostNote}
      ${hintBox(3)}
      ${done ? `<div class="stepres">${'★'.repeat(S.st.stars)}${'☆'.repeat(3 - S.st.stars)} Level complete.</div>` : ''}</section>`;
  }

  function hintBox(n) {
    if (!S.hint || S.hint.step !== n) return '';
    return `<div class="hintbox">💡 ${esc(S.hint.text)}</div>`;
  }

  function render() {
    const L = S.level, i = ERD.NORM_LEVELS.indexOf(L);
    const root = $('#normBody');
    const stars = [1, 2, 3].map((k) => `<span class="star ${S.st.stars >= k ? 'on' : ''}">★</span>`).join('');
    root.innerHTML = `<div class="normhead">
        <button class="btn ghost sm" data-act="back">← All levels</button>
        <span class="pill">Normalization ${i + 1}</span><h2>${esc(L.title)}</h2><span class="stars">${stars}</span>
        <span class="spacer"></span>
        <button class="btn hint sm" data-act="hint">💡 Hint</button>
        <button class="btn ghost sm" data-act="answer">Answer</button>
        <button class="btn ghost sm" data-act="reset">Reset</button>
      </div>
      <div class="normgrid">
        <div class="normcol">
          <section class="card"><h3>Scenario</h3>${L.prompt.split('\n').map((p) => `<p>${p}</p>`).join('')}<div class="tip"><b>Ms. Allen's tip:</b> ${L.tip}</div></section>
          <section class="card"><h3>The table: <span class="rname">R</span>(${L.attrs.map(esc).join(', ')})</h3>${tableHTML(L)}
            <h4>Rules of the business (functional dependencies)</h4>
            <ul class="fdlist">${L.fds.map((f) => `<li>${esc(N.fdText(f))}</li>`).join('')}${L.mvds.map((m) => `<li class="mvd" title="multi-valued dependency">${esc(N.mvdText(m))}</li>`).join('')}${L.fds.length || L.mvds.length ? '' : '<li class="muted">none (no functional dependencies)</li>'}</ul>
            <div class="anomaly"><b>Why this hurts:</b> ${esc(L.anomaly)}</div></section>
        </div>
        <div class="normcol steps">${keyStep()}${nfStep()}${decompStep()}</div>
      </div>`;
    afterCheck();
  }

  /* ---------------- completion ---------------- */
  function afterCheck() {
    const L = S.level;
    if (!S.st.keyDone && S.keySel.length) {
      const an = ex();
      const sel = [...S.keySel].sort().join('|');
      if (an.keys.some((k) => [...k].sort().join('|') === sel)) {
        S.st.keyDone = true; api.save(); api.toast('✓ Candidate key found', 'good'); render(); return;
      }
    }
    if (S.st.nfDone && !S.st.decompDone) {
      const res = N.checkDecomposition(L, S.st.parts);
      if (res.complete) {
        const pen = S.st.hints + (S.st.answerUsed ? 10 : 0) + Math.max(0, S.st.nfWrong - 1);
        S.st.decompDone = true; S.st.stars = pen === 0 ? 3 : pen <= 2 ? 2 : 1; S.hint = null;
        api.save(); render();
        setTimeout(celebrate, 350);
      }
    }
  }
  function celebrate() {
    const L = S.level, i = ERD.NORM_LEVELS.indexOf(L), next = ERD.NORM_LEVELS[i + 1];
    const m = api.modal(`<div class="center"><h2>${esc(L.title)}: done! 🎉</h2><p>${'★'.repeat(S.st.stars)}${'☆'.repeat(3 - S.st.stars)}</p>
      <p>Every table is in <b>${esc(L.target)}</b> (at least), the join is lossless, and the primary and foreign keys are marked.</p>${L.lesson ? `<p class="small">${esc(L.lesson)}</p>` : ''}
      <div class="row center"><button class="btn ghost" data-close>Stay here</button>${next ? `<button class="btn primary" id="normNext">Next: ${esc(next.title)} →</button>` : '<button class="btn primary" id="normHome">Back to levels</button>'}</div></div>`);
    const n = m.querySelector('#normNext'), h = m.querySelector('#normHome');
    if (n) n.onclick = () => { api.closeModal(); ERD.Norm.open(next.id); };
    if (h) h.onclick = () => { api.closeModal(); api.showScreen('home'); };
  }

  /* ---------------- events ---------------- */
  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b || !S.level) return;
    const L = S.level, st = S.st, act = b.dataset.act;
    if (act === 'back') { api.showScreen('home'); return; }
    if (act === 'key') {
      const a = b.dataset.a;
      S.keySel = S.keySel.includes(a) ? S.keySel.filter((x) => x !== a) : [...S.keySel, a];
      render(); return;
    }
    if (act === 'nf') {
      const an = ex(), pick = b.dataset.nf;
      if (pick === an.nf) { st.nfDone = true; S.nfMsg = null; S.hint = null; api.save(); api.toast(`✓ It is in ${an.nf}`, 'good'); }
      else {
        st.nfWrong++; api.save();
        const text = N.NF_RANK[pick] > N.NF_RANK[an.nf]
          ? `Too high. ${esc(N.explain(an))}`
          : `It's actually better than that: it already satisfies ${pick}. ${an.nf === 'BCNF' ? '' : 'Check the next form up.'}`;
        S.nfMsg = { ok: false, text };
      }
      render(); return;
    }
    if (act === 'pick') {
      const p = st.parts.find((x) => x.id === b.dataset.p), a = b.dataset.a;
      p.attrs = p.attrs.includes(a) ? p.attrs.filter((x) => x !== a) : [...p.attrs, a].sort((x, y) => L.attrs.indexOf(x) - L.attrs.indexOf(y));
      p.pk = (p.pk || []).filter((x) => p.attrs.includes(x)); p.fk = (p.fk || []).filter((x) => p.attrs.includes(x));
      api.save(); render(); return;
    }
    if (act === 'pk' || act === 'fk') {
      const p = st.parts.find((x) => x.id === b.dataset.p), a = b.dataset.a, k = act;
      p[k] = p[k] || [];
      p[k] = p[k].includes(a) ? p[k].filter((x) => x !== a) : [...p[k], a];
      api.save(); render(); return;
    }
    if (act === 'addpart') { st.parts.push({ id: uid(), name: '', attrs: [] }); api.save(); render(); return; }
    if (act === 'delpart') { st.parts = st.parts.filter((x) => x.id !== b.dataset.p); api.save(); render(); return; }
    if (act === 'hint') {
      const n = st.decompDone ? 3 : stepNow();
      S.hint = { step: n, text: L.hints[['', 'key', 'nf', 'decomp'][n]] };
      st.hints++; api.save(); render(); return;
    }
    if (act === 'answer') {
      if (!st.keyDone || !st.nfDone) { api.toast('Finish steps 1 and 2 first, then you can reveal the decomposition.', 'warn'); return; }
      api.confirmBox('Show the model answer?', 'This fills in the decomposition for you and caps the level at 1 star.', 'Show answer', () => {
        st.answerUsed = true;
        const keys = N.expectedKeys(L, L.answer);
        st.parts = L.answer.map((p, i) => ({ id: uid(), name: p.name, attrs: [...p.attrs], pk: [...keys[i].pk], fk: [...keys[i].fk] }));
        api.save(); render();
      });
      return;
    }
    if (act === 'reset') {
      api.confirmBox('Reset this level?', 'Your progress and stars for this level will be cleared.', 'Reset', () => {
        api.store.norm[L.id] = undefined; ERD.Norm.open(L.id);
      });
    }
  }
  function onInput(e) {
    const i = e.target.closest('[data-pn]');
    if (!i || !S.st) return;
    const p = S.st.parts.find((x) => x.id === i.dataset.pn);
    if (p) { p.name = i.value; api.save(); }
  }
})();
