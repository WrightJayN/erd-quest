/* ERD Quest — SVG diagram editor: drag & drop, link, pan/zoom, undo/redo. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const ctx = document.createElement('canvas').getContext('2d');
  const textW = (t, size, weight) => { ctx.font = `${weight || 600} ${size || 14}px "Nunito", system-ui, sans-serif`; return ctx.measureText(t || '').width; };

  const KIND_LABEL = { entity: 'entity', relationship: 'relationship', attribute: 'attribute', isa: 'ISA', aggregate: 'aggregate' };

  ERD.Editor = class Editor {
    constructor(svg, opts) {
      this.svg = svg;
      this.wrap = svg.parentElement;
      this.opts = opts || {};
      this.d = { nodes: [], edges: [] };
      this.sel = null; // {type:'node'|'edge', id}
      this.multi = new Set(); // ids of nodes in a multi-selection (2 or more)
      this.view = { x: 0, y: 0, k: 1 };
      this.marks = { ok: new Set(), bad: new Set(), okEdges: new Set(), badEdges: new Set() };
      this.showMarks = true;
      this.showCardLabels = false;
      this.hist = []; this.fut = [];
      this.build();
      this.bind();
      this.buildBar();
    }

    /* ---------------- setup ---------------- */
    build() {
      const defs = el('defs', {}, this.svg);
      const mk = (id, cls) => {
        const m = el('marker', { id, viewBox: '0 0 14 14', refX: 13, refY: 7, markerWidth: 15, markerHeight: 15, markerUnits: 'userSpaceOnUse', orient: 'auto' }, defs);
        el('path', { d: 'M0,1 L14,7 L0,13 z', class: cls }, m);
      };
      mk('arrow', 'arrowhead'); mk('arrow-ok', 'arrowhead ok'); mk('arrow-bad', 'arrowhead bad'); mk('arrow-sel', 'arrowhead sel');
      const pat = el('pattern', { id: 'grid', width: 24, height: 24, patternUnits: 'userSpaceOnUse' }, defs);
      el('circle', { cx: 1, cy: 1, r: 1, class: 'griddot' }, pat);
      this.bg = el('rect', { class: 'bg', x: -5000, y: -5000, width: 10000, height: 10000, fill: 'url(#grid)' });
      this.vp = el('g', { class: 'viewport' }, this.svg);
      this.vp.appendChild(this.bg);
      this.gAggs = el('g', {}, this.vp);
      this.gEdges = el('g', {}, this.vp);
      this.gNodes = el('g', {}, this.vp);
      this.gTemp = el('g', {}, this.vp);
      this.applyView();
    }

    bind() {
      this.svg.addEventListener('pointerdown', (e) => this.onDown(e));
      window.addEventListener('pointermove', (e) => this.onMove(e));
      window.addEventListener('pointerup', (e) => this.onUp(e));
      // right-click is used for multi-select, so suppress the browser menu on the canvas
      this.svg.addEventListener('contextmenu', (e) => e.preventDefault());
      this.svg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = this.svg.getBoundingClientRect();
        const px = e.clientX - r.left, py = e.clientY - r.top;
        const k = Math.min(2.5, Math.max(0.25, this.view.k * Math.exp(-e.deltaY * 0.0015)));
        this.view.x = px - ((px - this.view.x) * k) / this.view.k;
        this.view.y = py - ((py - this.view.y) * k) / this.view.k;
        this.view.k = k;
        this.applyView();
      }, { passive: false });
    }

    /* ---------------- data ---------------- */
    load(d, keepView) {
      this.d = JSON.parse(JSON.stringify(d || { nodes: [], edges: [] }));
      this.hist = []; this.fut = [];
      this.sel = null; this.multi.clear();
      this.render();
      if (!keepView) this.fit();
      this.emitSelect();
    }
    get data() { return this.d; }
    node(id) { return this.d.nodes.find((n) => n.id === id); }
    edge(id) { return this.d.edges.find((e) => e.id === id); }
    snapshot() {
      this.hist.push(JSON.stringify(this.d));
      if (this.hist.length > 150) this.hist.shift();
      this.fut = [];
    }
    changed() { this.render(); if (this.opts.onChange) this.opts.onChange(this.d); }
    undo() {
      if (!this.hist.length) return;
      this.fut.push(JSON.stringify(this.d));
      this.d = JSON.parse(this.hist.pop());
      if (this.sel && !(this.sel.type === 'node' ? this.node(this.sel.id) : this.edge(this.sel.id))) this.sel = null;
      this.changed(); this.emitSelect();
    }
    redo() {
      if (!this.fut.length) return;
      this.hist.push(JSON.stringify(this.d));
      this.d = JSON.parse(this.fut.pop());
      if (this.sel && !(this.sel.type === 'node' ? this.node(this.sel.id) : this.edge(this.sel.id))) this.sel = null;
      this.changed(); this.emitSelect();
    }
    /** mutate the selected node/edge with history */
    update(type, id, patch) {
      const obj = type === 'node' ? this.node(id) : this.edge(id);
      if (!obj) return;
      this.snapshot();
      Object.assign(obj, patch);
      if (type === 'node' && obj.kind === 'attribute') {
        if (patch.key) obj.partial = false;
        if (patch.partial) obj.key = false;
      }
      this.changed();
    }
    addNode(kind, preset, x, y) {
      const defaults = { entity: 'Entity', relationship: 'Relates', attribute: 'attribute', isa: 'ISA' };
      this.snapshot();
      const n = { id: ERD.uid(), kind, name: defaults[kind], x: Math.round(x), y: Math.round(y), ...preset };
      if (kind === 'isa') { n.disjoint = true; n.total = false; n.supertype = null; }
      this.d.nodes.push(n);
      this.select('node', n.id);
      this.changed();
      if (kind !== 'isa') this.rename(n.id, true);
      return n;
    }
    /** wrap a relationship (and the entities it links) in an aggregate box */
    addAggregate(relId) {
      const rel = this.node(relId);
      const say = (m, t) => this.opts.onToast && this.opts.onToast(m, t || 'warn');
      if (!rel || rel.kind !== 'relationship') return say('Drop the aggregate onto the relationship (diamond) it should wrap.');
      const existing = this.d.nodes.find((n) => n.kind === 'aggregate' && n.rel === relId);
      if (existing) { this.select('node', existing.id); return say(`“${rel.name}” is already wrapped in an aggregate.`, 'info'); }
      this.snapshot();
      const n = { id: ERD.uid(), kind: 'aggregate', name: '', rel: relId, x: rel.x, y: rel.y };
      this.d.nodes.push(n);
      this.select('node', n.id);
      this.changed();
      say(`“${rel.name}” is now an aggregate. Link an outer relationship (diamond) to the dashed box.`, 'info');
      return n;
    }
    hasSelection() { return !!this.sel || this.multi.size > 0; }
    deleteSelection() {
      if (!this.hasSelection()) return;
      this.snapshot();
      if (this.multi.size > 1) {
        const ids = new Set(this.multi);
        const gone = new Set([...ids, ...this.d.nodes.filter((n) => n.kind === 'aggregate' && ids.has(n.rel)).map((n) => n.id)]);
        this.d.nodes = this.d.nodes.filter((n) => !gone.has(n.id));
        this.d.edges = this.d.edges.filter((e) => !gone.has(e.a) && !gone.has(e.b));
        this.d.nodes.forEach((n) => { if (ids.has(n.supertype)) n.supertype = null; });
        if (this.opts.onToast) this.opts.onToast(`Deleted ${ids.size} shapes. Ctrl+Z brings them back.`, 'info');
      } else if (this.sel.type === 'node') {
        const id = this.sel.id;
        const gone = new Set([id, ...this.d.nodes.filter((n) => n.kind === 'aggregate' && n.rel === id).map((n) => n.id)]);
        this.d.nodes = this.d.nodes.filter((n) => !gone.has(n.id));
        this.d.edges = this.d.edges.filter((e) => !gone.has(e.a) && !gone.has(e.b));
        this.d.nodes.forEach((n) => { if (n.supertype === id) n.supertype = null; });
      } else {
        this.d.edges = this.d.edges.filter((e) => e.id !== this.sel.id);
      }
      this.sel = null; this.multi.clear();
      this.changed(); this.emitSelect();
    }
    connect(aId, bId) {
      const a = this.node(aId), b = this.node(bId);
      if (!a || !b || a === b) return;
      const pair = [a.kind, b.kind].sort().join('-');
      const say = (msg) => this.opts.onToast && this.opts.onToast(msg, 'warn');
      const blocked = {
        'entity-entity': 'Entities are never linked directly. Put a relationship (diamond) between them.',
        'relationship-relationship': 'A relationship links entities, not other relationships.',
        'isa-isa': 'ISA triangles connect to entities only.',
        'attribute-isa': 'ISA triangles connect to entities only.',
        'isa-relationship': 'ISA triangles connect to entities only.',
        'aggregate-entity': 'An aggregate is treated like an entity: link it through a relationship (diamond), not straight to an entity.',
        'aggregate-attribute': 'Attributes go on the relationship inside the aggregate, not on the box itself.',
        'aggregate-aggregate': 'Two aggregates must be linked through a relationship (diamond).',
        'aggregate-isa': 'ISA triangles connect to entities only.',
      }[pair];
      if (blocked) return say(blocked);
      if (pair === 'aggregate-relationship') {
        const agg = a.kind === 'aggregate' ? a : b;
        const rel = agg === a ? b : a;
        if (agg.rel === rel.id) return say('That diamond is the one inside the aggregate. Link a different (outer) relationship to the box.');
      }
      const existing = this.d.edges.filter((e) => (e.a === aId && e.b === bId) || (e.a === bId && e.b === aId));
      if (existing.length) {
        if (pair === 'entity-relationship' && existing.length < 2) {
          if (this.opts.onToast) this.opts.onToast('Second link added: this is a unary (recursive) relationship. Give each link a role name.', 'info');
        } else return say('Those two are already connected.');
      }
      if (pair === 'attribute-attribute' || pair === 'attribute-entity' || pair === 'attribute-relationship') {
        const attr = a.kind === 'attribute' ? a : b;
        const other = attr === a ? b : a;
        if (other.kind !== 'attribute') {
          const hasOwner = this.d.edges.some((e) => {
            const o = e.a === attr.id ? e.b : e.b === attr.id ? e.a : null;
            return o && ['entity', 'relationship'].includes((this.node(o) || {}).kind);
          });
          if (hasOwner) return say(`“${attr.name}” already belongs to something. An attribute has exactly one owner. Delete the old link first.`);
        }
      }
      this.snapshot();
      const e = { id: ERD.uid(), a: aId, b: bId };
      if (pair === 'entity-relationship' || pair === 'aggregate-relationship') { e.card = 'many'; e.total = false; e.role = ''; }
      this.d.edges.push(e);
      const isa = a.kind === 'isa' ? a : b.kind === 'isa' ? b : null;
      if (isa && !isa.supertype) {
        isa.supertype = (isa === a ? b : a).id;
        if (this.opts.onToast) this.opts.onToast(`“${(isa === a ? b : a).name}” is the supertype (the first entity linked). Change it in the properties if needed.`, 'info');
      }
      this.select('edge', e.id);
      this.changed();
    }

    /* ---------------- selection ---------------- */
    select(type, id) { this.sel = type ? { type, id } : null; this.multi.clear(); this.render(); this.emitSelect(); }
    /** replace the selection with several nodes (0 clears, 1 is a normal selection) */
    selectMany(ids) {
      const list = [...new Set(ids)].filter((id) => this.node(id));
      if (list.length <= 1) return this.select(list.length ? 'node' : null, list[0]);
      this.sel = null; this.multi = new Set(list);
      this.render(); this.emitSelect();
    }
    /** add/remove one node to the multi-selection (starting from the current single selection) */
    toggleMulti(id) {
      const set = new Set(this.multi);
      if (!set.size && this.sel && this.sel.type === 'node') set.add(this.sel.id);
      if (set.has(id)) set.delete(id); else set.add(id);
      this.selectMany([...set]);
    }
    buildBar() {
      const bar = document.createElement('div');
      bar.className = 'selbar hidden';
      bar.innerHTML = '<span class="selcount"></span><button data-sb="del" class="danger">Delete</button><button data-sb="clear">Clear</button>';
      bar.addEventListener('pointerdown', (e) => e.stopPropagation());
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sb]');
        if (!b) return;
        if (b.dataset.sb === 'del') this.deleteSelection(); else this.select(null);
      });
      this.wrap.appendChild(bar);
      this.bar = bar;
    }
    updateBar() {
      if (!this.bar) return;
      const n = this.multi.size;
      this.bar.classList.toggle('hidden', n < 2);
      this.bar.querySelector('.selcount').textContent = `${n} selected · drag to move`;
    }
    emitSelect() { if (this.opts.onSelect) this.opts.onSelect(this.sel); }

    /* ---------------- geometry ---------------- */
    size(n) {
      const tw = textW(n.name, 14, n.kind === 'attribute' ? 600 : 700);
      switch (n.kind) {
        case 'entity': return { w: Math.max(104, tw + 34), h: 46 };
        case 'relationship': return { w: Math.max(112, tw * 1.3 + 44), h: 64 };
        case 'attribute': return { w: Math.max(80, tw + 34), h: 40 };
        case 'isa': return { w: 76, h: 58 };
        case 'aggregate': return { w: n._w || 220, h: n._h || 120 };
        default: return { w: 80, h: 40 };
      }
    }
    boundary(n, dx, dy) {
      const { w, h } = this.size(n);
      const hw = w / 2, hh = h / 2;
      if (!dx && !dy) return { x: n.x, y: n.y };
      let s;
      if (n.kind === 'entity' || n.kind === 'aggregate') s = Math.min(Math.abs(dx) ? hw / Math.abs(dx) : Infinity, Math.abs(dy) ? hh / Math.abs(dy) : Infinity);
      else if (n.kind === 'relationship') s = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh);
      else if (n.kind === 'isa') s = 0.8 / Math.sqrt((dx / hw) ** 2 + (dy / hh) ** 2);
      else s = 1 / Math.sqrt((dx / hw) ** 2 + (dy / hh) ** 2);
      return { x: n.x + dx * s, y: n.y + dy * s };
    }

    /** the wrapped relationship and the entities it links */
    aggMembers(agg) {
      const rel = this.node(agg.rel);
      if (!rel) return [];
      const ents = this.d.edges.filter((e) => e.a === rel.id || e.b === rel.id)
        .map((e) => this.node(e.a === rel.id ? e.b : e.a)).filter((n) => n && n.kind === 'entity');
      return [rel, ...new Set(ents)];
    }
    /** recompute the box around an aggregate's members (kept on the node so links can use it) */
    aggBox(agg) {
      const ms = this.aggMembers(agg);
      if (!ms.length) return;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      ms.forEach((n) => { const z = this.size(n); x0 = Math.min(x0, n.x - z.w / 2); x1 = Math.max(x1, n.x + z.w / 2); y0 = Math.min(y0, n.y - z.h / 2); y1 = Math.max(y1, n.y + z.h / 2); });
      x0 -= 22; x1 += 22; y0 -= 34; y1 += 18;
      agg.x = Math.round((x0 + x1) / 2); agg.y = Math.round((y0 + y1) / 2);
      agg._w = Math.round(x1 - x0); agg._h = Math.round(y1 - y0);
    }
    /** nodes that move with an aggregate: members plus their attributes */
    aggMoveSet(agg) {
      const set = new Set(this.aggMembers(agg).map((n) => n.id));
      const queue = [...set];
      while (queue.length) {
        const id = queue.shift();
        this.d.edges.forEach((e) => {
          const o = e.a === id ? e.b : e.b === id ? e.a : null;
          if (o && !set.has(o) && (this.node(o) || {}).kind === 'attribute') { set.add(o); queue.push(o); }
        });
      }
      return set;
    }

    /* ---------------- view ---------------- */
    applyView() { this.vp.setAttribute('transform', `translate(${this.view.x},${this.view.y}) scale(${this.view.k})`); }
    toWorld(cx, cy) {
      const r = this.svg.getBoundingClientRect();
      return { x: (cx - r.left - this.view.x) / this.view.k, y: (cy - r.top - this.view.y) / this.view.k };
    }
    center() { const r = this.svg.getBoundingClientRect(); return this.toWorld(r.left + r.width / 2, r.top + r.height / 2); }
    fit() {
      const r = this.svg.getBoundingClientRect();
      if (!this.d.nodes.length || !r.width) { this.view = { x: r.width / 2 - 500 * 0.9, y: r.height / 2 - 350 * 0.9, k: 0.9 }; if (!r.width) this.view = { x: 0, y: 0, k: 1 }; this.applyView(); return; }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      this.d.nodes.filter((n) => n.kind !== 'aggregate').forEach((n) => { const s = this.size(n); x0 = Math.min(x0, n.x - s.w / 2); x1 = Math.max(x1, n.x + s.w / 2); y0 = Math.min(y0, n.y - s.h / 2); y1 = Math.max(y1, n.y + s.h / 2); });
      const pad = 50;
      const k = Math.min(1.3, Math.max(0.3, Math.min((r.width - pad * 2) / (x1 - x0 || 1), (r.height - pad * 2) / (y1 - y0 || 1))));
      this.view = { k, x: r.width / 2 - ((x0 + x1) / 2) * k, y: r.height / 2 - ((y0 + y1) / 2) * k };
      this.applyView();
    }
    zoomBy(f) {
      const r = this.svg.getBoundingClientRect();
      const px = r.width / 2, py = r.height / 2;
      const k = Math.min(2.5, Math.max(0.25, this.view.k * f));
      this.view.x = px - ((px - this.view.x) * k) / this.view.k;
      this.view.y = py - ((py - this.view.y) * k) / this.view.k;
      this.view.k = k; this.applyView();
    }
    setMarks(m) { this.marks = m; this.render(); }

    /* ---------------- render ---------------- */
    render() {
      this.gAggs.textContent = '';
      this.gEdges.textContent = '';
      this.gNodes.textContent = '';
      this.d.nodes.filter((n) => n.kind === 'aggregate').forEach((n) => this.aggBox(n));
      if (this.multi.size) { [...this.multi].forEach((id) => { if (!this.node(id)) this.multi.delete(id); }); if (this.multi.size < 2) this.multi.clear(); }
      this.updateBar();
      const byId = new Map(this.d.nodes.map((n) => [n.id, n]));
      // group parallel edges
      const groups = new Map();
      this.d.edges.forEach((e) => {
        const k = [e.a, e.b].sort().join('|');
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(e);
      });
      this.d.edges.forEach((e) => {
        let a = byId.get(e.a), b = byId.get(e.b);
        if (!a || !b) return;
        // orient so the entity is at the end (arrowheads point at entities)
        const entLike = (n) => n.kind === 'entity' || n.kind === 'aggregate';
        if (entLike(a) && !entLike(b)) [a, b] = [b, a];
        const grp = groups.get([e.a, e.b].sort().join('|'));
        const idx = grp.indexOf(e);
        const off = (idx - (grp.length - 1) / 2) * 70;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        const cx = mx - (dy / len) * off, cy = my + (dx / len) * off;
        const pa = this.boundary(a, cx - a.x, cy - a.y);
        const pb = this.boundary(b, cx - b.x, cy - b.y);
        const d = off ? `M${pa.x},${pa.y} Q${cx},${cy} ${pb.x},${pb.y}` : `M${pa.x},${pa.y} L${pb.x},${pb.y}`;
        const isSel = this.sel && this.sel.type === 'edge' && this.sel.id === e.id;
        const mark = this.showMarks ? (this.marks.badEdges.has(e.id) ? 'bad' : this.marks.okEdges.has(e.id) ? 'ok' : '') : '';
        const isaNode = a.kind === 'isa' ? a : b.kind === 'isa' ? b : null;
        const total = e.total || (isaNode && isaNode.total && isaNode.supertype === (a === isaNode ? b.id : a.id));
        const attrEdge = a.kind === 'attribute' || b.kind === 'attribute';
        const g = el('g', { class: `edge ${mark} ${isSel ? 'sel' : ''} ${attrEdge ? 'attr' : ''}`, 'data-edge': e.id }, this.gEdges);
        el('path', { d, class: 'hit' }, g);
        if (total) {
          el('path', { d, class: 'line outer' }, g);
          el('path', { d, class: 'line inner' }, g);
        } else el('path', { d, class: 'line' }, g);
        if (e.card === 'one') {
          const mid = isSel ? 'arrow-sel' : mark ? `arrow-${mark}` : 'arrow';
          el('path', { d, class: 'markeronly', 'marker-end': `url(#${mid})` }, g);
        }
        if (this.showCardLabels && e.card) {
          const lx = pb.x + (cx - pb.x) * 0.22 + (dy / len) * 10, ly = pb.y + (cy - pb.y) * 0.22 - (dx / len) * 10;
          el('text', { x: lx, y: ly + 4, class: 'cardlabel' }, g).textContent = e.card === 'one' ? '1' : 'M';
        }
        if (e.role) {
          const t = 0.45;
          const qx = (1 - t) * (1 - t) * pa.x + 2 * (1 - t) * t * cx + t * t * pb.x;
          const qy = (1 - t) * (1 - t) * pa.y + 2 * (1 - t) * t * cy + t * t * pb.y;
          const tw = textW(e.role, 12, 600) + 10;
          el('rect', { x: qx - tw / 2, y: qy - 10, width: tw, height: 19, rx: 9, class: 'rolebg' }, g);
          el('text', { x: qx, y: qy + 4, class: 'role' }, g).textContent = e.role;
        }
      });
      this.d.nodes.forEach((n) => this.renderNode(n));
    }

    renderNode(n) {
      const { w, h } = this.size(n);
      const isSel = (this.sel && this.sel.type === 'node' && this.sel.id === n.id) || this.multi.has(n.id);
      const mark = this.showMarks ? (this.marks.bad.has(n.id) ? 'bad' : this.marks.ok.has(n.id) ? 'ok' : '') : '';
      const g = el('g', { class: `node ${n.kind} ${isSel ? 'sel' : ''} ${mark}`, 'data-node': n.id, transform: `translate(${n.x},${n.y})` }, n.kind === 'aggregate' ? this.gAggs : this.gNodes);
      const hw = w / 2, hh = h / 2;
      if (n.kind === 'aggregate') {
        const rel = this.node(n.rel);
        const label = n.name || (rel ? rel.name : 'Aggregate');
        el('rect', { x: -hw, y: -hh, width: w, height: h, rx: 12, class: 'shape' }, g);
        const tw = textW(label, 13, 800) + 18;
        el('rect', { x: -hw + 10, y: -hh - 11, width: tw, height: 22, rx: 6, class: 'aggtab' }, g);
        el('text', { x: -hw + 19, y: -hh + 4, class: 'agglabel' }, g).textContent = label;
        if (mark === 'ok') { const b = el('g', { class: 'badge ok', transform: `translate(${-hw + 10 + tw + 8},${-hh})` }, g); el('circle', { r: 8 }, b); el('path', { d: 'M-3.5,0 L-1,2.8 L3.8,-2.6' }, b); }
        if (mark === 'bad') { const b = el('g', { class: 'badge bad', transform: `translate(${-hw + 10 + tw + 8},${-hh})` }, g); el('circle', { r: 8 }, b); el('text', { y: 4 }, b).textContent = '!'; }
        const hg = el('g', { class: 'handle', 'data-handle': n.id, transform: `translate(${hw},${-hh})` }, g);
        el('circle', { r: 9 }, hg);
        el('path', { d: 'M-4,0 H4 M0,-4 V4' }, hg);
        el('title', {}, hg).textContent = 'Drag to a relationship to link';
        return;
      }
      if (n.kind === 'entity') {
        el('rect', { x: -hw, y: -hh, width: w, height: h, rx: 3, class: 'shape' }, g);
        if (n.weak) el('rect', { x: -hw + 5, y: -hh + 5, width: w - 10, height: h - 10, rx: 2, class: 'shape inner' }, g);
      } else if (n.kind === 'relationship') {
        el('polygon', { points: `0,${-hh} ${hw},0 0,${hh} ${-hw},0`, class: 'shape' }, g);
        if (n.identifying) { const ix = hw - 11, iy = hh - 7; el('polygon', { points: `0,${-iy} ${ix},0 0,${iy} ${-ix},0`, class: 'shape inner' }, g); }
      } else if (n.kind === 'attribute') {
        el('ellipse', { rx: hw, ry: hh, class: `shape ${n.derived ? 'dashed' : ''}` }, g);
        if (n.multi) el('ellipse', { rx: hw - 5, ry: hh - 5, class: `shape inner ${n.derived ? 'dashed' : ''}` }, g);
      } else if (n.kind === 'isa') {
        el('polygon', { points: `0,${-hh} ${hw},${hh} ${-hw},${hh}`, class: 'shape' }, g);
      }
      const label = n.kind === 'isa' ? 'ISA' : n.name || '(name me)';
      const fs = n.kind === 'isa' ? 13 : 14;
      const ty = n.kind === 'isa' ? hh - 12 : 5;
      el('text', { x: 0, y: ty, class: `label ${n.name ? '' : 'empty'}` }, g).textContent = label;
      if (n.kind === 'attribute' && (n.key || n.partial)) {
        const tw = textW(label, fs, 600);
        el('line', { x1: -tw / 2, x2: tw / 2, y1: ty + 4, y2: ty + 4, class: `underline ${n.partial ? 'dashed' : ''}` }, g);
      }
      if (n.kind === 'isa') {
        el('text', { x: hw + 8, y: 0, class: 'isatag' }, g).textContent = n.disjoint ? 'disjoint' : 'overlapping';
      }
      if (mark === 'ok') { const b = el('g', { class: 'badge ok', transform: `translate(${hw - 4},${-hh + 2})` }, g); el('circle', { r: 8 }, b); el('path', { d: 'M-3.5,0 L-1,2.8 L3.8,-2.6' }, b); }
      if (mark === 'bad') { const b = el('g', { class: 'badge bad', transform: `translate(${hw - 4},${-hh + 2})` }, g); el('circle', { r: 8 }, b); el('text', { y: 4 }, b).textContent = '!'; }
      // link handle
      const hp = n.kind === 'entity' ? { x: hw, y: 0 } : n.kind === 'isa' ? { x: hw * 0.55, y: 0 } : this.boundary({ ...n, x: 0, y: 0 }, 1, 0);
      const hg = el('g', { class: 'handle', 'data-handle': n.id, transform: `translate(${hp.x + 10},${hp.y})` }, g);
      el('circle', { r: 9 }, hg);
      el('path', { d: 'M-4,0 H4 M0,-4 V4' }, hg);
      el('title', {}, hg).textContent = 'Drag to another shape to link';
    }

    /* ---------------- pointer interaction ---------------- */
    onDown(e) {
      if (e.button !== 0 && e.button !== 1 && e.button !== 2) return;
      this.hideRename(true);
      const handle = e.target.closest('[data-handle]');
      const nodeG = e.target.closest('[data-node]');
      const edgeG = e.target.closest('[data-edge]');
      const p = this.toWorld(e.clientX, e.clientY);
      if (handle && e.button === 0) {
        const n = this.node(handle.dataset.handle);
        this.drag = { mode: 'link', from: n.id };
        this.tempLine = el('line', { x1: n.x, y1: n.y, x2: p.x, y2: p.y, class: 'templine' }, this.gTemp);
        e.preventDefault();
        return;
      }
      if (e.button === 2) {
        // right-click a shape = add/remove it from the selection; right-drag on empty canvas = box select
        if (nodeG) { this.toggleMulti(nodeG.dataset.node); e.preventDefault(); return; }
        if (edgeG) return;
        this.drag = { mode: 'marquee', x0: p.x, y0: p.y, add: e.ctrlKey || e.metaKey, moved: false, sx: e.clientX, sy: e.clientY };
        this.marquee = el('rect', { class: 'marquee', x: p.x, y: p.y, width: 0, height: 0 }, this.gTemp);
        e.preventDefault();
        return;
      }
      if (nodeG && e.button === 0) {
        const n = this.node(nodeG.dataset.node);
        if (e.ctrlKey || e.metaKey) { this.toggleMulti(n.id); e.preventDefault(); return; }
        // double-click (two quick presses on the same shape) = rename. Detected here because the canvas is re-rendered on every press.
        const now = performance.now(), ld = this.lastDown;
        this.lastDown = { id: n.id, t: now, x: e.clientX, y: e.clientY };
        if (ld && ld.id === n.id && now - ld.t < 450 && Math.hypot(e.clientX - ld.x, e.clientY - ld.y) < 8 && !e.shiftKey) {
          this.lastDown = null; this.drag = null;
          this.select('node', n.id);
          e.preventDefault();
          this.rename(n.id);
          return;
        }
        if (this.multi.size > 1 && this.multi.has(n.id) && !e.shiftKey) {
          // drag any selected shape: the whole selection moves together
          const ids = new Set();
          this.multi.forEach((id) => { const m = this.node(id); if (m && m.kind === 'aggregate') this.aggMoveSet(m).forEach((x) => ids.add(x)); else ids.add(id); });
          this.drag = { mode: 'move', id: n.id, moved: false, sx: e.clientX, sy: e.clientY, px: p.x, py: p.y, group: [...ids].map((id) => { const m = this.node(id); return { m, x: m.x, y: m.y }; }) };
          e.preventDefault();
          return;
        }
        if (e.shiftKey) { this.drag = { mode: 'link', from: n.id }; this.tempLine = el('line', { x1: n.x, y1: n.y, x2: p.x, y2: p.y, class: 'templine' }, this.gTemp); e.preventDefault(); return; }
        this.select('node', n.id);
        this.drag = { mode: 'move', id: n.id, dx: p.x - n.x, dy: p.y - n.y, moved: false, sx: e.clientX, sy: e.clientY };
        if (n.kind === 'aggregate') {
          this.drag.group = [...this.aggMoveSet(n)].map((id) => { const m = this.node(id); return { m, x: m.x, y: m.y }; });
          this.drag.px = p.x; this.drag.py = p.y;
        }
        e.preventDefault();
        return;
      }
      if (edgeG && e.button === 0) { this.select('edge', edgeG.dataset.edge); return; }
      this.drag = { mode: 'pan', sx: e.clientX, sy: e.clientY, vx: this.view.x, vy: this.view.y, moved: false };
      this.svg.classList.add('panning');
    }
    onMove(e) {
      if (!this.drag) return;
      const p = this.toWorld(e.clientX, e.clientY);
      if (this.drag.mode === 'move') {
        if (!this.drag.moved && Math.hypot(e.clientX - this.drag.sx, e.clientY - this.drag.sy) < 3) return;
        if (!this.drag.moved) { this.snapshot(); this.drag.moved = true; }
        const n = this.node(this.drag.id);
        if (this.drag.group) this.drag.group.forEach((g) => { g.m.x = Math.round(g.x + p.x - this.drag.px); g.m.y = Math.round(g.y + p.y - this.drag.py); });
        else { n.x = Math.round(p.x - this.drag.dx); n.y = Math.round(p.y - this.drag.dy); }
        this.render();
      } else if (this.drag.mode === 'marquee') {
        if (Math.hypot(e.clientX - this.drag.sx, e.clientY - this.drag.sy) > 3) this.drag.moved = true;
        const x = Math.min(p.x, this.drag.x0), y = Math.min(p.y, this.drag.y0);
        this.marquee.setAttribute('x', x); this.marquee.setAttribute('y', y);
        this.marquee.setAttribute('width', Math.abs(p.x - this.drag.x0)); this.marquee.setAttribute('height', Math.abs(p.y - this.drag.y0));
      } else if (this.drag.mode === 'pan') {
        this.view.x = this.drag.vx + e.clientX - this.drag.sx;
        this.view.y = this.drag.vy + e.clientY - this.drag.sy;
        if (Math.hypot(e.clientX - this.drag.sx, e.clientY - this.drag.sy) > 3) this.drag.moved = true;
        this.applyView();
      } else if (this.drag.mode === 'link') {
        this.tempLine.setAttribute('x2', p.x); this.tempLine.setAttribute('y2', p.y);
        const over = document.elementFromPoint(e.clientX, e.clientY);
        const t = over && over.closest && over.closest('[data-node]');
        this.gNodes.querySelectorAll('.linktarget').forEach((x) => x.classList.remove('linktarget'));
        if (t && t.dataset.node !== this.drag.from) t.classList.add('linktarget');
      }
    }
    onUp(e) {
      if (!this.drag) return;
      const d = this.drag;
      this.drag = null;
      this.svg.classList.remove('panning');
      if (d.mode === 'marquee') {
        this.gTemp.textContent = ''; this.marquee = null;
        if (!d.moved) { this.select(null); return; }
        const p = this.toWorld(e.clientX, e.clientY);
        const x0 = Math.min(p.x, d.x0), x1 = Math.max(p.x, d.x0), y0 = Math.min(p.y, d.y0), y1 = Math.max(p.y, d.y0);
        const hit = this.d.nodes.filter((n) => n.kind !== 'aggregate' && n.x >= x0 && n.x <= x1 && n.y >= y0 && n.y <= y1).map((n) => n.id);
        const prev = d.add ? [...this.multi, ...(this.sel && this.sel.type === 'node' ? [this.sel.id] : [])] : [];
        this.selectMany([...prev, ...hit]);
        return;
      }
      if (d.mode === 'move' && d.moved) this.changed();
      else if (d.mode === 'pan' && !d.moved) this.select(null);
      else if (d.mode === 'link') {
        this.gTemp.textContent = '';
        const over = document.elementFromPoint(e.clientX, e.clientY);
        const t = over && over.closest && over.closest('[data-node]');
        if (t && t.dataset.node !== d.from) this.connect(d.from, t.dataset.node);
        else this.render();
      }
    }

    /* ---------------- inline rename ---------------- */
    rename(id, isNew) {
      const n = this.node(id);
      if (!n || n.kind === 'isa') return;
      this.hideRename(true);
      const g = this.gNodes.querySelector(`[data-node="${id}"]`);
      if (!g) return;
      const r = g.getBoundingClientRect();
      const wr = this.wrap.getBoundingClientRect();
      const inp = document.createElement('input');
      inp.className = 'rename';
      inp.value = n.kind === 'aggregate' && !n.name ? ((this.node(n.rel) || {}).name || '') : n.name;
      inp.spellcheck = false;
      const w = Math.max(140, r.width);
      inp.style.left = `${r.left - wr.left + r.width / 2 - w / 2}px`;
      inp.style.top = `${r.top - wr.top + r.height / 2 - 17}px`;
      inp.style.width = `${w}px`;
      inp.placeholder = `Name this ${KIND_LABEL[n.kind]}`;
      this.wrap.appendChild(inp);
      this.renaming = { id, inp, isNew };
      inp.focus(); inp.select();
      inp.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); this.hideRename(true); }
        if (ev.key === 'Escape') { ev.preventDefault(); this.hideRename(false); }
        ev.stopPropagation();
      });
      inp.addEventListener('blur', () => this.hideRename(true));
    }
    hideRename(commit) {
      const r = this.renaming;
      if (!r) return;
      this.renaming = null;
      const v = r.inp.value.trim();
      r.inp.remove();
      const n = this.node(r.id);
      if (commit && n && v && v !== n.name) {
        if (r.isNew) { n.name = v; this.changed(); } // creation already snapshotted
        else this.update('node', r.id, { name: v });
      }
      this.emitSelect();
    }
  };
})();
