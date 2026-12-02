/* ERD Quest — instant feedback: compares the student's work with the level's model answer. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const accept = (n) => [n.name, ...((n.node && n.node.alias) || n.alias || [])].filter(Boolean);
  const flatAttrs = (list) => list.flatMap((a) => [a, ...flatAttrs(a.children)]);

  /* =========================== ERD =========================== */
  ERD.checkERD = function (stu, sol) {
    const cps = [];
    const issues = [];
    const ok = new Set(), bad = new Set(), okEdges = new Set(), badEdges = new Set();
    const nameOf = (m, id) => (m.nodes.get(id) || {}).name || '?';

    // structural problems first
    stu.problems.forEach((p) => {
      issues.push({ ...p });
      if (p.sev === 'err') { (p.nodes || []).forEach((n) => bad.add(n)); (p.edges || []).forEach((e) => badEdges.add(e)); }
    });

    if (!sol) return finish();

    /* ---- entities ---- */
    const entMap = new Map(); // sol entity id -> stu entity
    const usedE = new Set();
    sol.entities.forEach((se) => {
      const cand = stu.entities.find((e) => !usedE.has(e.id) && ERD.nameMatches(e.name, accept(se)));
      cps.push({ cat: 'Entities', label: `Entity: ${se.name}`, hint: `The scenario needs an entity for “${se.name}”. Drag a rectangle onto the canvas and name it.`, done: !!cand });
      if (!cand) {
        if (se.weak) cps.push({ cat: 'Entities', label: `${se.name} is weak`, hint: `${se.name} can't be identified by its own attributes. Make it a weak entity (double rectangle).`, done: false });
        return;
      }
      usedE.add(cand.id);
      entMap.set(se.id, cand);
      ok.add(cand.id);
      if (se.weak) {
        cps.push({ cat: 'Entities', label: `${se.name} is weak`, hint: `${se.name} can't be identified by its own attributes. Make it a weak entity (double rectangle).`, done: cand.weak });
        if (!cand.weak) { issues.push({ sev: 'warn', nodes: [cand.id], text: `Can a ${se.name} be identified on its own? Re-read the scenario. It may need to be a weak entity.` }); }
      } else if (cand.weak) {
        issues.push({ sev: 'err', nodes: [cand.id], text: `${cand.name} has its own unique identifier, so it is a strong entity (single rectangle), not weak.` });
        bad.add(cand.id);
      }
    });
    const invEnt = new Map([...entMap].map(([s, e]) => [e.id, s]));
    stu.entities.filter((e) => !usedE.has(e.id) && e.name.trim()).forEach((e) => {
      issues.push({ sev: 'warn', nodes: [e.id], text: `“${e.name}” isn't an entity this scenario needs. Check the spelling, or should it be an attribute instead?` });
    });

    /* ---- attributes (two phases so we can spot "right attribute, wrong owner") ---- */
    const pendingSol = []; // unmatched solution attrs
    const usedA = new Set();
    const checkOwnerAttrs = (solOwner, stuOwner, ownerLabel, ownerNames, isRel) => {
      const solFlat = flatAttrs(solOwner.attrs);
      const stuFlat = stuOwner ? flatAttrs(stuOwner.attrs) : [];
      const matchOf = new Map();
      solFlat.forEach((sa) => {
        const m = stuFlat.find((a) => !usedA.has(a.id) && ERD.attrMatches(a.name, accept(sa), ownerNames));
        if (m) { usedA.add(m.id); matchOf.set(sa.id, m); }
      });
      solFlat.forEach((sa) => {
        const m = matchOf.get(sa.id);
        const desc = sa.children.length ? ` (a composite of ${sa.children.map((c) => c.name).join(', ')})` : '';
        const cp = { cat: 'Attributes', label: `${ownerLabel}: ${sa.name}`, hint: `${ownerLabel} needs the attribute “${sa.name}”${desc}.`, done: !!m };
        cps.push(cp);
        if (!m) {
          pendingSol.push({ sa, ownerLabel: stuOwner ? stuOwner.name || ownerLabel : ownerLabel, stuOwner, isRel });
          // keep the checkpoint total stable while the student works
          if (sa.key) cps.push({ cat: 'Keys', label: `${ownerLabel}: ${sa.name} is the key`, hint: cp.hint, done: false });
          if (sa.partial) cps.push({ cat: 'Keys', label: `${ownerLabel}: ${sa.name} is the discriminator`, hint: cp.hint, done: false });
          if (sa.multi) cps.push({ cat: 'Attribute types', label: `${ownerLabel}: ${sa.name} is multivalued`, hint: cp.hint, done: false });
          if (sa.derived) cps.push({ cat: 'Attribute types', label: `${ownerLabel}: ${sa.name} is derived`, hint: cp.hint, done: false });
          if (sa.children.length) cps.push({ cat: 'Attribute types', label: `${ownerLabel}: ${sa.name} is composite`, hint: cp.hint, done: false });
          return;
        }
        let good = true;
        const flag = (cond, cat, label, hint, wrongMsg, sev) => {
          if (cond.expected) {
            cps.push({ cat, label, hint, done: cond.actual });
            if (!cond.actual) { issues.push({ sev: 'warn', nodes: [m.id], text: wrongMsg }); good = false; }
          } else if (cond.actual) {
            issues.push({ sev: sev || 'err', nodes: [m.id], text: wrongMsg }); good = false; bad.add(m.id);
          }
        };
        flag({ expected: sa.key, actual: m.key }, 'Keys', `${ownerLabel}: ${sa.name} is the key`, `Which attribute uniquely identifies each ${ownerLabel}? Mark it as Key (solid underline).`,
          sa.key ? `Does “${m.name}” uniquely identify each ${ownerLabel}? If so, mark it as the key (solid underline).` : (sa.partial ? `“${m.name}” only identifies a ${ownerLabel} within its owner, so it is a partial key (dashed underline), not a full key.` : `“${m.name}” doesn't uniquely identify a ${ownerLabel}, so it shouldn't be the key.`));
        flag({ expected: sa.partial, actual: m.partial }, 'Keys', `${ownerLabel}: ${sa.name} is the discriminator`, `A weak entity uses a discriminator (partial key, dashed underline) that is unique only within its owner.`,
          sa.partial ? `“${m.name}” is unique only within its owner. Make it a partial key (discriminator, dashed underline).` : `“${m.name}” isn't a discriminator. Only weak entities have partial keys.`);
        flag({ expected: sa.multi, actual: m.multi }, 'Attribute types', `${ownerLabel}: ${sa.name} is multivalued`, `Can ${ownerLabel} have more than one ${sa.name}? Then it is multivalued (double oval).`,
          sa.multi ? `Can a ${ownerLabel} have several values for “${m.name}”? Re-read the scenario.` : `“${m.name}” holds a single value, so it shouldn't be multivalued.`);
        flag({ expected: sa.derived, actual: m.derived }, 'Attribute types', `${ownerLabel}: ${sa.name} is derived`, `Is ${sa.name} calculated from other data? Then it is derived (dashed oval).`,
          sa.derived ? `Is “${m.name}” stored, or calculated from something else? Re-read the scenario.` : `“${m.name}” is stored, not calculated, so it shouldn't be derived.`);
        if (sa.children.length) {
          const kids = sa.children.map((c) => matchOf.get(c.id));
          const nested = kids.every((k) => k && k.parent && k.parent.id === m.id);
          cps.push({ cat: 'Attribute types', label: `${ownerLabel}: ${sa.name} is composite`, hint: `Connect ${sa.children.map((c) => c.name).join(' and ')} to “${sa.name}” (not straight to ${ownerLabel}). That makes ${sa.name} a composite attribute.`, done: nested });
          if (!nested && kids.some((k) => k && (!k.parent || k.parent.id !== m.id))) {
            issues.push({ sev: 'warn', nodes: [m.id], text: `“${m.name}” is made up of parts. Connect its parts to “${m.name}” itself (composite attribute).` });
            good = false;
          }
        }
        if (good) ok.add(m.id);
      });
    };

    sol.entities.forEach((se) => {
      const st = entMap.get(se.id);
      checkOwnerAttrs(se, st, se.name, [se.name, ...(st ? [st.name] : [])]);
    });

    /* ---- relationships ---- */
    const usedR = new Set();
    const relMap = new Map();
    // aggregates: matched once the relationship they wrap has been matched
    const aggMap = new Map();
    const usedAgg = new Set();
    const solAggs = sol.aggregates || [];
    const solAggById = new Map(solAggs.map((g) => [g.id, g]));
    const mapPart = (id) => (solAggById.has(id) ? aggMap.get(id) : entMap.get(id));
    let aggsChecked = false;
    const checkAggs = () => {
      aggsChecked = true;
      solAggs.forEach((sg) => {
        const relName = nameOf(sol, sg.relId);
        const sr = relMap.get(sg.relId);
        const sa = sr && (stu.aggregates || []).find((g) => g.relId === sr.id);
        cps.push({ cat: 'Aggregation', label: `Aggregate around ${relName}`, hint: `Another relationship needs to link to the whole “${relName}” relationship. Wrap it in an aggregate: drag the Aggregate tool onto the “${relName}” diamond.`, done: !!sa });
        if (sa) { aggMap.set(sg.id, sa); usedAgg.add(sa.id); ok.add(sa.id); }
      });
    };
    const ordered = [...sol.relationships.filter((r) => !r.ends.some((x) => x.agg)), ...sol.relationships.filter((r) => r.ends.some((x) => x.agg))];
    const cardAccepted = (se, te) => (se.accept ? se.accept.card.includes(te.card) : se.card === te.card);
    const totalAccepted = (se, te) => (se.accept ? se.accept.total.includes(te.total) : se.total === te.total);
    ordered.forEach((sr) => {
      if (!aggsChecked && sr.ends.some((x) => x.agg)) checkAggs();
      const partName = (m, x) => (x.agg ? `the ${nameOf(m, x.entityId)} aggregate` : nameOf(m, x.entityId));
      const names = sr.ends.map((x) => partName(sol, x));
      const unique = [...new Set(names)];
      const label = `${sr.name} (${unique.join(' – ')})`;
      const clue = sr.node.clue || '';
      const mapped = sr.ends.map((x) => mapPart(x.entityId));
      const endLabel = (x) => (x.role ? `${x.role} (${nameOf(sol, x.entityId)})` : partName(sol, x));
      const pushEndCps = (done) => sr.ends.forEach((x) => {
        cps.push({ cat: 'Cardinality', label: `${sr.name}: ${endLabel(x)} end`, hint: clue, done });
        cps.push({ cat: 'Participation', label: `${sr.name}: ${endLabel(x)} participation`, hint: clue, done });
      });
      if (mapped.some((x) => !x)) {
        const missingAgg = sr.ends.find((x, i) => x.agg && !mapped[i]);
        cps.push({ cat: 'Relationships', label, hint: missingAgg ? `First wrap “${nameOf(sol, solAggById.get(missingAgg.entityId).relId)}” in an aggregate, then link ${unique.join(' and ')} with a relationship diamond.` : `Add the entities first, then link ${unique.join(' and ')} with a relationship diamond${unique.length === 1 ? ' (connect it to the same entity twice)' : ''}.`, done: false });
        if (sr.identifying) cps.push({ cat: 'Relationships', label: `${sr.name} is identifying`, hint: clue, done: false });
        pushEndCps(false);
        checkOwnerAttrs(sr, null, sr.name, [sr.name], true);
        return;
      }
      const key = mapped.map((e) => e.id).sort().join('|');
      const cands = stu.relationships.filter((r) => !usedR.has(r.id) && r.ends.map((x) => x.entityId).sort().join('|') === key);
      const cand = cands.find((r) => ERD.nameMatches(r.name, accept(sr))) || cands[0];
      cps.push({ cat: 'Relationships', label, hint: `Link ${unique.join(' and ')} with a relationship diamond (e.g. “${sr.name}”)${unique.length === 1 ? '. It is unary, so connect the diamond to the same entity TWICE' : ''}.`, done: !!cand });
      if (!cand) {
        const wrong = stu.relationships.find((r) => !usedR.has(r.id) && ERD.nameMatches(r.name, accept(sr)));
        if (wrong) issues.push({ sev: 'warn', nodes: [wrong.id], text: `“${wrong.name}” should connect ${unique.join(' and ')}${unique.length === 1 ? ' (twice: it is unary)' : ''}. Check its links.` });
        if (sr.identifying) cps.push({ cat: 'Relationships', label: `${sr.name} is identifying`, hint: clue, done: false });
        pushEndCps(false);
        checkOwnerAttrs(sr, null, sr.name, [sr.name], true);
        return;
      }
      usedR.add(cand.id);
      relMap.set(sr.id, cand);
      let relGood = true;
      if (sr.identifying) {
        cps.push({ cat: 'Relationships', label: `${sr.name} is identifying`, hint: 'A weak entity is linked to its owner by an identifying relationship (double diamond).', done: cand.identifying });
        if (!cand.identifying) { issues.push({ sev: 'warn', nodes: [cand.id], text: `“${cand.name}” links a weak entity to its owner. What kind of diamond should it be?` }); relGood = false; }
      } else if (cand.identifying) {
        issues.push({ sev: 'err', nodes: [cand.id], text: `“${cand.name}” isn't an identifying relationship. Use a single diamond (no weak entity depends on it).` });
        bad.add(cand.id); relGood = false;
      }
      // best assignment of student ends to solution ends
      const stuEnds = cand.ends.slice();
      const score = (se, te) => (cardAccepted(se, te) ? 1 : 0) + (totalAccepted(se, te) ? 1 : 0) + (se.role && te.role && ERD.norm(se.role) === ERD.norm(te.role) ? 2 : 0);
      let best = null;
      const permute = (arr) => (arr.length <= 1 ? [arr] : arr.flatMap((x, i) => permute([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p])));
      const perms = stuEnds.length <= 4 ? permute(stuEnds) : [stuEnds];
      perms.forEach((p) => {
        if (p.some((te, i) => !sr.ends[i] || mapPart(sr.ends[i].entityId).id !== te.entityId)) return;
        const s = p.reduce((acc, te, i) => acc + score(sr.ends[i], te), 0);
        if (!best || s > best.s) best = { p, s };
      });
      const assign = best ? best.p : stuEnds;
      sr.ends.forEach((se, i) => {
        const te = assign[i];
        const lbl = endLabel(se);
        const stuLbl = te ? (te.role ? `${te.role} (${nameOf(stu, te.entityId)})` : partName(stu, te)) : lbl;
        const cardOk = te && cardAccepted(se, te);
        const partOk = te && totalAccepted(se, te);
        const cardEither = se.accept && se.accept.card.length > 1;
        const partEither = se.accept && se.accept.total.length > 1;
        cps.push({ cat: 'Cardinality', label: `${sr.name}: ${lbl} end is ${cardEither ? `${te ? (te.card === 'one' ? 'ONE' : 'MANY') : 'ONE or MANY'} (either is fine: state your assumption)` : se.card === 'one' ? 'ONE (arrow)' : 'MANY (no arrow)'}`, hint: clue, done: !!cardOk });
        cps.push({ cat: 'Participation', label: `${sr.name}: ${lbl} participation is ${partEither ? `${te ? (te.total ? 'total' : 'partial') : 'total or partial'} (either is fine: state your assumption)` : se.total ? 'total (double line)' : 'partial (single line)'}`, hint: clue, done: !!partOk });
        if (te && !cardOk) { issues.push({ sev: 'warn', nodes: [cand.id], edges: [te.edgeId], text: `Check the cardinality at the ${stuLbl} end of “${cand.name}”. Read it from ONE occurrence on the other side. (Arrow = ONE)` }); badEdges.add(te.edgeId); relGood = false; }
        if (te && !partOk) { issues.push({ sev: 'warn', nodes: [cand.id], edges: [te.edgeId], text: `Check ${stuLbl}'s participation in “${cand.name}”. MUST every ${te.agg ? `“${nameOf(stu, te.entityId)}” (each instance of the wrapped relationship)` : nameOf(stu, te.entityId)} take part? (Double line = total)` }); badEdges.add(te.edgeId); relGood = false; }
        if (te && cardOk && partOk) okEdges.add(te.edgeId);
        if (te && se.role && !te.role && unique.length === 1) issues.push({ sev: 'info', nodes: [cand.id], edges: [te.edgeId], text: `Tip: give each link of a unary relationship a role name (e.g. ${sr.ends.map((x) => x.role).join(' / ')}). Click a link to set it.` });
      });
      if (relGood) ok.add(cand.id);
      checkOwnerAttrs(sr, cand, sr.name, [sr.name, cand.name], true);
    });
    if (!aggsChecked) checkAggs();
    (stu.aggregates || []).filter((g) => !usedAgg.has(g.id)).forEach((g) => {
      issues.push({ sev: 'warn', nodes: [g.id], text: `The aggregate around “${g.name}” isn't needed here. Aggregate only when another relationship must link to a whole relationship.` });
    });
    stu.relationships.filter((r) => !usedR.has(r.id)).forEach((r) => {
      issues.push({ sev: 'warn', nodes: [r.id], text: `Relationship “${r.name || '(unnamed)'}” doesn't match the scenario. Is it needed, and does it link the right entities?` });
    });

    /* ---- ISA ---- */
    sol.isas.forEach((si) => {
      const sup = entMap.get(si.superId);
      const subs = si.subIds.map((id) => entMap.get(id));
      const supName = nameOf(sol, si.superId);
      const subNames = si.subIds.map((id) => nameOf(sol, id));
      const clue = si.node.clue || '';
      const cand = sup && stu.isas.find((s) => s.superId === sup.id);
      const done = !!cand && subs.every((x) => x && cand.subIds.includes(x.id));
      cps.push({ cat: 'Specialisation', label: `${supName} ISA ${subNames.join(' / ')}`, hint: `Add an ISA triangle: connect it to ${supName} (the supertype) and to ${subNames.join(' and ')} (the subtypes).`, done });
      cps.push({ cat: 'Specialisation', label: `${supName} ISA is ${si.disjoint ? 'disjoint' : 'overlapping'}`, hint: clue, done: !!cand && cand.disjoint === si.disjoint });
      cps.push({ cat: 'Specialisation', label: `${supName} ISA is ${si.total ? 'total' : 'partial'}`, hint: clue, done: !!cand && cand.total === si.total });
      if (!cand && sup) {
        const flipped = stu.isas.find((s) => s.subIds.includes(sup.id));
        if (flipped) { issues.push({ sev: 'err', nodes: [flipped.id], text: `${sup.name} is the general entity here, so it should be the supertype. Change it in the ISA properties.` }); bad.add(flipped.id); }
      }
      if (cand) {
        if (cand.disjoint !== si.disjoint) issues.push({ sev: 'warn', nodes: [cand.id], text: `Can a ${supName} belong to more than one subtype at the same time? Check disjoint vs overlapping.` });
        if (cand.total !== si.total) issues.push({ sev: 'warn', nodes: [cand.id], text: `MUST every ${supName} be one of the subtypes? Check total vs partial.` });
        if (done && cand.disjoint === si.disjoint && cand.total === si.total) ok.add(cand.id);
      }
    });

    /* ---- leftover attributes: wrong owner or extra ---- */
    const stuAll = [...stu.attrMap.values()];
    pendingSol.forEach(({ sa, ownerLabel, isRel }) => {
      const misplaced = stuAll.find((a) => !usedA.has(a.id) && ERD.attrMatches(a.name, accept(sa), [ownerLabel]));
      if (misplaced) {
        usedA.add(misplaced.id);
        const where = nameOf(stu, misplaced.owner);
        issues.push({ sev: 'err', nodes: [misplaced.id], text: `“${misplaced.name}” is attached to ${where}, but it describes ${isRel ? `the “${ownerLabel}” relationship (it is a fact about the link itself)` : ownerLabel}. Move it.` });
        bad.add(misplaced.id);
      }
    });
    stuAll.filter((a) => !usedA.has(a.id) && a.name.trim()).forEach((a) => {
      issues.push({ sev: 'info', nodes: [a.id], text: `“${a.name}” on ${nameOf(stu, a.owner)} isn't asked for in the scenario. Fine if you state it as an assumption.` });
    });

    return finish();

    function finish() {
      const done = cps.filter((c) => c.done).length;
      const errs = issues.filter((i) => i.sev === 'err').length;
      bad.forEach((id) => ok.delete(id));
      badEdges.forEach((id) => okEdges.delete(id));
      return {
        cps, issues, ok, bad, okEdges, badEdges,
        progress: cps.length ? done / cps.length : 0,
        done, total: cps.length,
        complete: !!sol && cps.length > 0 && done === cps.length && errs === 0,
      };
    }
  };

  /* =========================== Relational =========================== */
  // stuRels: [{id, name, attrs:[{id, name, pk, fk, ref (student relation id)}]}]
  ERD.checkRelational = function (stuRels, expected) {
    const cps = [], issues = [];
    const status = new Map(); // stu rel id -> 'ok' | 'bad'
    const exp = expected.relations;
    const match = new Map(); // exp index -> stu rel
    const usedS = new Set();
    exp.forEach((er, i) => {
      const s = stuRels.find((r) => !usedS.has(r.id) && ERD.nameMatches(r.name, er.aliases.filter(Boolean)));
      if (s) { match.set(i, s); usedS.add(s.id); }
    });
    const stuToExp = () => new Map([...match].map(([i, s]) => [s.id, exp[i].name]));
    // signature fallback (e.g. "Rental" for "Rents")
    exp.forEach((er, i) => {
      if (match.has(i)) return;
      const s2e = stuToExp();
      const sig = [...new Set(er.attrs.filter((a) => a.fk).map((a) => a.fk))].sort().join('|');
      const s = stuRels.find((r) => {
        if (usedS.has(r.id) || !sig) return false;
        const ssig = [...new Set(r.attrs.filter((a) => a.fk && a.ref).map((a) => s2e.get(a.ref) || '?'))].sort().join('|');
        return ssig === sig;
      });
      if (s) { match.set(i, s); usedS.add(s.id); }
    });
    const s2e = stuToExp();
    const relName = (id) => (stuRels.find((r) => r.id === id) || {}).name || '?';

    // expected FK counts, then shift 1:1 "either side" FKs to where the student put them
    const fkCount = exp.map((er) => {
      const m = new Map();
      er.attrs.filter((a) => a.fk).forEach((a) => m.set(a.fk, (m.get(a.fk) || 0) + 1));
      return m;
    });
    const stuFkCount = (s) => {
      const m = new Map();
      s.attrs.filter((a) => a.fk).forEach((a) => {
        const t = a.ref ? (s2e.get(a.ref) || `“${relName(a.ref)}”`) : '(no target)';
        m.set(t, (m.get(t) || 0) + 1);
      });
      return m;
    };
    exp.forEach((er, i) => {
      er.attrs.filter((a) => a.flex).forEach((a) => {
        const s = match.get(i);
        const j = exp.findIndex((x) => x.name === a.flex);
        const partner = match.get(j);
        if (!partner || j < 0) return;
        const hasHere = s && (stuFkCount(s).get(a.fk) || 0) >= (fkCount[i].get(a.fk) || 0);
        const hasThere = (stuFkCount(partner).get(er.name) || 0) > (fkCount[j].get(er.name) || 0);
        if (!hasHere && hasThere) {
          fkCount[i].set(a.fk, fkCount[i].get(a.fk) - 1);
          fkCount[j].set(er.name, (fkCount[j].get(er.name) || 0) + 1);
        }
      });
    });

    exp.forEach((er, i) => {
      const s = match.get(i);
      const kindHint = {
        entity: `Every entity becomes a relation: ${er.name}.`,
        weak: `The weak entity ${er.name} becomes a relation that includes its owner's key.`,
        subtype: `The subtype ${er.name} becomes a relation keyed by its supertype's key.`,
        multivalued: `A multivalued attribute becomes its own relation: ${er.name}.`,
        bridge: `The M:N relationship becomes a bridge relation: ${er.name}.`,
        nary: `The N-ary relationship becomes its own relation: ${er.name}.`,
        aggregation: `The relationship with the aggregate becomes its own relation: ${er.name}. It holds the aggregate's key plus the other entity's key.`,
      }[er.kind];
      cps.push({ cat: 'Relations', label: `Relation: ${er.name}`, hint: kindHint, done: !!s });
      const plain = er.attrs.filter((a) => !a.fk);
      const fkTargets = fkCount[i];
      if (!s) {
        if (plain.length) cps.push({ cat: 'Attributes', label: `${er.name}: attributes`, hint: kindHint, done: false });
        cps.push({ cat: 'Primary keys', label: `${er.name}: primary key`, hint: kindHint, done: false });
        if ([...fkTargets.values()].some((v) => v > 0)) cps.push({ cat: 'Foreign keys', label: `${er.name}: foreign keys`, hint: kindHint, done: false });
        return;
      }
      let good = true;
      // attributes
      const usedAttr = new Set();
      const owner = [er.name];
      const missing = plain.filter((ea) => {
        const m = s.attrs.find((a) => !usedAttr.has(a.id) && !a.fk && ERD.attrMatches(a.name, [ea.name, ...(ea.alias || [])], owner));
        if (m) { usedAttr.add(m.id); return false; }
        return true;
      });
      if (plain.length) {
        cps.push({ cat: 'Attributes', label: `${er.name}: attributes`, hint: `${er.name} should contain: ${plain.map((a) => a.name).join(', ')}.`, done: !missing.length });
        if (missing.length && s.attrs.length) { issues.push({ sev: 'warn', rel: s.id, text: `${s.name}: ${missing.length} attribute${missing.length > 1 ? 's are' : ' is'} missing. Compare with the ERD.` }); good = false; }
      }
      s.attrs.filter((a) => !a.fk && !usedAttr.has(a.id) && a.name.trim()).forEach((a) => {
        const looksLikeFk = er.attrs.some((ea) => ea.fk && ERD.attrMatches(a.name, [ea.name], owner));
        if (looksLikeFk) { issues.push({ sev: 'err', rel: s.id, text: `${s.name}: “${a.name}” comes from another relation. Mark it as a foreign key (FK).` }); }
        else issues.push({ sev: 'err', rel: s.id, text: `${s.name}: “${a.name}” doesn't belong in this relation.` });
        good = false;
      });
      // foreign keys
      const sf = stuFkCount(s);
      const expFkTotal = [...fkTargets.values()].reduce((a, b) => a + b, 0);
      let fkOk = true;
      const targets = new Set([...fkTargets.keys(), ...sf.keys()]);
      targets.forEach((t) => {
        const e = fkTargets.get(t) || 0, g = sf.get(t) || 0;
        if (e === g) return;
        fkOk = false;
        if (t === '(no target)') issues.push({ sev: 'warn', rel: s.id, text: `${s.name}: pick which relation each foreign key references.` });
        else if (e === 0) issues.push({ sev: 'err', rel: s.id, text: `${s.name} shouldn't have a foreign key referencing ${t}.` });
        else if (g < e) issues.push({ sev: 'warn', rel: s.id, text: `${s.name} is missing ${e - g === 1 && e === 1 ? 'a foreign key' : `${e - g} foreign key attribute${e - g > 1 ? 's' : ''}`}. Which relation does it depend on?` });
        else issues.push({ sev: 'err', rel: s.id, text: `${s.name} has too many foreign key attributes referencing ${t}.` });
      });
      if (expFkTotal) cps.push({ cat: 'Foreign keys', label: `${er.name}: foreign keys`, hint: `${er.name} needs ${[...fkTargets].filter(([, v]) => v).map(([t, v]) => `${v > 1 ? v + ' FK attributes' : 'an FK'} referencing ${t}`).join(' and ')}.`, done: fkOk });
      if (!fkOk) good = false;
      // primary key
      const expPkPlain = er.attrs.filter((a) => a.pk && !a.fk);
      const expPkFk = new Map();
      er.attrs.filter((a) => a.pk && a.fk).forEach((a) => expPkFk.set(a.fk, (expPkFk.get(a.fk) || 0) + 1));
      const stuPk = s.attrs.filter((a) => a.pk);
      const stuPkPlain = stuPk.filter((a) => !a.fk);
      const stuPkFk = new Map();
      stuPk.filter((a) => a.fk).forEach((a) => { const t = s2e.get(a.ref) || '?'; stuPkFk.set(t, (stuPkFk.get(t) || 0) + 1); });
      const plainOk = expPkPlain.length === stuPkPlain.length && expPkPlain.every((ea) => stuPkPlain.some((a) => ERD.attrMatches(a.name, [ea.name, ...(ea.alias || [])], owner)));
      const fkPkOk = [...new Set([...expPkFk.keys(), ...stuPkFk.keys()])].every((t) => (expPkFk.get(t) || 0) === (stuPkFk.get(t) || 0));
      const pkOk = plainOk && fkPkOk;
      const pkDesc = [...expPkPlain.map((a) => a.name), ...er.attrs.filter((a) => a.pk && a.fk).map((a) => a.name)];
      cps.push({ cat: 'Primary keys', label: `${er.name}: primary key`, hint: `The primary key of ${er.name} is (${pkDesc.join(', ')}).`, done: pkOk });
      if (!pkOk && s.attrs.length) {
        good = false;
        issues.push({ sev: 'warn', rel: s.id, text: stuPk.length ? `${s.name}: the primary key isn't right yet.${pkDesc.length > 1 ? ' Should it be composite?' : ''}` : `${s.name}: underline its primary key (tick PK).` });
      }
      status.set(s.id, good && pkOk ? 'ok' : 'bad');
    });
    stuRels.filter((r) => !usedS.has(r.id)).forEach((r) => {
      issues.push({ sev: 'warn', rel: r.id, text: `Relation “${r.name || '(unnamed)'}” doesn't match anything in the ERD.` });
      status.set(r.id, 'bad');
    });
    const done = cps.filter((c) => c.done).length;
    const errs = issues.filter((x) => x.sev === 'err').length;
    return { cps, issues, status, done, total: cps.length, progress: cps.length ? done / cps.length : 0, complete: cps.length > 0 && done === cps.length && errs === 0 };
  };
})();
