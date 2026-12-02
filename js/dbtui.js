/* ERD Quest — "types of database systems" screen. One renderer per level kind. */
(function () {
  const ERD = window.ERD, D = ERD.DBT;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => ERD.esc(s);
  let api = null;
  const S = { level: null, st: null, kv: null, sel: new Set() };
  const stars3 = (n) => [1, 2, 3].map((k) => `<span class="star ${n >= k ? 'on' : ''}">★</span>`).join('');
  const KIND = { quiz: 'Choose', layout: 'Compare', shard: 'Design', graph: 'Traverse', kv: 'Commands' };

  const rec = (id) => {
    const t = (api.store.dbt = api.store.dbt || {});
    return (t[id] = t[id] || { hints: 0, wrong: 0, stars: 0, done: false, ans: [], pick: [], tried: [], gi: 0, ti: 0, tdone: [] });
  };

  ERD.DBT.init = function (a) {
    api = a;
    $('#dbt').addEventListener('click', onClick);
    $('#dbt').addEventListener('keydown', (e) => {
      if (e.target.id !== 'kvInput') return;
      if (e.key === 'Enter') { e.preventDefault(); runKv(); }
      if (e.key === 'ArrowUp' && S.kv && S.kv.hist.length) { e.preventDefault(); const h = S.kv.hist; S.kv.h = Math.max(0, (S.kv.h === undefined ? h.length : S.kv.h) - 1); e.target.value = h[S.kv.h].cmd; }
    });
  };

  ERD.DBT.renderHome = function (el) {
    const total = ERD.DBT_LEVELS.reduce((s, L) => s + (rec(L.id).stars || 0), 0);
    el.innerHTML = ERD.DBT_LEVELS.map((L, i) => {
      const st = rec(L.id);
      return `<button class="lvcard dbt" data-dbt="${L.id}"><div class="lvnum">${i + 1}</div><div class="lvbody"><h3>${esc(L.title)}</h3>
        <div class="chips">${L.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="lvfoot"><span class="diff">${'●'.repeat(L.difficulty)}${'○'.repeat(4 - L.difficulty)}</span><span class="stars">${stars3(st.stars)}</span>
        <span class="stagebadge">${KIND[L.kind]}</span><span class="stagebadge ${st.done ? 'done' : ''}">Done</span></div></div></button>`;
    }).join('');
    const t = $('#dbtStars');
    if (t) t.textContent = `${total} / ${ERD.DBT_LEVELS.length * 3} ★`;
  };

  ERD.DBT.open = function (id) {
    S.level = ERD.DBT_LEVELS.find((l) => l.id === id);
    S.st = rec(id);
    if (S.level.kind === 'quiz') ensurePerm(S.level, S.st);
    S.sel = new Set();
    S.kv = { state: D.kvNew(), hist: [] };
    api.showScreen('dbt');
    render();
    $('#dbt').scrollTop = 0;
  };

  function head() {
    const L = S.level, i = ERD.DBT_LEVELS.indexOf(L);
    return `<div class="normhead"><button class="btn ghost sm" data-act="back">← All levels</button>
      <span class="pill">Database types ${i + 1}</span><h2>${esc(L.title)}</h2><span class="stars">${stars3(S.st.stars)}</span><span class="spacer"></span>
      ${L.hints ? '<button class="btn hint sm" data-act="hint">💡 Hint</button>' : ''}
      <button class="btn ghost sm" data-act="reset">Reset</button></div>`;
  }
  const scenario = (L) => `<section class="card"><h3>Task</h3><p>${L.prompt}</p><div class="tip"><b>Ms. Allen's tip:</b> ${L.tip}</div><div id="dbtHint"></div></section>`;

  function render() {
    const L = S.level;
    const right = { quiz: renderQuiz, layout: renderLayout, shard: renderShard, graph: renderGraph, kv: renderKv }[L.kind]();
    $('#dbtBody').innerHTML = `${head()}<div class="normgrid"><div class="normcol">${scenario(L)}</div><div class="normcol">${right}</div></div>`;
    if (L.kind === 'graph') bindGraph();
    if (L.kind === 'kv') { renderKvOut(); const i = $('#kvInput'); if (i) i.focus(); }
  }
  /** re-render only the right-hand column (keeps the hint box) */
  function rerender() {
    const L = S.level;
    const right = { quiz: renderQuiz, layout: renderLayout, shard: renderShard, graph: renderGraph, kv: renderKv }[L.kind]();
    $('#dbtBody .normcol:last-child').innerHTML = right;
    if (L.kind === 'graph') bindGraph();
    if (L.kind === 'kv') { renderKvOut(); const i = $('#kvInput'); if (i) i.focus(); }
  }

  /* ---------------- quiz ---------------- */
  /** a fresh attempt gets a new random question order and option order; a half-finished one keeps its own */
  function ensurePerm(L, st) {
    const fresh = !st.ans.some((a) => a && a.length);
    if (!st.perm || fresh || st.perm.q.length !== L.questions.length) {
      st.perm = { q: ERD.Semi.shuffled(L.questions.length), o: L.questions.map(() => ERD.Semi.shuffled(L.options.length)) };
      api.save();
    }
  }
  function renderQuiz() {
    const L = S.level, st = S.st;
    return st.perm.q.map((i, pos) => {
      const q = L.questions[i];
      const tried = st.ans[i] || [], solved = tried.includes(q.correct);
      return `<section class="card quiz ${solved ? 'done' : ''}"><h3><span class="stepn">${pos + 1}</span> ${q.q ? esc(q.q) : 'Which one is this?'}</h3>
        ${q.snippet ? `<pre class="sqlcode dbsnip">${esc(q.snippet)}</pre>` : ''}
        <div class="nfbtns">${st.perm.o[i].map((k) => [L.options[k], k]).map(([o, k]) => `<button class="btn nfbtn ${solved && k === q.correct ? 'right' : tried.includes(k) ? 'wrongopt' : ''}" data-act="pickopt" data-q="${i}" data-o="${k}" ${solved || tried.includes(k) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
        ${solved ? `<div class="stepres">${esc(q.why)}</div>` : tried.length ? '<div class="stepmsg bad">Not that one. Look at the clues again.</div>' : ''}</section>`;
    }).join('');
  }

  /* ---------------- row vs column ---------------- */
  function strip(L, layout, cells) {
    const { rows, cols, block } = L.layout;
    const info = D.blocksTouched(rows.length, cols.length, block, layout, cells);
    const need = new Set(cells.map(([r, c]) => info.idx(r, c)));
    const n = rows.length * cols.length;
    const blocks = [];
    for (let b = 0; b < info.total; b++) {
      let cs = '';
      for (let k = 0; k < block && b * block + k < n; k++) cs += `<i class="${need.has(b * block + k) ? 'need' : ''}"></i>`;
      blocks.push(`<span class="blk ${info.blocks.has(b) ? 'hit' : ''}">${cs}</span>`);
    }
    return { html: `<div class="blkrow">${blocks.join('')}</div>`, count: info.blocks.size };
  }
  function renderLayout() {
    const L = S.level, st = S.st;
    const t = L.layout;
    const table = `<div class="ratbl"><table><thead><tr>${t.cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const cards = L.queries.map((q, i) => {
      const row = strip(L, 'row', q.cells), col = strip(L, 'col', q.cells);
      const best = row.count < col.count ? 'row' : 'col';
      const pick = st.pick[i];
      const status = pick ? (pick === best ? `<div class="stepres">✓ ${best === 'row' ? 'Row' : 'Column'} store reads <b>${Math.min(row.count, col.count)}</b> block${Math.min(row.count, col.count) > 1 ? 's' : ''}, the other reads ${Math.max(row.count, col.count)}.</div>` : '<div class="stepmsg bad">The other layout reads fewer blocks. Compare the highlighted blocks.</div>') : '';
      return `<section class="card quiz ${pick === best ? 'done' : ''}"><h3><span class="stepn">${i + 1}</span> ${q.ask}</h3>
        <div class="nfbtns"><button class="btn nfbtn ${pick === 'row' ? (best === 'row' ? 'right' : 'wrongopt') : ''}" data-act="lay" data-q="${i}" data-l="row">Row store</button><button class="btn nfbtn ${pick === 'col' ? (best === 'col' ? 'right' : 'wrongopt') : ''}" data-act="lay" data-q="${i}" data-l="col">Column store</button></div>
        ${pick ? `<div class="laygrid"><div><div class="small muted">Row store: ${row.count} blocks read</div>${row.html}</div><div><div class="small muted">Column store: ${col.count} blocks read</div>${col.html}</div></div><div class="small muted"><i class="legend need"></i> data the query needs &nbsp; <span class="blk hit legendblk"></span> block read from disk</div>` : ''}${status}</section>`;
    }).join('');
    return `<section class="card"><h3>The table <span class="muted small">(40 cells; a block holds 8)</span></h3>${table}</section>${cards}`;
  }

  /* ---------------- shard ---------------- */
  function shardStats(L, k) {
    const counts = [0, 0, 0], where = L.orders.map((o) => k.node(o));
    where.forEach((n) => counts[n]++);
    const max = Math.max(...counts);
    return { counts, where, max, even: max <= 5, one: k.routes, ok: max <= 5 && k.routes };
  }
  function renderShard() {
    const L = S.level, st = S.st;
    const sel = st.shard;
    const keyBtns = L.keys.map((k) => `<button class="btn nfbtn ${sel === k.id ? (shardStats(L, k).ok ? 'right' : 'wrongopt') : ''}" data-act="shardkey" data-k="${k.id}">${esc(k.label)}</button>`).join('');
    let viz = '<div class="small muted">Choose a shard key to see where the 12 orders land.</div>';
    if (sel) {
      const k = L.keys.find((x) => x.id === sel), s = shardStats(L, k);
      const nodes = [0, 1, 2].map((n) => `<div class="shardnode ${s.counts[n] > 5 ? 'hot' : ''}"><div class="shardhead">Node ${n + 1} <b>${s.counts[n]}</b></div>
        <div class="shardchips">${L.orders.filter((o, i) => s.where[i] === n).map((o) => `<span class="ochip" title="Customer ${o[1]}, ${o[2]}, month ${o[3]}">O${o[0]}<small>C${o[1]}</small></span>`).join('')}</div></div>`).join('');
      viz = `<div class="small muted">Shard key: <b>${esc(k.label)}</b> (${esc(k.note)})</div><div class="shards">${nodes}</div>
        <div class="stepmsg ${s.even ? 'ok' : 'bad'}">${s.even ? '✓ Evenly spread.' : `✗ Hot spot: one node holds ${s.max} of 12 orders.`}</div>
        <div class="stepmsg ${s.one ? 'ok' : 'bad'}">${s.one ? '✓ "Orders of customer 3" goes to one node only.' : '✗ "Orders of customer 3" must be sent to <b>all 3 nodes</b> (scatter-gather), because the key doesn\'t say where a customer\'s rows live.'}</div>`;
    }
    return `<section class="card"><h3>Choose the shard key</h3><div class="nfbtns">${keyBtns}</div>${viz}
      <div class="small muted" style="margin-top:8px">Hover an order chip to see its customer, country and month. O = OrderID, C = CustomerID.</div></section>`;
  }

  /* ---------------- graph ---------------- */
  function renderGraph() {
    const L = S.level, st = S.st, g = L.graph;
    const step = L.steps[st.gi];
    const finished = st.gi >= L.steps.length;
    const edges = g.edges.map(([a, b]) => `<line x1="${g.pos[a][0]}" y1="${g.pos[a][1]}" x2="${g.pos[b][0]}" y2="${g.pos[b][1]}" class="gedge"/>`).join('');
    const nodes = Object.keys(g.pos).map((n) => `<g class="gnode ${S.sel.has(n) ? 'sel' : ''} ${n === 'Ana' ? 'me' : ''}" data-gn="${n}" transform="translate(${g.pos[n][0]},${g.pos[n][1]})"><circle r="26"/><text y="5">${n}</text>${g.jazz.includes(n) ? '<text class="gjazz" x="22" y="-18">♪</text>' : ''}</g>`).join('');
    const done = L.steps.slice(0, st.gi).map((s2) => `<div class="qdone">✓ ${s2.ask}</div>`).join('');
    let ctl = '';
    if (finished) ctl = '<div class="stepmsg ok"><b>All done!</b></div>';
    else if (step.type === 'set') ctl = `<div class="small muted">Selected: ${[...S.sel].join(', ') || '(none)'}</div><div class="row"><button class="btn primary sm" data-act="gcheck">Check my answer</button><button class="btn ghost sm" data-act="gclear">Clear</button></div>${S.gmsg ? `<div class="stepmsg bad">${esc(S.gmsg)}</div>` : ''}`;
    else ctl = `<div class="nfbtns">${[1, 2, 3, 4, 5].map((n) => `<button class="btn nfbtn" data-act="gnum" data-n="${n}">${n} hop${n > 1 ? 's' : ''}</button>`).join('')}</div>${S.gmsg ? `<div class="stepmsg bad">${esc(S.gmsg)}</div>` : ''}`;
    return `<section class="card"><h3>Question ${Math.min(st.gi + 1, L.steps.length)} of ${L.steps.length}</h3>${done}${finished ? '' : `<p class="qask">${step.ask}</p>`}
      <svg viewBox="0 0 590 240" class="gsvg">${edges}${nodes}</svg>${ctl}</section>`;
  }
  function bindGraph() {
    const svg = $('.gsvg');
    if (!svg) return;
    svg.addEventListener('click', (e) => {
      const n = e.target.closest('[data-gn]');
      const st = S.st, step = S.level.steps[st.gi];
      if (!n || !step || step.type !== 'set') return;
      const k = n.dataset.gn;
      if (S.sel.has(k)) S.sel.delete(k); else S.sel.add(k);
      S.gmsg = null; rerender();
    });
  }
  function graphAdvance(ok) {
    const L = S.level, st = S.st;
    if (ok) { st.gi++; S.sel = new Set(); S.gmsg = null; api.save(); rerender(); if (st.gi >= L.steps.length) finish(); }
    else { st.wrong++; api.save(); }
  }

  /* ---------------- key-value ---------------- */
  function renderKv() {
    const L = S.level, st = S.st;
    const task = L.tasks[st.ti], finished = st.ti >= L.tasks.length;
    const done = L.tasks.slice(0, st.ti).map((t) => `<div class="qdone">✓ ${t.ask}</div>`).join('');
    return `<section class="card"><h3>Task ${Math.min(st.ti + 1, L.tasks.length)} of ${L.tasks.length}</h3>${done}${finished ? '<div class="stepmsg ok"><b>All tasks done!</b></div>' : `<p class="qask">${task.ask}</p>`}
      <div class="kvterm" id="kvOut"></div>
      ${finished ? '' : '<div class="kvline"><span>&gt;</span><input id="kvInput" spellcheck="false" autocomplete="off" placeholder="e.g. SET greeting hello   (↑ for previous)"></div>'}
      <div class="small muted">The store starts empty for each level. Everything you type this session stays in it.</div></section>`;
  }
  function renderKvOut() {
    const out = $('#kvOut');
    if (!out) return;
    out.innerHTML = S.kv.hist.length ? S.kv.hist.map((h) => `<div class="kvcmd">&gt; ${esc(h.cmd)}</div><div class="kvres ${h.out.startsWith('(error)') ? 'err' : ''}">${esc(h.out)}</div>`).join('') : '<div class="muted small">Output appears here.</div>';
    out.scrollTop = out.scrollHeight;
  }
  function runKv() {
    const L = S.level, st = S.st, inp = $('#kvInput');
    if (!inp || !inp.value.trim()) return;
    const cmd = inp.value.trim();
    S.kv.h = undefined;
    S.kv.hist.push({ cmd, out: D.kvExec(S.kv.state, cmd) });
    inp.value = '';
    const task = L.tasks[st.ti];
    if (task && task.check(S.kv.state, S.kv.hist)) {
      st.ti++; api.save();
      api.toast('✓ Task complete', 'good');
      rerender();
      if (st.ti >= L.tasks.length) finish();
    } else renderKvOut();
  }

  /* ---------------- completion ---------------- */
  function finish() {
    const L = S.level, st = S.st;
    if (st.done) return;
    const pen = st.hints + st.wrong;
    st.done = true; st.stars = pen === 0 ? 3 : pen <= 2 ? 2 : 1; api.save();
    setTimeout(() => {
      const i = ERD.DBT_LEVELS.indexOf(L), next = ERD.DBT_LEVELS[i + 1];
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
      api.save(); rerender();
      if (L.questions.every((q, k) => (st.ans[k] || []).includes(q.correct))) finish();
      return;
    }
    if (act === 'lay') {
      const i = Number(b.dataset.q), pick = b.dataset.l, q = L.queries[i];
      const row = D.blocksTouched(L.layout.rows.length, L.layout.cols.length, L.layout.block, 'row', q.cells).blocks.size;
      const col = D.blocksTouched(L.layout.rows.length, L.layout.cols.length, L.layout.block, 'col', q.cells).blocks.size;
      const best = row < col ? 'row' : 'col';
      if (pick !== best) st.wrong++;
      st.pick[i] = pick; api.save(); rerender();
      if (L.queries.every((qq, k) => {
        const r2 = D.blocksTouched(L.layout.rows.length, L.layout.cols.length, L.layout.block, 'row', qq.cells).blocks.size;
        const c2 = D.blocksTouched(L.layout.rows.length, L.layout.cols.length, L.layout.block, 'col', qq.cells).blocks.size;
        return st.pick[k] === (r2 < c2 ? 'row' : 'col');
      })) finish();
      return;
    }
    if (act === 'shardkey') {
      const k = L.keys.find((x) => x.id === b.dataset.k), s = shardStats(L, k);
      st.shard = k.id;
      if (!s.ok) st.wrong++;
      api.save(); rerender();
      if (s.ok) finish();
      return;
    }
    if (act === 'gclear') { S.sel = new Set(); S.gmsg = null; rerender(); return; }
    if (act === 'gcheck') {
      const exp = L.steps[st.gi].answer(L.graph);
      const got = [...S.sel];
      const ok = got.length === exp.length && exp.every((x) => S.sel.has(x));
      if (!ok) {
        S.gmsg = got.length < exp.length ? 'Not yet. You are missing someone.' : got.length > exp.length ? 'Not quite. One or more of those shouldn\'t be selected.' : 'Right number, but not the right people.';
        graphAdvance(false); rerender();
      } else graphAdvance(true);
      return;
    }
    if (act === 'gnum') {
      const ok = Number(b.dataset.n) === L.steps[st.gi].answer(L.graph);
      if (!ok) { S.gmsg = 'Not that many. Trace the shortest route, one edge at a time.'; graphAdvance(false); rerender(); } else graphAdvance(true);
      return;
    }
    if (act === 'hint') {
      const text = L.hints[Math.min(st.hints, L.hints.length - 1)];
      st.hints++; api.save();
      $('#dbtHint').innerHTML = `<div class="hintbox">💡 ${esc(text)}${st.hints >= L.hints.length ? '' : ' <span class="muted small">(press Hint again for a bigger one)</span>'}</div>`;
      return;
    }
    if (act === 'reset') {
      api.confirmBox('Reset this level?', 'Your progress and stars for this level will be cleared.', 'Reset', () => {
        api.store.dbt[L.id] = undefined; ERD.DBT.open(L.id);
      });
    }
  }
})();
