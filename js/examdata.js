/* ERD Quest — final exam: question pools for every topic and a seeded exam builder.
   Every attempt draws different questions (and shuffles the options) from the pools, but the same seed always rebuilds the same paper.
   Sections follow the CMP2018 syllabus and the past papers: ERDs & relational notation, relational model & normalization,
   relational algebra, alternatives to databases (JSON, XML, NoSQL), and SQL. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const X = (ERD.EXAM = ERD.EXAM || {});

  X.SECTIONS = [
    { id: 'A', title: 'ERDs & Relational Notation' },
    { id: 'B', title: 'Relational Model & Normalization' },
    { id: 'C', title: 'Relational Algebra' },
    { id: 'D', title: 'Alternatives: JSON, XML & NoSQL' },
    { id: 'E', title: 'SQL' },
  ];

  /* ---------------- seeded random ---------------- */
  X.rng = function (seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (arr, n, r) => shuffle(arr, r).slice(0, n);

  const mc = (q, options, correct, why, snippet) => ({ kind: 'mcq', text: q, options, correct, why, snippet });

  /** turn the questions of the concept levels into exam multiple-choice items */
  const LEADS = {
    'c-deps': 'In <b>StaffProject(StaffID, ProjCode, ProjBudget, Hours, StaffName, DeptNum, DeptName)</b> with primary key <b>(StaffID, ProjCode)</b>, what kind of dependency is this?<br>',
    'c-anomaly': 'A table with primary key (StaffID, ProjectCode) stores staff, projects and departments together. Which anomaly is described?<br>',
    'c-data': 'Is this data structured, semi-structured or unstructured?<br>',
    'c-types': 'Which type of NoSQL database fits best?<br>',
  };
  const fromLevels = (ids) => {
    const out = [];
    (ERD.DBT_LEVELS || []).filter((l) => ids.includes(l.id) && l.kind === 'quiz').forEach((L) => L.questions.forEach((q) => {
      out.push(mc(`${LEADS[L.id] || ''}${q.q}`, q.options || L.options, q.correct, q.why, q.snippet));
    }));
    return out;
  };

  /* ---------------- A: ERDs and relational notation ---------------- */
  const POOL_A = [
    mc('A <b>many-to-many</b> relationship between Student and Course is mapped to a relational schema as…', ['An extra column in Student', 'An extra column in Course', 'A separate bridge relation holding both keys', 'Nothing: many-to-many cannot be stored'], 2, 'M:N becomes a bridge (associative) relation whose primary key combines the two foreign keys.'),
    mc('The primary key of a <b>weak entity</b> relation is…', ['Its discriminator alone', 'The owner\'s primary key plus its discriminator', 'Any one of its attributes', 'A new surrogate ID only'], 1, 'A weak entity borrows its owner\'s key, which together with the discriminator identifies it.'),
    mc('In the CMP2018 notation, an <b>arrow</b> on the line between a relationship and an entity means…', ['Many', 'One', 'Total participation', 'A weak entity'], 1, 'Arrow = ONE, no arrow = MANY.'),
    mc('A <b>double line</b> between an entity and a relationship means…', ['Cardinality one', 'Total (mandatory) participation', 'The entity is weak', 'The attribute is derived'], 1, 'Double line = every instance must take part (total participation).'),
    mc('A <b>multivalued</b> attribute (e.g. several phone numbers) is mapped to…', ['An extra column in the entity relation', 'Its own relation holding the owner\'s key and the value', 'A composite key in the owner', 'Nothing: it is ignored'], 1, 'Multivalued attributes get their own relation with the owner\'s key as a foreign key.'),
    mc('For a <b>1:M</b> relationship, the foreign key is placed…', ['On the "many" side', 'On the "one" side', 'In a new relation, always', 'Nowhere'], 0, 'Each "many" row points to its single "one" row, so the foreign key lives on the many side.'),
    mc('A <b>derived</b> attribute such as Age (calculated from DateOfBirth) is…', ['Stored as a normal column', 'Not stored; it is calculated when needed', 'Stored as a multivalued attribute', 'Used as the primary key'], 1, 'Derived attributes are not stored. Storing them risks inconsistency.'),
    mc('In a specialisation (ISA) hierarchy, the relation for a <b>subtype</b> is keyed by…', ['A brand-new surrogate key', 'The supertype\'s primary key', 'Its discriminator', 'It has no key'], 1, 'The subtype carries the supertype\'s primary key, as both its PK and an FK.'),
    mc('A specialisation that is <b>total and disjoint</b> means every supertype instance belongs to…', ['Exactly one subtype', 'At least one subtype, possibly several', 'No subtype', 'All subtypes at once'], 0, 'Total = at least one; disjoint = at most one; together exactly one.'),
    mc('<b>Aggregation</b> is used when…', ['An attribute is made of parts', 'A relationship itself must take part in another relationship', 'An entity has no key', 'A relationship has no attributes'], 1, 'Aggregation lets a whole relationship be treated like an entity so another relationship can link to it.'),
    mc('A <b>unary (recursive)</b> relationship, such as Employee supervises Employee, is mapped by…', ['A foreign key in the same relation that refers back to its own primary key', 'A second copy of the Employee table', 'Dropping the relationship', 'A multivalued attribute'], 0, 'For example Employee(empID, …, supervisor) with Foreign Key supervisor references Employee.'),
  ];

  /* ---------------- B: relational model and normalization ---------------- */
  const POOL_B = [
    mc('A decomposition is <b>lossless</b> if…', ['No attribute appears in two tables', 'Joining the pieces gives back exactly the original rows', 'Every piece has a primary key', 'Every piece is in BCNF'], 1, 'Lossless means the natural join of the pieces reproduces the original relation (no spurious rows).'),
    mc('If <b>every attribute</b> of a relation is part of some candidate key, the relation is…', ['Not necessarily in 2NF', 'In 3NF at least', 'Always in BCNF', 'Only in 1NF'], 1, 'There are no non-prime attributes, so 2NF and 3NF cannot be violated. BCNF still can be.'),
    mc('Which row breaks <b>entity integrity</b> in Student(<u>StudentID</u>, Name)?', ['(NULL, "Marcus")', '(2003, NULL)', '(2001, "Alicia")', 'None of them'], 0, 'A primary key value can never be NULL. A NULL in a non-key column is fine.'),
    mc('Employee has DeptID as a foreign key to Department. The row (E101, Ryan, D05) is added but D05 is not in Department. This breaks…', ['Referential integrity', 'Entity integrity', 'First normal form', 'Nothing: it is allowed'], 0, 'A foreign key must match an existing primary key value (or be NULL).'),
  ];
  const POOL_B_Q = () => [...POOL_B, ...fromLevels(['c-keys', 'c-anomaly', 'c-deps', 'c-nf'])];
  const fmt = (a) => `{${a.join(', ')}}`;
  function genKey(L, r, marks) {
    const N = ERD.Norm, an = N.analyse(L.attrs, L.fds, L.mvds);
    const correct = an.keys[Math.floor(r() * an.keys.length)];
    const isKeyish = (s) => L.attrs.every((a) => N.closure(s, L.fds).has(a));
    const pool = N.subsets(L.attrs).filter((s) => !isKeyish(s) && s.length <= 3);
    const wrong = pick(pool, 3, r).map(fmt);
    const opts = shuffle([fmt(correct), ...wrong], r);
    const deps = [...L.fds.map(N.fdText), ...L.mvds.map(N.mvdText)];
    return { kind: 'mcq', marks, text: `Relation <b>R(${L.attrs.join(', ')})</b> obeys these dependencies:<br><code>${deps.join('; ') || '(none)'}</code><br>Which set of attributes is a <b>candidate key</b> of R?`, options: opts, correct: opts.indexOf(fmt(correct)), why: `The closure of ${fmt(correct)} contains every attribute, and removing anything breaks that.` };
  }
  function genNF(L, r, marks) {
    const N = ERD.Norm, an = N.analyse(L.attrs, L.fds, L.mvds);
    const opts = ['1NF', '2NF', '3NF', 'BCNF', '4NF'];
    const deps = [...L.fds.map(N.fdText), ...L.mvds.map(N.mvdText)];
    return { kind: 'mcq', marks, text: `Relation <b>R(${L.attrs.join(', ')})</b> obeys these dependencies:<br><code>${deps.join('; ') || '(none)'}</code><br>Candidate key(s): ${an.keys.map(fmt).join(' and ')}. What is the <b>highest normal form</b> R is in?`, options: opts, correct: opts.indexOf(an.nf), why: N.explain(an) };
  }

  /* ---------------- C: relational algebra (typed answers, graded on two datasets) ---------------- */
  const POOL_C = [
    { q: 'List the <b>names of students in Year 1</b>.', answer: 'π[Name](σ[Year=1](Student))' },
    { q: 'List the <b>names of students enrolled in course C2</b>.', answer: "π[Name](Student ⋈ σ[CID='C2'](Enrol))" },
    { q: 'List the <b>IDs of students who scored 90 or more</b> in some course.', answer: 'π[SID](σ[Grade>=90](Enrol))' },
    { q: 'List the <b>names of students who are not enrolled in any course</b>.', answer: 'π[Name](Student ⋈ (π[SID](Student) − π[SID](Enrol)))' },
    { q: 'List the <b>course IDs taken by both student 1 and student 2</b>.', answer: 'π[CID](σ[SID=1](Enrol)) ∩ π[CID](σ[SID=2](Enrol))' },
    { q: 'List each <b>student name with the title of every course they take</b> (columns Name, Title).', answer: 'π[Name, Title](Student ⋈ Enrol ⋈ Course)' },
  ];

  /* ---------------- D: alternatives to databases ---------------- */
  const D_JSON = ['j-write', 'j-people', 'j-course', 'j-group', 'j-embed'];
  const D_XML = ['x-write', 'x-order', 'x-course', 'x-group'];
  const POOL_D_MCQ = () => [
    mc('Which of these is <b>valid JSON</b>?', ['{ a: 1 }', "{ 'a': 1 }", '{ "a": 1, }', '{ "a": 1, "b": [1, 2] }'], 3, 'Keys need double quotes, and no trailing comma is allowed.'),
    mc('Which statement about <b>XML</b> is true?', ['A document must have exactly one root element', 'Attribute values need no quotes', 'Tag names are case-insensitive', 'Closing tags are optional'], 0, 'Well-formed XML has one root, quoted attributes, case-sensitive tags and every tag closed.'),
    ...fromLevels(['c-data', 'c-nosql', 'c-types', 'c-mongo', 'c-jx']),
  ];

  /* ---------------- E: SQL ---------------- */
  const E_QUERY = ['s-select', 's-order', 's-join', 's-agg', 's-left', 's-having', 's-max', 's-notin', 's-self'];
  const E_CHANGE = ['s-update', 's-delete', 's-insert', 's-create', 's-alter', 's-view'];
  const POOL_E_SQL = [
    mc('Which of these is a <b>DDL</b> (data definition) statement?', ['CREATE TABLE', 'INSERT', 'UPDATE', 'SELECT'], 0, 'DDL defines structure (CREATE, ALTER, DROP). DML works with the data (INSERT, UPDATE, DELETE, SELECT).'),
    mc('Which of these is a <b>DML</b> (data manipulation) statement?', ['UPDATE', 'ALTER TABLE', 'CREATE VIEW', 'DROP TABLE'], 0, 'UPDATE changes rows. The others change the structure of the database.'),
    mc('Which join keeps <b>every row of the left table</b>, even with no match on the right?', ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'NATURAL JOIN'], 1, 'LEFT (OUTER) JOIN pads unmatched left rows with NULLs.'),
    mc('In SQL, <b>HAVING</b> filters…', ['Rows before grouping', 'Groups after aggregation', 'Columns', 'Tables'], 1, 'WHERE filters rows; HAVING filters the groups produced by GROUP BY.'),
    mc('<code>COUNT(Grade)</code> differs from <code>COUNT(*)</code> because it ignores…', ['Duplicate values', 'NULL values', 'Zero values', 'Text values'], 1, 'COUNT(column) counts only non-NULL values; COUNT(*) counts rows.'),
    mc('A <b>foreign key</b> constraint enforces…', ['Uniqueness of the column', 'Referential integrity', 'Sorted order', 'Faster searching'], 1, 'Every foreign key value must match an existing key in the referenced table (or be NULL).'),
    mc('In SQL, <code>NULL = NULL</code> evaluates to…', ['TRUE', 'FALSE', 'UNKNOWN', '0'], 2, 'Comparisons with NULL are UNKNOWN. Use IS NULL to test for it.'),
    mc('A plain <code>SELECT</code> (without DISTINCT) can return duplicate rows. This is why SQL is called a…', ['Bag (multiset) language', 'Set language', 'Tree language', 'Graph language'], 0, 'Relational algebra removes duplicates (sets); SQL keeps them unless you ask for DISTINCT.'),
    mc('Which pattern finds last names that <b>contain</b> "Pen" anywhere?', ["LIKE '%Pen%'", "= 'Pen'", "LIKE 'Pen'", "IN ('Pen')"], 0, '% matches any number of characters.'),
  ];

  /* ---------------- builder ---------------- */
  /** @returns an array of questions: { id, sec, kind, marks, text, … } */
  X.build = function (seed) {
    const r = X.rng(seed);
    const qs = [];
    const add = (sec, q, marks) => qs.push({ ...q, sec, marks: marks || q.marks || 5 });
    const mcqs = (arr, n, sec, marks) => pick(arr, n, r).forEach((q) => {
      const order = shuffle(q.options.map((_, i) => i), r);
      add(sec, { ...q, options: order.map((i) => q.options[i]), correct: order.indexOf(q.correct) }, marks);
    });

    mcqs(POOL_A, 4, 'A');

    const nl = ERD.NORM_LEVELS;
    add('B', genKey(pick(nl, 1, r)[0], r, 5), 5);
    add('B', genNF(pick(nl, 1, r)[0], r, 5), 5);
    mcqs(POOL_B_Q(), 2, 'B');

    const marksC = [6, 7, 7];
    pick(POOL_C, 3, r).forEach((q, i) => add('C', { kind: 'ra', text: q.q, answer: q.answer }, marksC[i]));

    const lv = (id) => ERD.SEMI_LEVELS.find((l) => l.id === id);
    const jl = lv(pick(D_JSON, 1, r)[0]), xl = lv(pick(D_XML, 1, r)[0]);
    add('D', { kind: 'json', text: jl.prompt, answer: jl.answer }, 6);
    add('D', { kind: 'xml', text: xl.prompt, answer: xl.answer, requireDeclaration: !!xl.requireDeclaration }, 6);
    mcqs(POOL_D_MCQ(), 2, 'D', 4);

    const sl = (id) => ERD.SQL_LEVELS.find((l) => l.id === id);
    const ql = sl(pick(E_QUERY, 1, r)[0]), cl = sl(pick(E_CHANGE, 1, r)[0]);
    add('E', { kind: 'sql', text: ql.prompt, level: ql.id }, 6);
    add('E', { kind: 'sql', text: cl.prompt, level: cl.id }, 6);
    mcqs(POOL_E_SQL, 2, 'E', 4);

    qs.forEach((q, i) => { q.id = i + 1; });
    return qs;
  };
})();
