/* ERD Quest — application shell: levels, palette, properties, live feedback, relational stage. */
(function () {
  const ERD = window.ERD;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = ERD.esc;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------------- storage ---------------- */
  const KEY = 'erdquest.v1';
  let store = { levels: {} };
  try { store = JSON.parse(localStorage.getItem(KEY)) || store; } catch (e) { /* private mode */ }
  if (!store.levels) store.levels = {};
  let saveTimer = null;
  const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } }, 250); };
  const lvl = (id) => (store.levels[id] = store.levels[id] || { diagram: { nodes: [], edges: [] }, rels: [], hints: 0, relHints: 0, solutionUsed: false, relAnswerUsed: false, erdDone: false, relDone: false, stars: 0, revealed: [], relRevealed: [] });

  /* ---------------- state ---------------- */
  const S = { levelId: null, level: null, sol: null, solDiagram: null, expected: null, tab: 'erd', relSub: 'build', lastDone: null, lastRelDone: null, erdRes: null, relRes: null };

  const SANDBOX = { id: 'sandbox', title: 'Free Build Sandbox', sandbox: true, concepts: ['Any scenario', 'Auto relational notation'],
    prompt: 'No scenario here. Model anything you like: your own tutorial scenario, a past-paper question or your group assignment.<br><br>Live checks still flag structural mistakes, and tab 2 converts your diagram into relational notation automatically.',
    tip: 'Paste a past-paper scenario into your notes and model it one sentence at a time.' };

  /* ---------------- editor ---------------- */
  const editor = new ERD.Editor($('#canvas'), {
    onChange: (d) => { if (!S.levelId) return; lvl(S.levelId).diagram = clone(d); save(); scheduleCheck(); },
    onSelect: () => renderProps(),
    onToast: (m, t) => toast(m, t),
  });
  let checkTimer = null;
  const scheduleCheck = () => { clearTimeout(checkTimer); checkTimer = setTimeout(runCheck, 120); };

  /* ---------------- toasts ---------------- */
  function toast(msg, type) {
    const t = document.createElement('div');
    t.className = `toast ${type || ''}`;
    t.innerHTML = msg;
    $('#toasts').appendChild(t);
    while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
    setTimeout(() => t.classList.add('out'), type === 'warn' ? 4200 : 2600);
    setTimeout(() => t.remove(), type === 'warn' ? 4700 : 3100);
  }

  /* ---------------- modal ---------------- */
  function modal(html, wide) {
    const m = $('#modal');
    m.innerHTML = `<div class="dialog ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><button class="close" data-close aria-label="Close">×</button>${html}</div>`;
    m.classList.remove('hidden');
    return m;
  }
  const closeModal = () => { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; };
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
  function confirmBox(title, text, okLabel, onOk) {
    const m = modal(`<h2>${title}</h2><p>${text}</p><div class="row end"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="okBtn">${okLabel}</button></div>`);
    $('#okBtn', m).onclick = () => { closeModal(); onOk(); };
  }

  /* ---------------- home ---------------- */
  function renderHome() {
    const cards = ERD.LEVELS.map((L, i) => {
      const st = store.levels[L.id] || {};
      const stars = [1, 2, 3].map((k) => `<span class="star ${st.stars >= k ? 'on' : ''}">★</span>`).join('');
      return `<button class="lvcard" data-level="${L.id}">
        <div class="lvnum">${i + 1}</div>
        <div class="lvbody"><h3>${esc(L.title)}</h3>
          <div class="chips">${L.concepts.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
          <div class="lvfoot"><span class="diff">${'●'.repeat(L.difficulty)}${'○'.repeat(4 - L.difficulty)}</span>
          <span class="stars">${stars}</span>
          <span class="stagebadge ${st.erdDone ? 'done' : ''}">ERD</span><span class="stagebadge ${st.relDone ? 'done' : ''}">Relational</span></div>
        </div></button>`;
    }).join('');
    $('#levelGrid').innerHTML = cards + `<button class="lvcard sandbox" data-level="sandbox"><div class="lvnum">∞</div><div class="lvbody"><h3>Free Build Sandbox</h3><div class="chips"><span class="chip">Your own scenario</span><span class="chip">Auto relational notation</span></div><div class="lvfoot"><span class="muted">No marking, just structure checks</span></div></div></button>`;
    const total = ERD.LEVELS.reduce((s, L) => s + ((store.levels[L.id] || {}).stars || 0), 0);
    $('#homeStars').textContent = `${total} / ${ERD.LEVELS.length * 3} ★`;
    const sum = (...r) => r.reduce((x, y) => ({ got: x.got + y.got, max: x.max + y.max }), { got: 0, max: 0 });
    const show = (id, r) => { $(id).textContent = `${r.got} / ${r.max} ★`; };
    show('#normStars', sum(ERD.Norm.renderHome($('#normGrid')), ERD.DBT.renderHome($('#normQ'), 'norm')));
    show('#raStars', sum(ERD.RA.renderHome($('#raGrid')), ERD.DBT.renderHome($('#raQ'), 'ra')));
    show('#sqlStars', ERD.SQLX.renderHome($('#sqlGrid')));
    show('#semiStars', sum(ERD.Semi.renderHome($('#semiGrid')), ERD.DBT.renderHome($('#altQ'), 'alt')));
    ERD.EXAM.renderHome($('#examGrid'));
  }
  $('#examGrid').addEventListener('click', (e) => { if (e.target.closest('[data-exam]')) ERD.EXAM.open(); });
  ['#normQ', '#raQ', '#altQ'].forEach((id) => $(id).addEventListener('click', (e) => { const c = e.target.closest('[data-dbt]'); if (c) ERD.DBT.open(c.dataset.dbt); }));
  $('#sqlGrid').addEventListener('click', (e) => { const c = e.target.closest('[data-sql]'); if (c) ERD.SQLX.open(c.dataset.sql); });
  $('#semiGrid').addEventListener('click', (e) => { const c = e.target.closest('[data-semi]'); if (c) ERD.Semi.open(c.dataset.semi); });
  $('#raGrid').addEventListener('click', (e) => { const c = e.target.closest('[data-ra]'); if (c) ERD.RA.open(c.dataset.ra); });
  $('#levelGrid').addEventListener('click', (e) => { const c = e.target.closest('[data-level]'); if (c) openLevel(c.dataset.level); });
  $('#normGrid').addEventListener('click', (e) => { const c = e.target.closest('[data-norm]'); if (c) ERD.Norm.open(c.dataset.norm); });

  function showScreen(name) {
    $('#home').classList.toggle('hidden', name !== 'home');
    $('#game').classList.toggle('hidden', name !== 'game');
    $('#norm').classList.toggle('hidden', name !== 'norm');
    $('#ra').classList.toggle('hidden', name !== 'ra');
    $('#semi').classList.toggle('hidden', name !== 'semi');
    $('#dbt').classList.toggle('hidden', name !== 'dbt');
    $('#sqlpage').classList.toggle('hidden', name !== 'sqlpage');
    $('#exam').classList.toggle('hidden', name !== 'exam');
    document.body.dataset.screen = name;
    if (name === 'home') { S.levelId = null; renderHome(); }
  }
  $('#homeBtn').onclick = () => showScreen('home');

  /* ---------------- open level ---------------- */
  function openLevel(id) {
    const L = id === 'sandbox' ? SANDBOX : ERD.LEVELS.find((x) => x.id === id);
    S.levelId = id; S.level = L;
    S.solDiagram = L.sandbox ? null : ERD.buildDiagram(L);
    S.sol = S.solDiagram ? ERD.parse(S.solDiagram) : null;
    S.expected = S.sol ? ERD.toRelational(S.sol) : null;
    S.lastDone = null; S.lastRelDone = null;
    const st = lvl(id);
    showScreen('game');
    $('#levelTitle').textContent = L.title;
    const idx = ERD.LEVELS.indexOf(L);
    $('#levelNum').textContent = L.sandbox ? 'Sandbox' : `Level ${idx + 1}`;
    $('#prompt').innerHTML = L.prompt.split('\n').map((p) => `<p>${p}</p>`).join('');
    $('#tip').innerHTML = `<b>Ms. Allen's tip:</b> ${L.tip}`;
    $('#hintBtn').classList.toggle('hidden', !!L.sandbox);
    $('#solBtn').classList.toggle('hidden', !!L.sandbox);
    $('.side').scrollTop = 0;
    setTab('erd');
    requestAnimationFrame(() => { editor.load(st.diagram); S.lastDone = null; runCheck(); });
  }

  /* ---------------- tabs ---------------- */
  function setTab(t) {
    S.tab = t;
    $$('.tabs [data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
    $('#erdPane').classList.toggle('hidden', t !== 'erd');
    $('#relPane').classList.toggle('hidden', t !== 'rel');
    $('#sqlPane').classList.toggle('hidden', t !== 'sql');
    $('#palette').classList.toggle('dim', t !== 'erd');
    renderProps();
    if (t === 'erd') runCheck(); else if (t === 'rel') renderRel(); else renderSql();
  }
  $$('.tabs [data-tab]').forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));

  /* ---------------- palette drag & drop ---------------- */
  const PALETTE = {
    entity: { kind: 'entity' }, weak: { kind: 'entity', weak: true },
    attribute: { kind: 'attribute' }, key: { kind: 'attribute', key: true }, multi: { kind: 'attribute', multi: true }, derived: { kind: 'attribute', derived: true },
    relationship: { kind: 'relationship' }, identifying: { kind: 'relationship', identifying: true }, isa: { kind: 'isa' }, aggregate: { kind: 'aggregate' },
  };
  let palDrag = null;
  $('#palette').addEventListener('pointerdown', (e) => {
    const item = e.target.closest('[data-pal]');
    if (!item || S.tab !== 'erd') return;
    e.preventDefault();
    editor.hideRename(true);
    const ghost = item.querySelector('svg').cloneNode(true);
    ghost.classList.add('palghost');
    document.body.appendChild(ghost);
    palDrag = { type: item.dataset.pal, ghost, sx: e.clientX, sy: e.clientY, moved: false };
    moveGhost(e);
  });
  function moveGhost(e) { if (!palDrag) return; palDrag.ghost.style.left = `${e.clientX}px`; palDrag.ghost.style.top = `${e.clientY}px`; }
  window.addEventListener('pointermove', (e) => {
    if (!palDrag) return;
    if (Math.hypot(e.clientX - palDrag.sx, e.clientY - palDrag.sy) > 5) palDrag.moved = true;
    moveGhost(e);
    $('#canvasWrap').classList.toggle('droptarget', isOverCanvas(e));
  });
  window.addEventListener('pointerup', (e) => {
    if (!palDrag) return;
    const d = palDrag; palDrag = null;
    d.ghost.remove();
    $('#canvasWrap').classList.remove('droptarget');
    const spec = clone(PALETTE[d.type]);
    const kind = spec.kind; delete spec.kind;
    if (kind === 'aggregate') {
      if (d.moved && isOverCanvas(e)) {
        const over = document.elementFromPoint(e.clientX, e.clientY);
        const g = over && over.closest && over.closest('[data-node]');
        const n = g && editor.node(g.dataset.node);
        if (n && n.kind === 'relationship') editor.addAggregate(n.id);
        else toast('Drop the aggregate right onto the relationship (diamond) you want to wrap.', 'warn');
      } else if (!d.moved) {
        const sel = editor.sel && editor.sel.type === 'node' && editor.node(editor.sel.id);
        if (sel && sel.kind === 'relationship') editor.addAggregate(sel.id);
        else toast('Drag the aggregate onto a relationship diamond, or select a diamond first and then click Aggregate.', 'info');
      }
      return;
    }
    if (d.moved && isOverCanvas(e)) { const p = editor.toWorld(e.clientX, e.clientY); editor.addNode(kind, spec, p.x, p.y); }
    else if (!d.moved) { const c = editor.center(); editor.addNode(kind, spec, c.x + (Math.random() - 0.5) * 120, c.y + (Math.random() - 0.5) * 80); }
  });
  const isOverCanvas = (e) => { const r = $('#canvasWrap').getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };

  $('#markToggle').onchange = (e) => { editor.showMarks = e.target.checked; editor.render(); };
  $('#cardToggle').onchange = (e) => { editor.showCardLabels = e.target.checked; editor.render(); };
  $('#zoomIn').onclick = () => editor.zoomBy(1.2);
  $('#zoomOut').onclick = () => editor.zoomBy(1 / 1.2);
  $('#zoomFit').onclick = () => editor.fit();
  $('#undoBtn').onclick = () => editor.undo();
  $('#redoBtn').onclick = () => editor.redo();

  /* ---------------- keyboard ---------------- */
  document.addEventListener('keydown', (e) => {
    if (document.body.dataset.screen !== 'game' || S.tab !== 'erd') return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag)) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && editor.hasSelection()) { e.preventDefault(); editor.deleteSelection(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? editor.redo() : editor.undo(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); editor.redo(); }
    else if (e.key === 'F2' && editor.sel && editor.sel.type === 'node') { e.preventDefault(); editor.rename(editor.sel.id); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); editor.selectMany(editor.data.nodes.filter((n) => n.kind !== 'aggregate').map((n) => n.id)); }
    else if (e.key === 'Escape') editor.select(null);
  });

  /* ---------------- properties panel ---------------- */
  function seg(name, value, options) {
    return `<div class="seg" data-seg="${name}">${options.map(([v, l]) => `<button class="${String(value) === String(v) ? 'on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`;
  }
  function sentence(rel, ends, nodes) {
    if (ends.length !== 2) return '';
    const nm = (x) => esc((nodes.get(x.entityId) || {}).name || '?') + (x.role ? ` <i>(${esc(x.role)})</i>` : '');
    const one = (a, b) => `Each <b>${nm(a)}</b> <u>${a.total ? 'must' : 'may'}</u> take part in “${esc(rel.name)}” with <u>${b.card === 'one' ? 'at most one' : 'many'}</u> <b>${nm(b)}</b>.`;
    return `<div class="reading"><div class="small muted">Read it both ways:</div><p>${one(ends[0], ends[1])}</p><p>${one(ends[1], ends[0])}</p></div>`;
  }
  function endControls(e, entName) {
    return `<div class="endbox" data-edge="${e.id}">
      <div class="endtitle">At <b>${esc(entName)}</b>'s end</div>
      <label class="lbl">Cardinality</label>${seg('card', e.card || 'many', [['one', '→ One (arrow)'], ['many', 'Many (no arrow)']])}
      <label class="lbl">Participation of ${esc(entName)}</label>${seg('total', !!e.total, [[false, 'Partial (single)'], [true, 'Total (double)']])}
      <label class="lbl">Role name <span class="muted">(unary only)</span></label><input class="inp" data-field="role" value="${esc(e.role || '')}" placeholder="e.g. supervisor">
    </div>`;
  }
  function renderProps() {
    const box = $('#props');
    if (S.tab !== 'erd') { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    const sel = editor.sel;
    const d = editor.data;
    const raw = new Map(d.nodes.map((n) => [n.id, n]));
    const nodes = new Map(d.nodes.map((n) => [n.id, n.kind === 'aggregate' ? { ...n, name: n.name || (raw.get(n.rel) || {}).name || 'Aggregate' } : n]));
    const entLike = (x) => x && (x.kind === 'entity' || x.kind === 'aggregate');
    if (!sel) {
      box.innerHTML = `<h3>How to build</h3><ul class="howto">
        <li><b>Drag</b> a shape from the left onto the canvas, or click it to drop it in the middle.</li>
        <li><b>Link</b> shapes by dragging the <span class="plus">+</span> handle (or Shift-drag) onto another shape.</li>
        <li><b>Double-click</b> to rename. <b>Click</b> a shape or line to edit it here.</li>
        <li><kbd>Delete</kbd> removes, <kbd>Ctrl Z</kbd> undoes. Drag the background to pan, scroll to zoom.</li></ul>`;
      return;
    }
    if (sel.type === 'node') {
      const n = nodes.get(sel.id);
      if (!n) { box.innerHTML = ''; return; }
      let html = `<h3>${{ entity: n.weak ? 'Weak entity' : 'Entity', relationship: n.identifying ? 'Identifying relationship' : 'Relationship', attribute: 'Attribute', isa: 'Specialisation (ISA)', aggregate: 'Aggregate' }[n.kind]}</h3>`;
      if (n.kind === 'aggregate') {
        const outer = d.edges.filter((e) => e.a === n.id || e.b === n.id).map((e) => nodes.get(e.a === n.id ? e.b : e.a)).filter(Boolean);
        html += `<p class="small">Wraps the <b>${esc((raw.get(n.rel) || {}).name || '?')}</b> relationship and the entities it links, so the whole relationship can take part in another relationship.</p>
          <p class="small muted">${outer.length ? `Linked to: ${outer.map((x) => esc(x.name)).join(', ')}. Click the link to set cardinality and participation.` : 'Now drag the <span class="plus">+</span> handle from an outer relationship (diamond) onto this box.'}</p>
          <p class="small muted">Drag the box to move everything inside it.</p>`;
      }
      if (n.kind !== 'isa' && n.kind !== 'aggregate') html += `<label class="lbl">Name</label><input class="inp" data-field="name" value="${esc(n.name)}">`;
      if (n.kind === 'entity') {
        html += `<label class="check"><input type="checkbox" data-flag="weak" ${n.weak ? 'checked' : ''}> Weak entity <span class="muted">(double rectangle, no full key of its own)</span></label>`;
      }
      if (n.kind === 'attribute') {
        html += `<div class="flags">
          <label class="check"><input type="checkbox" data-flag="key" ${n.key ? 'checked' : ''}> Key <span class="muted">(solid underline)</span></label>
          <label class="check"><input type="checkbox" data-flag="partial" ${n.partial ? 'checked' : ''}> Partial key / discriminator <span class="muted">(dashed underline)</span></label>
          <label class="check"><input type="checkbox" data-flag="multi" ${n.multi ? 'checked' : ''}> Multivalued <span class="muted">(double oval)</span></label>
          <label class="check"><input type="checkbox" data-flag="derived" ${n.derived ? 'checked' : ''}> Derived <span class="muted">(dashed oval)</span></label></div>
          <p class="small muted">Composite? Link sub-attributes (e.g. firstName, lastName) to this oval.</p>`;
      }
      if (n.kind === 'relationship') {
        html += `<label class="check"><input type="checkbox" data-flag="identifying" ${n.identifying ? 'checked' : ''}> Identifying <span class="muted">(double diamond, owns a weak entity)</span></label>`;
        const wrapped = d.nodes.find((x) => x.kind === 'aggregate' && x.rel === n.id);
        html += wrapped ? `<p class="small muted">This relationship is wrapped in an aggregate.</p>` : `<button class="btn ghost xs" data-wrap>Wrap in aggregate</button>`;
        const ends = d.edges.filter((e) => (e.a === n.id || e.b === n.id) && entLike(nodes.get(e.a === n.id ? e.b : e.a)));
        const model = ends.map((e) => ({ entityId: e.a === n.id ? e.b : e.a, card: e.card, total: e.total, role: e.role }));
        html += sentence(n, model, nodes);
        html += ends.map((e) => endControls(e, nodes.get(e.a === n.id ? e.b : e.a).name)).join('');
        if (!ends.length) html += `<p class="small muted">Link this diamond to two entities with the <span class="plus">+</span> handle.</p>`;
      }
      if (n.kind === 'isa') {
        const linked = d.edges.filter((e) => e.a === n.id || e.b === n.id).map((e) => nodes.get(e.a === n.id ? e.b : e.a)).filter((x) => x && x.kind === 'entity');
        html += `<label class="lbl">Supertype (general entity)</label><select class="inp" data-field="supertype"><option value="">Choose…</option>${linked.map((x) => `<option value="${x.id}" ${n.supertype === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
          <label class="lbl">Constraint</label>${seg('disjoint', !!n.disjoint, [[true, 'Disjoint'], [false, 'Overlapping']])}
          <label class="lbl">Completeness</label>${seg('isatotal', !!n.total, [[false, 'Partial (single)'], [true, 'Total (double)']])}
          <p class="small muted">Link the triangle to the supertype and to each subtype.</p>`;
      }
      html += `<div class="row end"><button class="btn danger sm" data-del>Delete</button></div>`;
      box.innerHTML = html;
    } else {
      const e = d.edges.find((x) => x.id === sel.id);
      if (!e) { box.innerHTML = ''; return; }
      const a = nodes.get(e.a), b = nodes.get(e.b);
      const ent = entLike(a) ? a : entLike(b) ? b : null;
      const rel = a.kind === 'relationship' ? a : b.kind === 'relationship' ? b : null;
      let html = `<h3>Link</h3><p class="small">${esc(a.name)} — ${esc(b.name)}</p>`;
      if (ent && rel) {
        html += endControls(e, ent.name);
        const ends = d.edges.filter((x) => (x.a === rel.id || x.b === rel.id) && entLike(nodes.get(x.a === rel.id ? x.b : x.a)))
          .map((x) => ({ entityId: x.a === rel.id ? x.b : x.a, card: x.card, total: x.total, role: x.role }));
        html += sentence(rel, ends, nodes);
      }
      html += `<div class="row end"><button class="btn danger sm" data-del>Delete link</button></div>`;
      box.innerHTML = html;
    }
  }
  $('#props').addEventListener('change', (e) => {
    const sel = editor.sel;
    if (!sel) return;
    const t = e.target;
    if (t.dataset.flag) editor.update('node', sel.id, { [t.dataset.flag]: t.checked });
    else if (t.dataset.field === 'name') editor.update('node', sel.id, { name: t.value.trim() });
    else if (t.dataset.field === 'supertype') editor.update('node', sel.id, { supertype: t.value || null });
    else if (t.dataset.field === 'role') { const eb = t.closest('[data-edge]'); editor.update('edge', eb.dataset.edge, { role: t.value.trim() }); }
    renderProps();
  });
  $('#props').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input.inp')) e.target.blur(); });
  $('#props').addEventListener('click', (e) => {
    const sel = editor.sel;
    if (!sel) return;
    if (e.target.closest('[data-del]')) { editor.deleteSelection(); return; }
    if (e.target.closest('[data-wrap]')) { editor.addAggregate(sel.id); return; }
    const btn = e.target.closest('[data-seg] button');
    if (!btn) return;
    const segName = btn.parentElement.dataset.seg;
    const v = btn.dataset.v;
    const eb = btn.closest('[data-edge]');
    if (segName === 'card') editor.update('edge', eb.dataset.edge, { card: v });
    if (segName === 'total') editor.update('edge', eb.dataset.edge, { total: v === 'true' });
    if (segName === 'disjoint') editor.update('node', sel.id, { disjoint: v === 'true' });
    if (segName === 'isatotal') editor.update('node', sel.id, { total: v === 'true' });
    renderProps();
  });

  /* ---------------- ERD feedback ---------------- */
  const CAT_ORDER = ['Entities', 'Attributes', 'Keys', 'Attribute types', 'Relationships', 'Cardinality', 'Participation', 'Specialisation', 'Aggregation', 'Relations', 'Primary keys', 'Foreign keys'];
  function runCheck() {
    if (!S.levelId || S.tab !== 'erd') return;
    const stu = ERD.parse(editor.data);
    const res = ERD.checkERD(stu, S.sol);
    S.erdRes = res;
    editor.setMarks({ ok: res.ok, bad: res.bad, okEdges: res.okEdges, badEdges: res.badEdges });
    const st = lvl(S.levelId);
    // toasts for newly completed checkpoints
    const doneSet = new Set(res.cps.filter((c) => c.done).map((c) => c.label));
    if (S.lastDone) {
      const fresh = [...doneSet].filter((l) => !S.lastDone.has(l));
      if (fresh.length && fresh.length <= 3) fresh.forEach((l) => toast(`✓ ${esc(l)}`, 'good'));
      else if (fresh.length > 3) toast(`✓ ${fresh.length} checkpoints completed`, 'good');
    }
    S.lastDone = doneSet;
    renderFeedback(res, 'erd');
    setProgress(res);
    $('#emptyHint').classList.toggle('hidden', editor.data.nodes.length > 0);
    if (res.complete && !st.erdDone) {
      st.erdDone = true;
      st.stars = st.solutionUsed ? 1 : st.hints === 0 ? 3 : st.hints <= 2 ? 2 : 1;
      save();
      setTimeout(() => celebrate('erd'), 400);
    }
  }
  function setProgress(res) {
    const pct = Math.round((res.progress || 0) * 100);
    if (S.level && S.level.sandbox && S.tab === 'erd') {
      $('#progBar').style.width = '0%';
      $('#progText').textContent = res.issues.filter((i) => i.sev === 'err').length ? 'Fix the structure errors' : 'Free build';
      return;
    }
    $('#progBar').style.width = `${pct}%`;
    $('#progBar').classList.toggle('full', !!res.complete);
    $('#progText').textContent = `${S.tab === 'erd' ? 'ERD' : 'Relational'} ${pct}%`;
  }
  function renderFeedback(res, mode) {
    const st = lvl(S.levelId);
    const cats = new Map();
    res.cps.forEach((c) => { const x = cats.get(c.cat) || { d: 0, t: 0 }; x.t++; if (c.done) x.d++; cats.set(c.cat, x); });
    const catHtml = [...cats].sort((a, b) => CAT_ORDER.indexOf(a[0]) - CAT_ORDER.indexOf(b[0]))
      .map(([k, v]) => `<div class="cat ${v.d === v.t ? 'full' : ''}"><span>${k}</span><b>${v.d}/${v.t}</b><i style="width:${(v.d / v.t) * 100}%"></i></div>`).join('');
    const order = { err: 0, warn: 1, info: 2 };
    const issues = res.issues.slice().sort((a, b) => order[a.sev] - order[b.sev]);
    const icon = { err: '✕', warn: '!', info: 'i' };
    const issueHtml = issues.slice(0, 12).map((i, k) => `<li class="issue ${i.sev}" data-issue="${k}"><span class="ic">${icon[i.sev]}</span><span>${esc(i.text)}</span></li>`).join('');
    const revealedKey = mode === 'erd' ? 'revealed' : 'relRevealed';
    const pending = res.cps.filter((c) => !c.done);
    const shownHints = (st[revealedKey] || []).filter((l) => pending.some((c) => c.label === l)).map((l) => pending.find((c) => c.label === l));
    const isSandbox = S.level.sandbox && mode === 'erd';
    let html = `<h3>Live feedback</h3>`;
    if (isSandbox) html += `<p class="small muted">Sandbox mode checks structure only (links, keys, owners).</p>`;
    else if (res.complete) html += `<div class="win">🎉 ${mode === 'erd' ? 'ERD complete!' : 'Relational notation complete!'}</div>`;
    else html += `<div class="cats">${catHtml}</div>`;
    if (issueHtml) html += `<ul class="issues">${issueHtml}</ul>${issues.length > 12 ? `<p class="small muted">+${issues.length - 12} more…</p>` : ''}`;
    else if (!res.complete && !isSandbox) html += `<p class="small muted ok-msg">No mistakes so far. Keep going! ${pending.length} checkpoint${pending.length === 1 ? '' : 's'} left.</p>`;
    else if (isSandbox) html += `<p class="small ok-msg">✓ No structural problems.</p>`;
    if (shownHints.length) html += `<div class="hints"><h4>Hints</h4>${shownHints.map((c) => `<div class="hint">💡 ${esc(c.hint)}</div>`).join('')}</div>`;
    const doneList = res.cps.filter((c) => c.done);
    if (doneList.length && !isSandbox) html += `<details class="donelist"><summary>✓ ${doneList.length} completed</summary><ul>${doneList.map((c) => `<li>${esc(c.label)}</li>`).join('')}</ul></details>`;
    const fb = $('#feedback');
    fb.innerHTML = html;
    fb._issues = issues;
  }
  $('#feedback').addEventListener('click', (e) => {
    const li = e.target.closest('[data-issue]');
    if (!li) return;
    const i = $('#feedback')._issues[+li.dataset.issue];
    if (S.tab === 'erd' && i.nodes && i.nodes[0]) {
      if (i.edges && i.edges[0]) editor.select('edge', i.edges[0]); else editor.select('node', i.nodes[0]);
      const g = $(`[data-node="${i.nodes[0]}"]`);
      if (g) { g.classList.add('flash'); setTimeout(() => g.classList.remove('flash'), 1200); }
    }
    if (S.tab === 'rel' && i.rel) {
      const card = $(`.relcard[data-rel="${i.rel}"]`);
      if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.classList.add('flash'); setTimeout(() => card.classList.remove('flash'), 1200); }
    }
  });

  /* ---------------- hints & solution ---------------- */
  $('#hintBtn').onclick = () => {
    if (!S.levelId || S.level.sandbox) return;
    const st = lvl(S.levelId);
    const res = S.tab === 'erd' ? S.erdRes : S.relRes;
    if (!res) return;
    const key = S.tab === 'erd' ? 'revealed' : 'relRevealed';
    st[key] = st[key] || [];
    const next = res.cps.find((c) => !c.done && !st[key].includes(c.label));
    if (!next) { toast(res.complete ? 'Nothing left to hint, you are done!' : 'All hints for the remaining checkpoints are already showing.', 'info'); return; }
    st[key].push(next.label);
    if (S.tab === 'erd') st.hints++; else st.relHints = (st.relHints || 0) + 1;
    save();
    toast('💡 Hint added to the feedback panel', 'info');
    S.tab === 'erd' ? runCheck() : renderRel();
  };
  $('#solBtn').onclick = () => {
    if (!S.levelId || S.level.sandbox) return;
    if (S.tab === 'erd') {
      confirmBox('Show the model answer?', 'This replaces your diagram with a model answer (you can undo with Ctrl Z). This level will then be capped at 1 star.', 'Show answer', () => {
        const st = lvl(S.levelId);
        st.solutionUsed = true;
        editor.snapshot();
        editor.d = clone(S.solDiagram);
        editor.sel = null;
        editor.changed();
        editor.fit();
        renderProps();
      });
    } else {
      confirmBox('Show the relational answer key?', 'You will see the expected relational notation for this scenario.', 'Show answer key', () => {
        lvl(S.levelId).relAnswerUsed = true; save();
        S.relSub = 'answer'; renderRel();
      });
    }
  };
  $('#resetBtn').onclick = () => {
    if (!S.levelId) return;
    confirmBox('Start this level over?', S.tab === 'erd' ? 'Your diagram for this level will be cleared.' : 'Your relational notation for this level will be cleared.', 'Clear it', () => {
      const st = lvl(S.levelId);
      if (S.tab === 'erd') { st.diagram = { nodes: [], edges: [] }; st.revealed = []; editor.snapshot(); editor.d = { nodes: [], edges: [] }; editor.sel = null; editor.changed(); renderProps(); }
      else { st.rels = []; st.relRevealed = []; save(); renderRel(); }
    });
  };
  $('#helpBtn').onclick = showHelp;

  /* ---------------- celebration ---------------- */
  function confetti() {
    const box = document.createElement('div');
    box.className = 'confetti';
    const colors = ['#f2b705', '#2a9d8f', '#e76f51', '#3a86ff', '#8338ec', '#06d6a0'];
    for (let i = 0; i < 90; i++) {
      const s = document.createElement('i');
      s.style.left = `${Math.random() * 100}%`;
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = `${Math.random() * 0.6}s`;
      s.style.animationDuration = `${1.8 + Math.random() * 1.4}s`;
      s.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 3800);
  }
  function celebrate(stage) {
    const st = lvl(S.levelId);
    const idx = ERD.LEVELS.findIndex((x) => x.id === S.levelId);
    const next = ERD.LEVELS[idx + 1];
    confetti();
    if (stage === 'erd') {
      const stars = [1, 2, 3].map((k) => `<span class="star big ${st.stars >= k ? 'on' : ''}">★</span>`).join('');
      const m = modal(`<div class="center"><div class="starsrow">${stars}</div><h2>ERD complete!</h2>
        <p>${st.solutionUsed ? 'You used the model answer. Try the level again from scratch for more stars!' : st.hints ? `Finished with ${st.hints} hint${st.hints > 1 ? 's' : ''}.` : 'No hints needed. Excellent modelling!'}</p>
        <p>Stage 2: turn your ERD into <b>relational notation</b>.</p>
        <div class="row center"><button class="btn ghost" data-close>Keep looking</button><button class="btn primary" id="goRel">Write the relational notation →</button></div></div>`);
      $('#goRel', m).onclick = () => { closeModal(); setTab('rel'); };
    } else {
      const m = modal(`<div class="center"><h2>Relational notation complete! 🎓</h2><p>You mapped every entity, relationship and key correctly${st.relAnswerUsed ? ' (with the answer key)' : ''}.</p>
        <div class="row center"><button class="btn ghost" data-close>Stay here</button>${next ? `<button class="btn primary" id="goNext">Next level: ${esc(next.title)} →</button>` : `<button class="btn primary" id="goHome">Back to levels</button>`}</div></div>`);
      if ($('#goNext', m)) $('#goNext', m).onclick = () => { closeModal(); openLevel(next.id); };
      if ($('#goHome', m)) $('#goHome', m).onclick = () => { closeModal(); showScreen('home'); };
    }
  }

  /* ---------------- relational stage ---------------- */
  const savedDiagram = () => lvl(S.levelId).diagram;
  function expectedRel() { return S.expected || ERD.toRelational(ERD.parse(savedDiagram())); }
  function renderRel() {
    if (!S.levelId) return;
    const st = lvl(S.levelId);
    $$('#relSubtabs [data-sub]').forEach((b) => {
      b.classList.toggle('active', b.dataset.sub === S.relSub);
      if (b.dataset.sub === 'answer') b.classList.toggle('hidden', !!S.level.sandbox || !st.relAnswerUsed);
    });
    const body = $('#relBody');
    if (S.relSub === 'view') {
      const mine = ERD.toRelational(ERD.parse(savedDiagram()));
      body.innerHTML = `<div class="relintro"><p>This is <b>your current ERD</b>, converted automatically using the mapping rules from the lectures. Change the ERD and this updates. Use it to see <i>why</i> each relation exists.</p></div>
        ${mine.relations.length ? mine.relations.map((r) => `<div class="viewrel">${ERD.renderRelationHTML(r)}<div class="why">${esc(r.why)}</div></div>`).join('') : '<p class="muted">Your ERD is empty. Build something in tab 1 first.</p>'}
        ${mine.notes.length ? `<div class="notes">${mine.notes.map((n) => `<p>ℹ ${esc(n)}</p>`).join('')}</div>` : ''}
        <div class="legendline"><span class="pk">primary key</span> <span class="fk">foreign key</span> <span class="pk fk">both</span></div>
        <div class="row"><button class="btn ghost sm" id="copyRel">Copy as text</button></div>`;
      $('#copyRel').onclick = () => {
        const txt = mine.relations.map((r) => `${r.name} (${r.attrs.map((a) => (a.pk ? '_' + a.name + '_' : a.name) + (a.fk ? '*' : '')).join(', ')})\n${r.fks.map((f) => `    Foreign Key ${f.attrs.join(', ')} references ${f.ref}`).join('\n')}`).join('\n') + '\n\n(_x_ = primary key, x* = foreign key)';
        navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast('Copied to clipboard', 'good'), () => toast('Could not copy', 'warn'));
      };
      relFeedback();
      return;
    }
    if (S.relSub === 'answer') {
      const ex = expectedRel();
      body.innerHTML = `<div class="relintro"><p>Model answer for this scenario. Compare it with yours, then switch back to <b>Build it yourself</b>.</p></div>${ex.relations.map((r) => `<div class="viewrel">${ERD.renderRelationHTML(r)}<div class="why">${esc(r.why)}</div></div>`).join('')}`;
      relFeedback();
      return;
    }
    // build mode
    const rels = st.rels;
    body.innerHTML = `<div class="relintro"><p>Write the relational notation for ${S.level.sandbox ? 'your ERD' : 'the scenario'}. Add a relation, list its attributes, tick <b>PK</b> for the primary key (solid underline) and <b>FK</b> for foreign keys (dashed underline).</p>
      <div class="row"><button class="btn primary sm" id="addRel">+ Add relation</button><button class="btn ghost sm" id="seedRel" title="Creates an empty relation for every entity in your ERD">+ One per entity in my ERD</button></div></div>
      <div class="relcards">${rels.map(relCard).join('')}</div>
      <div class="preview"><h4>Your notation</h4><div id="relPreview"></div></div>`;
    $('#addRel').onclick = () => { st.rels.push({ id: ERD.uid(), name: '', attrs: [{ id: ERD.uid(), name: '', pk: false, fk: false, ref: '' }] }); save(); renderRel(); const ins = $$('.relname'); ins[ins.length - 1].focus(); };
    $('#seedRel').onclick = () => {
      const ents = savedDiagram().nodes.filter((n) => n.kind === 'entity' && n.name.trim());
      let added = 0;
      ents.forEach((n) => { if (!st.rels.some((r) => ERD.entityKey(r.name) === ERD.entityKey(n.name))) { st.rels.push({ id: ERD.uid(), name: n.name, attrs: [{ id: ERD.uid(), name: '', pk: false, fk: false, ref: '' }] }); added++; } });
      save(); renderRel();
      toast(added ? `Added ${added} relation${added > 1 ? 's' : ''}. Now fill in the attributes.` : 'Every entity already has a relation.', 'info');
    };
    updateRelPreview();
    relFeedback();
  }
  function relCard(r) {
    const st = lvl(S.levelId);
    const status = S.relRes && S.relRes.status.get(r.id);
    const opts = (a) => `<option value="">references…</option>${st.rels.filter((x) => x.id !== r.id || true).map((x) => `<option value="${x.id}" ${a.ref === x.id ? 'selected' : ''}>${esc(x.name || '(unnamed)')}</option>`).join('')}`;
    return `<div class="relcard ${status || ''}" data-rel="${r.id}">
      <div class="relhead"><input class="relname" data-rf="name" value="${esc(r.name)}" placeholder="Relation name (e.g. Student)"><button class="iconbtn" data-act="delrel" title="Delete relation">🗑</button></div>
      <div class="attrrows">${r.attrs.map((a) => `<div class="attrrow" data-attr="${a.id}">
        <input class="attrname" data-af="name" value="${esc(a.name)}" placeholder="attribute">
        <label class="tog ${a.pk ? 'on' : ''}" title="Primary key"><input type="checkbox" data-af="pk" ${a.pk ? 'checked' : ''}>PK</label>
        <label class="tog fk ${a.fk ? 'on' : ''}" title="Foreign key"><input type="checkbox" data-af="fk" ${a.fk ? 'checked' : ''}>FK</label>
        <select data-af="ref" class="${a.fk ? '' : 'hidden'}">${opts(a)}</select>
        <button class="iconbtn" data-act="delattr" title="Remove attribute">×</button></div>`).join('')}</div>
      <button class="btn ghost xs" data-act="addattr">+ attribute</button>
    </div>`;
  }
  const relById = (id) => lvl(S.levelId).rels.find((r) => r.id === id);
  $('#relBody').addEventListener('input', (e) => {
    const card = e.target.closest('[data-rel]');
    if (!card) return;
    const r = relById(card.dataset.rel);
    if (e.target.dataset.rf === 'name') r.name = e.target.value;
    const row = e.target.closest('[data-attr]');
    if (row && e.target.dataset.af === 'name') r.attrs.find((a) => a.id === row.dataset.attr).name = e.target.value;
    save(); updateRelPreview(); relFeedback();
  });
  $('#relBody').addEventListener('change', (e) => {
    const card = e.target.closest('[data-rel]');
    if (!card) return;
    const r = relById(card.dataset.rel);
    const row = e.target.closest('[data-attr]');
    const af = e.target.dataset.af;
    if (row && (af === 'pk' || af === 'fk' || af === 'ref')) {
      const a = r.attrs.find((x) => x.id === row.dataset.attr);
      if (af === 'ref') a.ref = e.target.value; else a[af] = e.target.checked;
      save(); renderRel(); return;
    }
    if (e.target.dataset.rf === 'name') { save(); renderRel(); }
  });
  $('#relBody').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const card = e.target.closest('[data-rel]');
    if (!card) return;
    e.preventDefault();
    const r = relById(card.dataset.rel);
    const row = e.target.closest('[data-attr]');
    if (e.target.dataset.rf === 'name') { const first = card.querySelector('.attrname'); if (first) first.focus(); return; }
    if (row) {
      const i = r.attrs.findIndex((a) => a.id === row.dataset.attr);
      if (i === r.attrs.length - 1) r.attrs.push({ id: ERD.uid(), name: '', pk: false, fk: false, ref: '' });
      save(); renderRel();
      const rows = $$(`.relcard[data-rel="${r.id}"] .attrname`);
      rows[Math.min(i + 1, rows.length - 1)].focus();
    }
  });
  $('#relBody').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const st = lvl(S.levelId);
    const card = btn.closest('[data-rel]');
    const r = relById(card.dataset.rel);
    if (btn.dataset.act === 'delrel') { st.rels = st.rels.filter((x) => x !== r); st.rels.forEach((x) => x.attrs.forEach((a) => { if (a.ref === r.id) a.ref = ''; })); }
    if (btn.dataset.act === 'addattr') r.attrs.push({ id: ERD.uid(), name: '', pk: false, fk: false, ref: '' });
    if (btn.dataset.act === 'delattr') r.attrs = r.attrs.filter((a) => a.id !== btn.closest('[data-attr]').dataset.attr);
    save(); renderRel();
    if (btn.dataset.act === 'addattr') { const ins = $$(`.relcard[data-rel="${r.id}"] .attrname`); ins[ins.length - 1].focus(); }
  });
  function stuRelsAsNotation() {
    const st = lvl(S.levelId);
    return st.rels.map((r) => {
      const attrs = r.attrs.filter((a) => a.name.trim()).map((a) => ({ name: a.name.trim(), pk: a.pk, fk: a.fk ? (relById(a.ref) || {}).name || '?' : null }));
      const groups = new Map();
      attrs.filter((a) => a.fk).forEach((a) => { if (!groups.has(a.fk)) groups.set(a.fk, []); groups.get(a.fk).push(a.name); });
      return { name: r.name || '(unnamed)', attrs, fks: [...groups].map(([ref, list]) => ({ ref, attrs: list })) };
    });
  }
  function updateRelPreview() {
    const p = $('#relPreview');
    if (!p) return;
    const list = stuRelsAsNotation();
    p.innerHTML = list.length ? list.map(ERD.renderRelationHTML).join('') : '<p class="muted small">Your relations will appear here in lecture notation.</p>';
  }
  function relFeedback() {
    const st = lvl(S.levelId);
    const stuRels = st.rels.map((r) => ({ id: r.id, name: r.name, attrs: r.attrs.filter((a) => a.name.trim()).map((a) => ({ id: a.id, name: a.name.trim(), pk: a.pk, fk: a.fk, ref: a.ref })) }));
    const ex = expectedRel();
    const res = ERD.checkRelational(stuRels, ex);
    S.relRes = res;
    // update card status without re-rendering inputs
    $$('.relcard').forEach((c) => { c.classList.remove('ok', 'bad'); const s = res.status.get(c.dataset.rel); if (s) c.classList.add(s); });
    const doneSet = new Set(res.cps.filter((c) => c.done).map((c) => c.label));
    if (S.lastRelDone) {
      const fresh = [...doneSet].filter((l) => !S.lastRelDone.has(l));
      if (fresh.length && fresh.length <= 3) fresh.forEach((l) => toast(`✓ ${esc(l)}`, 'good'));
    }
    S.lastRelDone = doneSet;
    if (S.level.sandbox && !ex.relations.length) {
      $('#feedback').innerHTML = '<h3>Live feedback</h3><p class="small muted">Build an ERD in tab 1 first. In the sandbox, your relations are checked against your own ERD.</p>';
      setProgress({ progress: 0 });
      return;
    }
    renderFeedback(res, 'rel');
    if (S.level.sandbox) $('#feedback h3').insertAdjacentHTML('afterend', '<p class="small muted">Sandbox: checked against the mapping of your own ERD.</p>');
    setProgress(res);
    if (res.complete && !st.relDone && !S.level.sandbox) { st.relDone = true; save(); setTimeout(() => celebrate('rel'), 400); }
  }
  $$('#relSubtabs [data-sub]').forEach((b) => (b.onclick = () => { S.relSub = b.dataset.sub; renderRel(); }));

  /* ---------------- SQL stage ---------------- */
  const sqlState = { sub: 'ddl', src: 'erd', db: null, dbKey: '', result: null };
  function sqlRelations() {
    if (sqlState.src === 'mine') return stuRelsAsNotation();
    return ERD.toRelational(ERD.parse(savedDiagram())).relations;
  }
  function renderSql() {
    if (!S.levelId) return;
    $$('#sqlSubtabs [data-ssub]').forEach((b) => b.classList.toggle('active', b.dataset.ssub === sqlState.sub));
    const st = lvl(S.levelId);
    const hasMine = st.rels.some((r) => r.name.trim() && r.attrs.some((a) => a.name.trim()));
    if (sqlState.src === 'mine' && !hasMine) sqlState.src = 'erd';
    const out = ERD.toSQL(sqlRelations());
    $('#feedback').innerHTML = `<h3>Stage 3: SQL</h3><p class="small muted">Your relations become <code>CREATE TABLE</code> statements. Primary keys become <code>PRIMARY KEY</code>, foreign keys become <code>FOREIGN KEY … REFERENCES</code>. Column types are guesses from the names, so adjust them if the scenario says otherwise.</p>${out.warnings.length ? `<div class="notes">${out.warnings.map((w) => `<p>⚠ ${esc(w)}</p>`).join('')}</div>` : ''}`;
    const srcPick = `<div class="row sqlsrc"><span class="small muted">Build the SQL from:</span>
      <div class="seg" data-seg="sqlsrc"><button class="${sqlState.src === 'erd' ? 'on' : ''}" data-v="erd">My ERD (auto-converted)</button><button class="${sqlState.src === 'mine' ? 'on' : ''}" data-v="mine" ${hasMine ? '' : 'disabled title="Write some relations in stage 2 first"'}>My relational notation</button></div></div>`;
    const body = $('#sqlBody');
    if (!out.tables.length) {
      body.innerHTML = `${srcPick}<p class="muted">Nothing to convert yet. Build an ERD in tab 1 (or write relations in tab 2) and the SQL appears here.</p>`;
      return;
    }
    if (sqlState.sub === 'ddl') {
      body.innerHTML = `<div class="relintro"><p>Each relation becomes a table. Parent tables come first so every <code>REFERENCES</code> points at a table that already exists.</p></div>${srcPick}
        <pre class="sqlcode" id="ddlCode">${esc(out.ddl)}</pre>
        <div class="row"><button class="btn ghost sm" id="copyDdl">Copy SQL</button><button class="btn primary sm" id="tryIt">▶ Run it on sample data</button></div>`;
      $('#copyDdl').onclick = () => navigator.clipboard && navigator.clipboard.writeText(out.ddl).then(() => toast('Copied to clipboard', 'good'), () => toast('Could not copy', 'warn'));
      $('#tryIt').onclick = () => { sqlState.sub = 'run'; renderSql(); };
      return;
    }
    // run mode
    body.innerHTML = `<div class="relintro"><p>Your tables are created in a throwaway database in this page, with a few made-up rows in each. Write any SQL below. Try an <code>INSERT</code> that breaks a foreign key and see what the database does.</p></div>${srcPick}
      <div class="sqlquick" id="sqlQuick"></div>
      <textarea id="sqlInput" class="sqlinput" spellcheck="false" rows="5"></textarea>
      <div class="row"><button class="btn primary sm" id="sqlRun">▶ Run (Ctrl+Enter)</button><button class="btn ghost sm" id="sqlReset" title="Drop everything and recreate the tables with fresh sample rows">↺ Reset database</button><button class="btn ghost sm" id="sqlSeedShow">Show sample INSERTs</button></div>
      <div id="sqlOut" class="sqlout"><p class="muted small">Loading SQL engine…</p></div>`;
    const input = $('#sqlInput');
    input.value = st.sql || `SELECT * FROM ${out.tables[0]};`;
    const quick = [...out.tables.map((t) => [`View ${t}`, `SELECT * FROM ${t};`])];
    const rels = sqlRelations().filter((r) => r.name && r.attrs.some((a) => a.name));
    const byName = new Map(rels.map((r) => [r.name, r]));
    rels.forEach((r) => (r.fks || []).forEach((f) => {
      const p = byName.get(f.ref);
      const pk = p && p.attrs.filter((a) => a.pk && a.name);
      if (!p || p === r || pk.length !== f.attrs.length) return;
      const [a, b] = [ERD.sqlIdent(r.name), ERD.sqlIdent(p.name)];
      quick.push([`Join ${r.name} + ${p.name}`, `SELECT *\nFROM ${a}\nJOIN ${b}\n  ON ${f.attrs.map((c, i) => `${a}.${ERD.sqlIdent(c)} = ${b}.${ERD.sqlIdent(pk[i].name)}`).join('\n AND ')};`]);
    }));
    $('#sqlQuick').innerHTML = quick.slice(0, 14).map(([l], i) => `<button class="chip btnchip" data-q="${i}">${esc(l)}</button>`).join('');
    $('#sqlQuick').onclick = (e) => { const b = e.target.closest('[data-q]'); if (b) { input.value = quick[+b.dataset.q][1]; input.focus(); } };
    input.oninput = () => { st.sql = input.value; save(); };
    input.onkeydown = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runSql(out); } };
    $('#sqlRun').onclick = () => runSql(out);
    $('#sqlReset').onclick = () => { sqlState.db = null; sqlState.result = null; runSql(out, true); };
    $('#sqlSeedShow').onclick = () => { input.value = out.seed; st.sql = input.value; save(); input.focus(); };
    if (sqlState.result && sqlState.db) showSqlResult(sqlState.result); else runSql(out, true);
  }
  async function ensureDb(out) {
    const key = out.ddl + '\n' + out.seed;
    if (sqlState.db && sqlState.dbKey === key) return sqlState.db;
    const SQL = await ERD.loadSqlJs();
    if (sqlState.db) sqlState.db.close();
    const db = new SQL.Database();
    db.run('PRAGMA foreign_keys = OFF;');
    db.run(out.ddl);
    db.run(out.seed);
    db.run('PRAGMA foreign_keys = ON;');
    sqlState.db = db; sqlState.dbKey = key;
    return db;
  }
  async function runSql(out, setupOnly) {
    const box = $('#sqlOut');
    if (!box) return;
    try {
      const db = await ensureDb(out);
      if (setupOnly) { sqlState.result = { msg: `Database ready: ${out.tables.length} table${out.tables.length > 1 ? 's' : ''} created with sample rows. Write a query and press Run.` }; showSqlResult(sqlState.result); return; }
      const sql = $('#sqlInput').value.trim();
      if (!sql) return;
      const t0 = performance.now();
      const res = db.exec(sql);
      const changed = db.getRowsModified();
      sqlState.result = { sets: res, changed, ms: Math.round(performance.now() - t0) };
    } catch (err) {
      sqlState.result = { error: String(err && err.message ? err.message : err) };
    }
    showSqlResult(sqlState.result);
  }
  function showSqlResult(r) {
    const box = $('#sqlOut');
    if (!box) return;
    if (r.error) {
      const fk = /FOREIGN KEY/i.test(r.error) ? '<p class="small">That is the foreign key doing its job: the row you tried to add or remove would leave a reference pointing at nothing.</p>' : /UNIQUE|PRIMARY KEY/i.test(r.error) ? '<p class="small">That is the primary key doing its job: every row needs a different key value.</p>' : /NOT NULL/i.test(r.error) ? '<p class="small">A primary key column can never be empty.</p>' : '';
      box.innerHTML = `<div class="sqlerr"><b>Error:</b> ${esc(r.error)}${fk}</div>`;
      return;
    }
    if (r.msg) { box.innerHTML = `<p class="muted small">${esc(r.msg)}</p>`; return; }
    const sets = (r.sets || []).map((s) => {
      const rows = s.values.slice(0, 200);
      return `<div class="sqltbl"><table><thead><tr>${s.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((v) => `<tr>${v.map((x) => `<td class="${x === null ? 'nul' : ''}">${x === null ? 'NULL' : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="muted small">${s.values.length} row${s.values.length === 1 ? '' : 's'}${s.values.length > 200 ? ' (first 200 shown)' : ''} · ${r.ms} ms</p>`;
    });
    box.innerHTML = sets.length ? sets.join('') : `<p class="muted small">Statement ran. ${r.changed ? `${r.changed} row${r.changed === 1 ? '' : 's'} changed.` : 'No rows returned.'}</p>`;
  }
  $('#sqlSubtabs').addEventListener('click', (e) => { const b = e.target.closest('[data-ssub]'); if (b) { sqlState.sub = b.dataset.ssub; renderSql(); } });
  $('#sqlBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-seg="sqlsrc"] button');
    if (b && !b.disabled) { sqlState.src = b.dataset.v; sqlState.result = null; renderSql(); }
  });

  /* ---------------- help ---------------- */
  function showHelp() {
    modal(`<h2>How to play ERD Quest</h2>
      <ol class="steps">
        <li><b>Read the scenario</b> (right panel). Nouns → entities, facts → attributes, verbs → relationships.</li>
        <li><b>Drag shapes</b> from the palette. Link them with the <span class="plus">+</span> handle. Click any shape or line to set its properties.</li>
        <li><b>Double-click</b> a shape to rename it. <b>Right-click</b> shapes (or Ctrl+click) to select several, or <b>right-drag</b> on empty canvas to box-select. Then drag to move them together, or press Delete.</li>
        <li><b>Watch the live feedback.</b> Green ✓ means correct, red ! means something's wrong. Click a message to jump to the shape.</li>
        <li><b>Stuck?</b> Press <b>Hint</b>. Fewer hints = more stars.</li>
        <li><b>Stage 2:</b> write the <b>relational notation</b> and get checked instantly, or view the notation generated from your ERD.</li>
      </ol>
      <h3>Notation (as used in CMP2018)</h3>
      <div class="legend">${ERD.legendHTML()}</div>`, true);
  }
  ERD.legendHTML = () => `
    <div class="lg"><svg viewBox="0 0 90 40"><rect x="5" y="8" width="80" height="26" class="s"/></svg><span>Entity</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><rect x="5" y="8" width="80" height="26" class="s"/><rect x="9" y="12" width="72" height="18" class="s"/></svg><span>Weak entity</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><polygon points="45,4 85,21 45,38 5,21" class="s"/></svg><span>Relationship</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><polygon points="45,4 85,21 45,38 5,21" class="s"/><polygon points="45,10 72,21 45,32 18,21" class="s"/></svg><span>Identifying relationship</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><ellipse cx="45" cy="21" rx="38" ry="16" class="s"/><text x="45" y="25">id</text><line x1="38" x2="52" y1="28" y2="28" class="u"/></svg><span>Key attribute</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><ellipse cx="45" cy="21" rx="38" ry="16" class="s"/><text x="45" y="25">no</text><line x1="37" x2="53" y1="28" y2="28" class="u d"/></svg><span>Partial key (discriminator)</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><ellipse cx="45" cy="21" rx="38" ry="16" class="s"/><ellipse cx="45" cy="21" rx="33" ry="11" class="s"/></svg><span>Multivalued</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><ellipse cx="45" cy="21" rx="38" ry="16" class="s d"/></svg><span>Derived</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><line x1="5" y1="21" x2="80" y2="21" class="l"/><path d="M70,15 L84,21 L70,27z" class="a"/></svg><span>Arrow = ONE</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><line x1="5" y1="21" x2="85" y2="21" class="l"/></svg><span>No arrow = MANY</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><line x1="5" y1="18" x2="85" y2="18" class="l"/><line x1="5" y1="24" x2="85" y2="24" class="l"/></svg><span>Double line = total participation</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><polygon points="45,4 70,36 20,36" class="s"/><text x="45" y="32" style="font-size:9px">ISA</text></svg><span>Specialisation (ISA)</span></div>
    <div class="lg"><svg viewBox="0 0 90 40"><rect x="4" y="5" width="82" height="31" rx="6" class="agg"/><polygon points="45,12 60,21 45,30 30,21" class="s"/></svg><span>Aggregate (relationship treated as an entity)</span></div>`;

  /* ---------------- boot ---------------- */
  const shared = { store, save, toast, modal, closeModal, confirmBox, showScreen };
  ERD.Norm.init(shared);
  ERD.RA.init(shared);
  ERD.Semi.init(shared);
  ERD.DBT.init(shared);
  ERD.EXAM.init(shared);
  ERD.SQLX.init(shared);
  renderHome();
  showScreen('home');
  if (!store.seenHelp) { store.seenHelp = true; save(); }
  window.ERDQuest = { S, editor, openLevel, store };
})();
