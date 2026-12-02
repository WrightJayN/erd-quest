/* ERD Quest — normalization engine: closures, keys, normal forms (1NF to 4NF), lossless join (chase with FDs and MVDs),
   dependency preservation and key (PK/FK) checking.
   Attributes are strings. A functional dependency is { lhs: [attrs], rhs: [attrs] }; a multi-valued dependency X ->> Y has the same shape. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const N = (ERD.Norm = ERD.Norm || {});

  /** 'A,B -> C' → { lhs:['A','B'], rhs:['C'] }; 'A ->> B' works too */
  N.parseFD = (s) => {
    const [l, r] = s.split(/->>?/).map((x) => x.split(',').map((a) => a.trim()).filter(Boolean));
    return { lhs: l, rhs: r };
  };
  N.fdText = (fd) => `${fd.lhs.join(', ')} → ${fd.rhs.join(', ')}`;
  N.mvdText = (m) => `${m.lhs.join(', ')} →→ ${m.rhs.join(', ')}`;

  N.closure = function (attrs, fds) {
    const set = new Set(attrs);
    let grew = true;
    while (grew) {
      grew = false;
      fds.forEach((fd) => {
        if (fd.lhs.every((a) => set.has(a))) fd.rhs.forEach((a) => { if (!set.has(a)) { set.add(a); grew = true; } });
      });
    }
    return set;
  };

  /** every non-empty subset of a list (fine for the small tables used here) */
  const subsets = (list) => {
    const out = [];
    for (let m = 1; m < 1 << list.length; m++) out.push(list.filter((_, i) => m & (1 << i)));
    return out;
  };
  N.subsets = subsets;
  const isSub = (a, b) => a.every((x) => b.includes(x)); // a ⊆ b
  const sameSet = (a, b) => a.length === b.length && isSub(a, b);

  /** minimal sets X ⊆ S with closure(X) ⊇ S */
  N.candidateKeys = function (S, fds) {
    const keys = [];
    subsets(S).sort((a, b) => a.length - b.length).forEach((X) => {
      if (keys.some((k) => isSub(k, X))) return;
      const c = N.closure(X, fds);
      if (S.every((a) => c.has(a))) keys.push(X);
    });
    return keys;
  };

  /**
   * Analyse a relation S (a subset of the full attribute set) under the dependencies fds (which may mention attributes
   * outside S: closures are taken over all of them and then restricted to S, i.e. projected) and the multi-valued
   * dependencies mvds. A BCNF relation with no non-trivial MVD violation is in 4NF.
   * @returns {{ nf: '1NF'|'2NF'|'3NF'|'BCNF'|'4NF', keys, prime, violations: [{type, lhs, rhs}], mvdViolations: [{lhs, y, z}] }}
   */
  N.analyse = function (S, fds, mvds) {
    const keys = N.candidateKeys(S, fds);
    const prime = new Set(keys.flat());
    const viol = [];
    subsets(S).forEach((X) => {
      const C = N.closure(X, fds);
      if (S.every((a) => C.has(a))) return; // X is a superkey
      const rhs = S.filter((a) => C.has(a) && !X.includes(a));
      if (!rhs.length) return;
      // report only attributes not already determined by a smaller left-hand side
      const fresh = rhs.filter((a) => !subsets(X).some((Y) => Y.length < X.length && N.closure(Y, fds).has(a)));
      fresh.forEach((a) => {
        let type;
        if (prime.has(a)) type = 'bcnf';
        else if (keys.some((k) => isSub(X, k))) type = 'partial';
        else type = 'transitive';
        viol.push({ type, lhs: X, rhs: [a] });
      });
    });
    // merge by (type, lhs)
    const merged = [];
    viol.forEach((v) => {
      const m = merged.find((x) => x.type === v.type && x.lhs.join() === v.lhs.join());
      if (m) m.rhs.push(...v.rhs); else merged.push({ ...v, rhs: [...v.rhs] });
    });
    let nf = 'BCNF';
    if (merged.some((v) => v.type === 'partial')) nf = '1NF';
    else if (merged.some((v) => v.type === 'transitive')) nf = '2NF';
    else if (merged.some((v) => v.type === 'bcnf')) nf = '3NF';
    // multi-valued dependencies: X ->> Y applies inside S when X ⊆ S and Y∩S is non-empty; it is a violation
    // when there is a third independent group of attributes and X is not a superkey of S
    const mvdViolations = [];
    if (nf === 'BCNF') {
      (mvds || []).forEach((m) => {
        if (!isSub(m.lhs, S)) return;
        const y = m.rhs.filter((a) => S.includes(a) && !m.lhs.includes(a));
        const z = S.filter((a) => !m.lhs.includes(a) && !y.includes(a));
        if (!y.length || !z.length) return;
        const C = N.closure(m.lhs, fds);
        if (S.every((a) => C.has(a))) return;
        mvdViolations.push({ lhs: m.lhs, y, z });
      });
      if (!mvdViolations.length) nf = '4NF';
    }
    return { nf, keys, prime, violations: merged, mvdViolations };
  };
  N.NF_RANK = { '1NF': 1, '2NF': 2, '3NF': 3, BCNF: 4, '4NF': 5 };

  /** plain-English reason a relation is not in the next normal form up */
  N.explain = function (analysis) {
    const v = analysis.violations;
    const t = (x) => `${x.lhs.join(', ')} → ${x.rhs.join(', ')}`;
    const keyTxt = analysis.keys.map((k) => `{${k.join(', ')}}`).join(' or ');
    if (analysis.nf === '1NF') {
      const p = v.filter((x) => x.type === 'partial');
      return `Not in 2NF: ${p.map((x) => `${t(x)} depends on only part of the key ${keyTxt}`).join('; ')} (a partial dependency).`;
    }
    if (analysis.nf === '2NF') {
      const p = v.filter((x) => x.type === 'transitive');
      return `Not in 3NF: ${p.map((x) => `${t(x)}: ${x.lhs.join(', ')} isn't a key, so a non-key attribute depends on a non-key (a transitive dependency)`).join('; ')}.`;
    }
    if (analysis.nf === '3NF') {
      const p = v.filter((x) => x.type === 'bcnf');
      return `Not in BCNF: ${p.map((x) => `${t(x)}: ${x.lhs.join(', ')} determines something but isn't a key`).join('; ')}.`;
    }
    if (analysis.nf === 'BCNF' && analysis.mvdViolations.length) {
      const m = analysis.mvdViolations[0];
      return `Not in 4NF: ${m.lhs.join(', ')} →→ ${m.y.join(', ')} and ${m.lhs.join(', ')} →→ ${m.z.join(', ')} are independent multi-valued dependencies, so every combination gets repeated.`;
    }
    return 'No violations: every determinant is a key and there are no multi-valued dependencies.';
  };

  /** chase test: does joining the pieces always give back the original relation? (uses FDs and MVDs) */
  N.lossless = function (attrs, parts, fds, mvds) {
    if (!parts.length) return false;
    let rows = parts.map((p, i) => attrs.map((a, j) => (p.includes(a) ? `a${j}` : `b${i}_${j}`)));
    const key = (r) => r.join('|');
    let changed = true, guard = 0;
    while (changed && guard++ < 50) {
      changed = false;
      fds.forEach((fd) => {
        const L = fd.lhs.map((a) => attrs.indexOf(a)), R = fd.rhs.map((a) => attrs.indexOf(a));
        if (L.some((i) => i < 0) || R.some((i) => i < 0)) return;
        for (let x = 0; x < rows.length; x++) {
          for (let y = x + 1; y < rows.length; y++) {
            if (!L.every((i) => rows[x][i] === rows[y][i])) continue;
            R.forEach((i) => {
              const u = rows[x][i], w = rows[y][i];
              if (u === w) return;
              const keep = u.startsWith('a') ? u : w.startsWith('a') ? w : u, drop = keep === u ? w : u;
              rows.forEach((r) => r.forEach((s, k) => { if (s === drop) r[k] = keep; }));
              changed = true;
            });
          }
        }
      });
      (mvds || []).forEach((m) => {
        const L = m.lhs.map((a) => attrs.indexOf(a)), Y = m.rhs.map((a) => attrs.indexOf(a));
        if (L.some((i) => i < 0) || Y.some((i) => i < 0)) return;
        const seen = new Set(rows.map(key));
        const add = [];
        for (let x = 0; x < rows.length; x++) {
          for (let y = 0; y < rows.length; y++) {
            if (x === y || !L.every((i) => rows[x][i] === rows[y][i])) continue;
            // new row: X and Y from row x, everything else from row y
            const r = rows[y].map((s, i) => (L.includes(i) || Y.includes(i) ? rows[x][i] : s));
            if (!seen.has(key(r))) { seen.add(key(r)); add.push(r); }
          }
        }
        if (add.length) { rows = rows.concat(add); changed = true; }
      });
    }
    return rows.some((r) => r.every((s, j) => s === `a${j}`));
  };

  /** which original dependencies can no longer be enforced inside a single table? */
  N.lostFDs = function (parts, fds) {
    return fds.filter((fd) => {
      const Z = new Set(fd.lhs);
      let grew = true;
      while (grew) {
        grew = false;
        parts.forEach((P) => {
          const c = N.closure([...Z].filter((a) => P.includes(a)), fds);
          P.forEach((a) => { if (c.has(a) && !Z.has(a)) { Z.add(a); grew = true; } });
        });
      }
      return !fd.rhs.every((a) => Z.has(a));
    });
  };

  /** the primary key to expect for each part (the student's choice if it is a valid candidate key, else the first one) */
  function chosenKeys(level, parts) {
    return parts.map((p) => {
      const keys = N.candidateKeys(p.attrs, level.fds);
      const own = (p.pk || []).length ? keys.find((k) => sameSet(k, p.pk)) : null;
      return own || keys[0] || [];
    });
  }
  /** attributes of part i that should be foreign keys: the key of another part that is contained in it */
  function expectedFK(parts, keys, i) {
    const fk = new Set();
    parts.forEach((q, j) => {
      if (j === i || !keys[j].length) return;
      if (sameSet(keys[j], keys[i])) return;                    // two pieces with the same key are a 1:1 split, not a link
      if (isSub(keys[j], parts[i].attrs)) keys[j].forEach((a) => fk.add(a));
    });
    return [...fk];
  }
  /** model keys for a decomposition: [{ pk, fk }] per part */
  N.expectedKeys = function (level, parts) {
    const keys = chosenKeys(level, parts);
    return parts.map((p, i) => ({ pk: keys[i], fk: expectedFK(parts, keys, i) }));
  };

  /**
   * Check a student's decomposition against a level.
   * @param level  { attrs, fds (parsed), mvds?, target }
   * @param parts  [{ name, attrs:[...], pk?:[...], fk?:[...] }]
   */
  N.checkDecomposition = function (level, parts) {
    const all = level.attrs, mvds = level.mvds || [];
    const used = new Set(parts.flatMap((p) => p.attrs));
    const missing = all.filter((a) => !used.has(a));
    const real = parts.filter((p) => p.attrs.length);
    const infos = real.map((p) => ({ part: p, an: N.analyse(p.attrs, level.fds, mvds) }));
    const need = N.NF_RANK[level.target];
    const allNF = infos.length > 0 && infos.every((i) => N.NF_RANK[i.an.nf] >= need);
    const contained = real.filter((p, i) => real.some((q, j) => i !== j && p.attrs.every((a) => q.attrs.includes(a)) && (p.attrs.length < q.attrs.length || i > j)));
    const lossless = !missing.length && N.lossless(all, real.map((p) => p.attrs), level.fds, mvds);
    const lost = N.lostFDs(real.map((p) => p.attrs), level.fds);
    // keys
    const keys = chosenKeys(level, real);
    const pkOk = real.map((p, i) => (p.pk || []).length > 0 && N.candidateKeys(p.attrs, level.fds).some((k) => sameSet(k, p.pk)));
    const fkOk = real.map((p, i) => sameSet(p.fk || [], expectedFK(real, keys, i)));
    const keyHints = real.map((p, i) => ({
      part: p,
      pk: pkOk[i] ? '' : (p.pk || []).length ? 'This is not a candidate key of the table (it must identify every row and have nothing extra).' : 'Mark the primary key.',
      fk: fkOk[i] ? '' : `Foreign keys: ${expectedFK(real, keys, i).length ? 'mark the attribute(s) that point to another table\'s key' : 'this table needs none'}.`,
    }));
    const cps = [
      { label: 'Every attribute is placed in a table', done: !missing.length && real.length > 0, hint: missing.length ? `Not placed yet: ${missing.join(', ')}.` : '' },
      { label: `Every table is in ${level.target}${level.target === '4NF' ? ' (at least)' : ''}`, done: allNF, hint: '' },
      { label: 'No table is a copy of (or inside) another', done: real.length > 0 && !contained.length, hint: contained.length ? `${contained.map((p) => p.name || '(unnamed)').join(', ')} is already contained in another table.` : '' },
      { label: 'Lossless join: re-joining the tables gives back the original', done: lossless, hint: '' },
      { label: 'Each table has the right primary key marked', done: real.length > 0 && pkOk.every(Boolean), hint: '' },
      { label: 'Foreign keys are marked (the attributes that link to another table\'s key)', done: real.length > 0 && !missing.length && fkOk.every(Boolean), hint: '' },
    ];
    if (level.target === '3NF') cps.push({ label: 'Dependency preserving: every rule can still be checked inside one table', done: real.length > 0 && !missing.length && !lost.length, hint: lost.length ? `Rule(s) split across tables: ${lost.map(N.fdText).join('; ')}.` : '' });
    return { cps, infos, missing, contained, lossless, lost, keyHints, complete: cps.every((c) => c.done) };
  };
})();
