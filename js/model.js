/* ERD Quest — core model: name matching, diagram parsing, ERD → relational mapping.
   Notation follows the CMP2018 lectures (Silberschatz/Chen style):
   arrow = ONE, no arrow = MANY, double line = total (mandatory) participation,
   double rectangle = weak entity, double diamond = identifying relationship. */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  ERD.uid = () => Math.random().toString(36).slice(2, 10);

  /* ---------- name normalisation ---------- */
  const REPLACE = [
    ['dateofbirth', 'dob'], ['birthdate', 'dob'], ['birthday', 'dob'],
    ['identifier', 'id'], ['telephone', 'phone'], ['number', 'no'],
    ['nbr', 'no'], ['phoneno', 'phone'], ['emailaddress', 'email'],
  ];
  ERD.norm = function (s) {
    let t = String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const [a, b] of REPLACE) t = t.split(a).join(b);
    if (t.endsWith('num')) t = t.slice(0, -3) + 'no';
    return t;
  };
  ERD.singular = function (t) {
    if (t.length > 4 && t.endsWith('ies')) return t.slice(0, -3) + 'y';
    if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') && !t.endsWith('us')) return t.slice(0, -1);
    return t;
  };
  ERD.entityKey = (s) => ERD.singular(ERD.norm(s));

  /** does a student-typed entity/relation name match one of the accepted names? */
  ERD.nameMatches = function (typed, accepted) {
    const t = ERD.entityKey(typed);
    if (!t) return false;
    return accepted.some((a) => ERD.entityKey(a) === t);
  };

  /** attribute match, tolerant of owner prefixes (courseName ≈ name inside Course) */
  ERD.attrMatches = function (typed, accepted, ownerNames) {
    const t = ERD.norm(typed);
    if (!t) return false;
    const owners = (ownerNames || []).map(ERD.norm).filter(Boolean);
    return accepted.some((a) => {
      const e = ERD.norm(a);
      if (t === e) return true;
      return owners.some((o) => t === o + e || o + t === e || ERD.singular(t) === ERD.singular(e));
    });
  };

  /* ---------- parse a diagram (nodes + edges) into a semantic model ---------- */
  ERD.parse = function (d) {
    const raw = new Map(d.nodes.map((n) => [n.id, n]));
    // aggregates take the name of the relationship they wrap unless given their own
    const nodes = new Map(d.nodes.map((n) => [n.id, n.kind === 'aggregate' ? { ...n, name: n.name || ((raw.get(n.rel) || {}).name || 'Aggregate') } : n]));
    const adj = new Map();
    d.nodes.forEach((n) => adj.set(n.id, []));
    const problems = [];
    d.edges.forEach((e) => {
      if (!nodes.has(e.a) || !nodes.has(e.b)) return;
      adj.get(e.a).push({ e, other: e.b });
      adj.get(e.b).push({ e, other: e.a });
    });
    const kind = (id) => nodes.get(id).kind;
    const isOwner = (id) => kind(id) === 'entity' || kind(id) === 'relationship';

    const mkAttr = (n) => ({
      id: n.id, node: n, name: n.name || '', key: !!n.key, partial: !!n.partial,
      multi: !!n.multi, derived: !!n.derived, children: [], parent: null, owner: null,
    });

    // attribute trees
    const attrMap = new Map();
    const ownerAttrs = new Map();
    d.nodes.forEach((n) => { if (isOwner(n.id)) ownerAttrs.set(n.id, []); });
    d.nodes.filter((n) => n.kind === 'attribute').forEach((n) => {
      const owners = adj.get(n.id).filter((x) => isOwner(x.other));
      if (owners.length > 1) {
        problems.push({ sev: 'err', nodes: [n.id], text: `Attribute “${n.name}” is connected to ${owners.length} owners. An attribute belongs to exactly one entity or relationship.` });
      }
      if (owners.length >= 1) {
        const a = mkAttr(n);
        a.owner = owners[0].other;
        attrMap.set(n.id, a);
        ownerAttrs.get(a.owner).push(a);
      }
    });
    // children (composite) via BFS
    const queue = [...attrMap.values()];
    while (queue.length) {
      const p = queue.shift();
      adj.get(p.id).forEach(({ other }) => {
        if (kind(other) !== 'attribute' || attrMap.has(other)) return;
        const c = mkAttr(nodes.get(other));
        c.parent = p; c.owner = p.owner;
        attrMap.set(other, c);
        p.children.push(c);
        queue.push(c);
      });
    }
    d.nodes.filter((n) => n.kind === 'attribute' && !attrMap.has(n.id)).forEach((n) => {
      problems.push({ sev: 'warn', nodes: [n.id], text: `Attribute “${n.name || '(unnamed)'}” isn't connected to an entity or relationship yet.` });
    });

    const entities = d.nodes.filter((n) => n.kind === 'entity').map((n) => ({
      id: n.id, node: n, name: n.name || '', weak: !!n.weak, attrs: ownerAttrs.get(n.id),
    }));

    const relationships = d.nodes.filter((n) => n.kind === 'relationship').map((n) => {
      const ends = [];
      adj.get(n.id).forEach(({ e, other }) => {
        if (kind(other) === 'entity' || kind(other) === 'aggregate') {
          ends.push({ entityId: other, agg: kind(other) === 'aggregate', card: e.card === 'one' ? 'one' : 'many', total: !!e.total, role: e.role || '', edgeId: e.id, accept: e.accept || null });
        }
      });
      return { id: n.id, node: n, name: n.name || '', identifying: !!n.identifying, ends, attrs: ownerAttrs.get(n.id) };
    });

    const isas = d.nodes.filter((n) => n.kind === 'isa').map((n) => {
      const ents = adj.get(n.id).filter((x) => kind(x.other) === 'entity').map((x) => x.other);
      const superId = ents.includes(n.supertype) ? n.supertype : null;
      return { id: n.id, node: n, superId, subIds: ents.filter((x) => x !== superId), disjoint: !!n.disjoint, total: !!n.total };
    });

    const aggregates = d.nodes.filter((n) => n.kind === 'aggregate').map((n) => ({
      id: n.id, node: nodes.get(n.id), relId: raw.has(n.rel) && kind(n.rel) === 'relationship' ? n.rel : null, name: nodes.get(n.id).name,
    }));

    // structural checks
    const label = (id) => {
      const n = nodes.get(id);
      return `“${n.name || '(unnamed)'}”`;
    };
    d.edges.forEach((e) => {
      if (!nodes.has(e.a) || !nodes.has(e.b)) return;
      const ka = kind(e.a), kb = kind(e.b);
      const pair = [ka, kb].sort().join('-');
      if (pair === 'entity-entity') problems.push({ sev: 'err', nodes: [e.a, e.b], edges: [e.id], text: `${label(e.a)} and ${label(e.b)} are linked directly. Entities must be connected through a relationship (diamond).` });
      if (pair === 'relationship-relationship') problems.push({ sev: 'err', nodes: [e.a, e.b], edges: [e.id], text: `Two relationships are linked directly. To relate a relationship to something, wrap it in an aggregate first.` });
      if (pair === 'aggregate-entity') problems.push({ sev: 'err', nodes: [e.a, e.b], edges: [e.id], text: `An aggregate is linked straight to an entity. Like an entity, an aggregate connects through a relationship (diamond).` });
      if (pair === 'aggregate-attribute') problems.push({ sev: 'err', nodes: [e.a, e.b], edges: [e.id], text: `Attributes don't attach to the aggregate box. Attach them to the relationship they describe.` });
    });
    relationships.forEach((r) => {
      if (r.ends.length < 2) problems.push({ sev: 'warn', nodes: [r.id], text: `Relationship ${label(r.id)} needs at least two connections (a unary relationship connects to the same entity twice).` });
    });
    aggregates.forEach((g) => {
      if (!g.relId) { problems.push({ sev: 'err', nodes: [g.id], text: 'This aggregate no longer wraps a relationship. Delete it or wrap a relationship.' }); return; }
      const outer = relationships.filter((r) => r.ends.some((x) => x.entityId === g.id));
      if (outer.some((r) => r.id === g.relId)) problems.push({ sev: 'err', nodes: [g.id], text: `“${g.name}” is linked to the aggregate around itself. The outer relationship must be a different diamond.` });
      if (!outer.length) problems.push({ sev: 'warn', nodes: [g.id], text: `Aggregate “${g.name}” isn't in any relationship yet. Link a relationship diamond to the aggregate box.` });
    });
    isas.forEach((s) => {
      if (!s.superId) problems.push({ sev: 'warn', nodes: [s.id], text: `Pick the supertype (general entity) for this ISA triangle in the properties panel.` });
      else if (!s.subIds.length) problems.push({ sev: 'warn', nodes: [s.id], text: `This ISA triangle has no subtypes connected yet.` });
    });
    const subtypeIds = new Set(isas.flatMap((s) => s.subIds));
    const allAttrs = (list) => list.flatMap((a) => [a, ...allAttrs(a.children)]);
    entities.forEach((en) => {
      const flat = allAttrs(en.attrs);
      if (!en.name.trim()) problems.push({ sev: 'warn', nodes: [en.id], text: 'An entity has no name.' });
      if (en.weak) {
        const idRel = relationships.find((r) => r.identifying && r.ends.some((x) => x.entityId === en.id));
        if (!idRel) problems.push({ sev: 'warn', nodes: [en.id], text: `Weak entity ${label(en.id)} needs an identifying relationship (double diamond) to its owner.` });
        if (!flat.some((a) => a.partial)) problems.push({ sev: 'warn', nodes: [en.id], text: `Weak entity ${label(en.id)} needs a discriminator (partial key, dashed underline).` });
      } else if (!subtypeIds.has(en.id) && !flat.some((a) => a.key) && en.name.trim()) {
        problems.push({ sev: 'warn', nodes: [en.id], text: `${label(en.id)} has no key attribute. Which attribute uniquely identifies it?` });
      }
    });
    const seen = new Map();
    entities.forEach((en) => {
      const k = ERD.entityKey(en.name);
      if (!k) return;
      if (seen.has(k)) problems.push({ sev: 'warn', nodes: [en.id, seen.get(k)], text: `Two entities are both called ${label(en.id)}. Each entity set should appear once.` });
      else seen.set(k, en.id);
    });

    return { nodes, entities, relationships, isas, aggregates, problems, attrMap, allAttrs };
  };

  /* ---------- ERD → relational schema (SKS mapping rules) ---------- */
  ERD.toRelational = function (m) {
    const relations = [];
    const notes = [];
    const byEntity = new Map();
    const entById = new Map(m.entities.map((e) => [e.id, e]));
    let grpSeq = 0;

    const leaves = (list, pkFlag) => {
      const out = [];
      list.forEach((a) => {
        if (a.derived) { notes.push(`“${a.name}” is derived, so it is not stored. It is calculated when needed.`); return; }
        if (a.multi) return;
        if (a.children.length) out.push(...leaves(a.children, pkFlag || a.key || a.partial));
        else out.push({ name: a.name, alias: a.node.alias || [], pk: !!(pkFlag || a.key || a.partial), fk: null });
      });
      return out;
    };
    const uniq = (rel, name) => {
      let n = name, i = 2;
      while (rel.attrs.some((a) => ERD.norm(a.name) === ERD.norm(n))) n = name + i++;
      return n;
    };

    m.entities.forEach((e) => {
      const rel = {
        name: e.name || '(unnamed)', kind: e.weak ? 'weak' : 'entity', sourceId: e.id,
        aliases: [e.name, ...(e.node.alias || [])], attrs: leaves(e.attrs, false), fks: [],
        why: e.weak ? 'Weak entity → its own relation. It borrows the owner\'s primary key, which joins its discriminator to form the primary key.' : 'Strong entity → its own relation. Composite attributes are split into their parts.',
      };
      byEntity.set(e.id, rel);
      relations.push(rel);
    });

    const resolving = new Set();
    const resolved = new Set();
    const pkOf = (entityId) => {
      const rel = byEntity.get(entityId);
      if (!rel) return [];
      if (!resolved.has(entityId) && !resolving.has(entityId)) {
        resolving.add(entityId);
        const e = entById.get(entityId);
        const borrow = (ownerId) => {
          const ownerRel = byEntity.get(ownerId);
          const pk = pkOf(ownerId);
          const grp = ++grpSeq;
          const copies = pk.map((p) => ({ name: uniq(rel, p.name), pk: true, fk: ownerRel.name, grp }));
          rel.attrs.unshift(...copies);
          if (copies.length) rel.fks.push({ grp, attrs: copies.map((c) => c.name), ref: ownerRel.name });
        };
        if (e.weak) {
          const idRel = m.relationships.find((r) => r.identifying && r.ends.some((x) => x.entityId === entityId) && r.ends.some((x) => x.entityId !== entityId));
          if (idRel) borrow(idRel.ends.find((x) => x.entityId !== entityId).entityId);
        }
        m.isas.forEach((s) => {
          if (s.superId && s.subIds.includes(entityId)) {
            borrow(s.superId);
            rel.kind = 'subtype';
            rel.why = `Subtype → its own relation. It carries the supertype's primary key (as both PK and FK) plus its own attributes.`;
          }
        });
        if (!rel.attrs.some((a) => a.pk)) notes.push(`“${rel.name}” has no primary key yet. Mark a key attribute in the ERD.`);
        resolving.delete(entityId);
        resolved.add(entityId);
      }
      return rel.attrs.filter((a) => a.pk);
    };
    m.entities.forEach((e) => pkOf(e.id));

    // multivalued attributes
    const walkMulti = (e, list) => list.forEach((a) => {
      if (a.multi) {
        const owner = byEntity.get(e.id);
        const rel = {
          name: `${owner.name}_${a.name}`, kind: 'multivalued', sourceId: a.id,
          aliases: [`${owner.name}_${a.name}`, `${owner.name}${a.name}`, a.name, a.name + 's'], attrs: [], fks: [],
          why: `Multivalued attribute → its own relation holding the owner's key and the value. Both together form the PK.`,
        };
        const grp = ++grpSeq;
        const pk = pkOf(e.id).map((p) => ({ name: p.name, pk: true, fk: owner.name, grp }));
        rel.attrs.push(...pk);
        if (pk.length) rel.fks.push({ grp, attrs: pk.map((p) => p.name), ref: owner.name });
        const vals = a.children.length ? leaves(a.children, true) : [{ name: a.name, pk: true, fk: null }];
        vals.forEach((v) => rel.attrs.push({ ...v, name: uniq(rel, v.name), pk: true }));
        relations.push(rel);
      } else walkMulti(e, a.children);
    });
    m.entities.forEach((e) => walkMulti(e, e.attrs));

    // participants: entities, or aggregates (whose key is the key of the relationship they wrap)
    const aggById = new Map((m.aggregates || []).map((g) => [g.id, g]));
    const relKey = new Map(); // relationship id -> { rel, pk }
    const partRel = (id) => (aggById.has(id) ? (relKey.get(aggById.get(id).relId) || {}).rel : byEntity.get(id));
    const partPk = (id) => (aggById.has(id) ? ((relKey.get(aggById.get(id).relId) || {}).pk || []) : pkOf(id));
    const fkName = (holder, p, role, pkLen) => {
      if (role) {
        const r = role.replace(/\s+/g, '');
        if (pkLen === 1) return uniq(holder, /id$/i.test(r) ? r : r + 'ID');
        return uniq(holder, r + '_' + p.name);
      }
      return uniq(holder, p.name);
    };
    const addFk = (holder, targetId, role, asPk) => {
      const target = partRel(targetId);
      const pk = partPk(targetId);
      const grp = ++grpSeq;
      const copies = pk.map((p) => ({ name: fkName(holder, p, role, pk.length), pk: !!asPk, fk: target.name, grp }));
      holder.attrs.push(...copies);
      if (copies.length) holder.fks.push({ grp, attrs: copies.map((c) => c.name), ref: target.name });
      return copies;
    };

    const mapRelationship = (r) => {
      const ends = r.ends.filter((x) => (x.agg ? !!partRel(x.entityId) : byEntity.has(x.entityId)));
      const hasAgg = ends.some((x) => x.agg);
      const weakEnd = r.identifying && !hasAgg && ends.find((x) => entById.get(x.entityId)?.weak);
      const relAttrs = leaves(r.attrs, false).map((a) => ({ ...a, pk: false }));
      if (weakEnd) {
        // attributes of an identifying relationship move to the weak entity
        const holder = byEntity.get(weakEnd.entityId);
        relAttrs.forEach((a) => holder.attrs.push({ ...a, name: uniq(holder, a.name) }));
        relKey.set(r.id, { rel: holder, pk: pkOf(weakEnd.entityId) });
        return;
      }
      if (ends.length < 2) return;
      const sameEntity = ends.every((x) => x.entityId === ends[0].entityId);
      const ones = ends.filter((x) => x.card === 'one');
      if (ends.length === 2 && ones.length >= 1 && !hasAgg) {
        let holderEnd, targetEnd, flex = false;
        if (ones.length === 1) {
          targetEnd = ones[0]; holderEnd = ends.find((x) => x !== targetEnd);
        } else {
          const totals = ends.filter((x) => x.total);
          if (totals.length === 1) { holderEnd = totals[0]; targetEnd = ends.find((x) => x !== holderEnd); }
          else { holderEnd = ends[1]; targetEnd = ends[0]; flex = true; }
        }
        const holder = byEntity.get(holderEnd.entityId);
        const role = targetEnd.role || (sameEntity ? 'related' : '');
        const copies = addFk(holder, targetEnd.entityId, role, false);
        if (flex) copies.forEach((c) => (c.flex = byEntity.get(targetEnd.entityId).name));
        relAttrs.forEach((a) => holder.attrs.push({ ...a, name: uniq(holder, a.name) }));
        relKey.set(r.id, { rel: holder, pk: pkOf(holderEnd.entityId) });
        return;
      }
      // M:N, n-ary, or a relationship with an aggregate → its own relation
      const rel = {
        name: r.name || '(unnamed)', kind: hasAgg ? 'aggregation' : ends.length > 2 ? 'nary' : 'bridge', sourceId: r.id,
        aliases: [r.name, ...(r.node.alias || [])], attrs: [], fks: [],
        why: hasAgg
          ? 'Relationship with an aggregate → its own relation. It holds the aggregate\'s key (the primary key of the relationship inside the box) plus the key of the other entity, and any attributes of its own.'
          : ends.length > 2
            ? 'Ternary/N-ary relationship → its own relation holding the key of every participating entity.'
            : 'M:N relationship → bridge (associative) relation. The adopted primary keys become foreign keys and together form the primary key.',
      };
      const manyEnds = ends.filter((x) => x.card === 'many');
      ends.forEach((x, i) => {
        const role = x.role || (sameEntity && i ? 'related' : '');
        addFk(rel, x.entityId, role, manyEnds.length ? x.card === 'many' : true);
      });
      relAttrs.forEach((a) => rel.attrs.push({ ...a, name: uniq(rel, a.name) }));
      relations.push(rel);
      relKey.set(r.id, { rel, pk: rel.attrs.filter((a) => a.pk) });
    };
    // relationships that use an aggregate need the wrapped relationship mapped first
    let pending = m.relationships.slice();
    for (let pass = 0; pending.length && pass < 6; pass++) {
      let ready = pending.filter((r) => r.ends.every((x) => !x.agg || relKey.has((aggById.get(x.entityId) || {}).relId)));
      if (!ready.length && pass === 5) ready = pending;
      ready.forEach(mapRelationship);
      pending = pending.filter((r) => !ready.includes(r));
    }

    return { relations, notes: [...new Set(notes)] };
  };

  /* ---------- render relational notation (lecture style) ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  ERD.esc = esc;
  ERD.renderRelationHTML = function (rel) {
    const attrs = rel.attrs.map((a) => {
      const cls = [a.pk ? 'pk' : '', a.fk ? 'fk' : ''].join(' ').trim();
      return `<span class="${cls}">${esc(a.name || '?')}</span>`;
    }).join(', ');
    const fkLines = (rel.fks || []).map((f) => {
      const list = f.attrs.length > 1 ? `(${f.attrs.map(esc).join(', ')})` : esc(f.attrs[0]);
      return `<div class="fkline">Foreign Key ${list} references ${esc(f.ref)}</div>`;
    }).join('');
    return `<div class="relation"><div class="relline"><span class="rname">${esc(rel.name)}</span> (${attrs})</div>${fkLines}</div>`;
  };

  /* ---------- build a diagram from a compact level spec ---------- */
  function parseAttrSpec(str) {
    const m = String(str).trim().match(/^([*_+/]*)([^()]+?)\s*(?:\((.*)\))?$/);
    const flags = m[1] || '';
    const names = m[2].split('|').map((s) => s.trim()).filter(Boolean);
    const children = m[3] ? splitTop(m[3]).map(parseAttrSpec) : [];
    return {
      name: names[0], alias: names.slice(1), key: flags.includes('*'), partial: flags.includes('_'),
      multi: flags.includes('+'), derived: flags.includes('/'), children,
    };
  }
  function splitTop(s) {
    const out = []; let depth = 0, cur = '';
    for (const ch of s) {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out;
  }
  ERD.parseAttrSpec = parseAttrSpec;

  const SIDE_ANGLE = { up: -90, down: 90, left: 180, right: 0, upleft: -135, upright: -45, downleft: 135, downright: 45 };

  ERD.buildDiagram = function (spec) {
    const nodes = [], edges = [];
    const ids = new Map();
    const addAttrs = (ownerId, list, cx, cy, side, spread, baseR) => {
      const n = list.length;
      const center = (SIDE_ANGLE[side] ?? -90) * Math.PI / 180;
      const span = Math.min(spread * Math.PI / 180, n > 1 ? (n - 1) * 0.55 : 0);
      list.forEach((a, i) => {
        const ang = n > 1 ? center - span / 2 + (span * i) / (n - 1) : center;
        const r = baseR + (i % 2) * 42;
        const node = {
          id: ERD.uid(), kind: 'attribute', name: a.name, alias: a.alias, key: a.key, partial: a.partial,
          multi: a.multi, derived: a.derived, x: Math.round(cx + Math.cos(ang) * r * 1.35), y: Math.round(cy + Math.sin(ang) * r),
        };
        nodes.push(node);
        edges.push({ id: ERD.uid(), a: ownerId, b: node.id });
        if (a.children.length) {
          const deg = Math.atan2(node.y - cy, node.x - cx) * 180 / Math.PI;
          const diff = (a) => Math.abs((((a - deg) % 360) + 540) % 360 - 180);
          const nearest = Object.keys(SIDE_ANGLE).reduce((best, k) => (diff(SIDE_ANGLE[k]) < diff(SIDE_ANGLE[best]) ? k : best), 'up');
          addAttrs(node.id, a.children, node.x, node.y, nearest, 90, 70);
        }
      });
    };
    (spec.entities || []).forEach((e) => {
      const node = { id: ERD.uid(), kind: 'entity', name: e.name, alias: e.alias || [], weak: !!e.weak, x: e.x, y: e.y };
      ids.set(e.name, node.id);
      nodes.push(node);
      addAttrs(node.id, (e.attrs || []).map(parseAttrSpec), e.x, e.y, e.side || 'up', 150, 95);
    });
    // ends: [entity or '@Relationship' (its aggregate), 'one'|'many' (alternatives 'many|one'), 'total'|'partial' (alternatives), role]
    const relIds = new Map();
    const aggIds = new Map();
    const center = (id) => {
      const n = nodes.find((x) => x.id === id);
      if (n.kind !== 'aggregate') return n;
      const members = [n.rel, ...edges.filter((e) => e.a === n.rel && nodes.find((x) => x.id === e.b).kind === 'entity').map((e) => e.b)].map((m) => nodes.find((x) => x.id === m));
      return { x: members.reduce((a, m) => a + m.x, 0) / members.length, y: members.reduce((a, m) => a + m.y, 0) / members.length };
    };
    const ensureAgg = (relName) => {
      if (aggIds.has(relName)) return aggIds.get(relName);
      const node = { id: ERD.uid(), kind: 'aggregate', name: '', rel: relIds.get(relName), x: 0, y: 0 };
      nodes.push(node);
      aggIds.set(relName, node.id);
      return node.id;
    };
    const buildRel = (r) => {
      const ends = r.ends.map((x) => {
        const cards = String(x[1]).split('|'), totals = String(x[2]).split('|');
        const accept = cards.length > 1 || totals.length > 1 ? { card: cards, total: totals.map((t) => t === 'total') } : null;
        const target = String(x[0]).startsWith('@') ? ensureAgg(x[0].slice(1)) : ids.get(x[0]);
        return { target, card: cards[0], total: totals[0] === 'total', role: x[3] || '', accept };
      });
      const pts = ends.map((x) => center(x.target));
      const x = r.x ?? Math.round(pts.reduce((a, q) => a + q.x, 0) / pts.length);
      const y = r.y ?? Math.round(pts.reduce((a, q) => a + q.y, 0) / pts.length);
      const node = { id: ERD.uid(), kind: 'relationship', name: r.name, alias: r.alias || [], identifying: !!r.identifying, clue: r.clue || '', x, y };
      nodes.push(node);
      relIds.set(r.name, node.id);
      ends.forEach((x2) => {
        const e = { id: ERD.uid(), a: node.id, b: x2.target, card: x2.card, total: x2.total, role: x2.role };
        if (x2.accept) e.accept = x2.accept;
        edges.push(e);
      });
      if (r.attrs) addAttrs(node.id, r.attrs.map(parseAttrSpec), x, y, r.side || 'down', 120, 70);
    };
    const rels = spec.relationships || [];
    const usesAgg = (r) => r.ends.some((x) => String(x[0]).startsWith('@'));
    rels.filter((r) => !usesAgg(r)).forEach(buildRel);
    (spec.aggregates || []).forEach((name) => ensureAgg(name));
    rels.filter(usesAgg).forEach(buildRel);
    (spec.isa || []).forEach((s) => {
      const sup = nodes.find((n) => n.id === ids.get(s.super));
      const node = { id: ERD.uid(), kind: 'isa', name: 'ISA', clue: s.clue || '', supertype: sup.id, disjoint: !!s.disjoint, total: !!s.total, x: s.x ?? sup.x, y: s.y ?? sup.y + 110 };
      nodes.push(node);
      edges.push({ id: ERD.uid(), a: node.id, b: sup.id });
      s.subs.forEach((sub) => edges.push({ id: ERD.uid(), a: node.id, b: ids.get(sub) }));
    });
    return { nodes, edges };
  };
})();
