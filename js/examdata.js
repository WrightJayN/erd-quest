/* ERD Quest — final exam: question pools for every topic and a seeded exam builder.
   Every attempt draws different questions (and shuffles the options) from the pools, but the same seed always rebuilds the same paper. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const X = (ERD.EXAM = ERD.EXAM || {});

  X.SECTIONS = [
    { id: 'A', title: 'ERDs & Relational Notation' },
    { id: 'B', title: 'Normalization' },
    { id: 'C', title: 'Relational Algebra' },
    { id: 'D', title: 'JSON & XML' },
    { id: 'E', title: 'Database Systems & SQL' },
  ];

  /* ---------------- seeded random ---------------- */
  X.rng = function (seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (arr, n, r) => shuffle(arr, r).slice(0, n);

  const mc = (q, options, correct, why, snippet) => ({ kind: 'mcq', text: q, options, correct, why, snippet });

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
  ];

  /* ---------------- B: normalization ---------------- */
  const POOL_B = [
    mc('Deleting the last employee of a department also wipes out the department\'s name and phone. This is a…', ['Update anomaly', 'Insert anomaly', 'Delete anomaly', 'Key violation'], 2, 'Losing facts you meant to keep because of an unrelated delete is a delete anomaly.'),
    mc('A <b>partial dependency</b> (an attribute depending on part of a composite key) violates…', ['1NF', '2NF', '3NF', 'Only BCNF'], 1, '2NF forbids non-key attributes depending on part of a candidate key.'),
    mc('BCNF requires that for every non-trivial dependency X → Y…', ['X is a superkey', 'Y is part of a key', 'X is a single attribute', 'Y is a single attribute'], 0, 'Every determinant must be a (super)key.'),
    mc('A decomposition is <b>lossless</b> if…', ['No attribute appears in two tables', 'Joining the pieces gives back exactly the original rows', 'Every piece has a primary key', 'Every piece is in BCNF'], 1, 'Lossless means the natural join of the pieces reproduces the original relation (no spurious rows).'),
    mc('Which describes a <b>transitive dependency</b>?', ['A non-key attribute depends on part of the key', 'Key → X and X → Y, where X is not a key and Y is a non-key attribute', 'Two keys determine each other', 'An attribute has several values'], 1, 'A chain key → X → Y through a non-key X is transitive and breaks 3NF.'),
    mc('If <b>every attribute</b> of a relation is part of some candidate key, the relation is…', ['Not necessarily in 2NF', 'In 3NF at least', 'Always in BCNF', 'Only in 1NF'], 1, 'There are no non-prime attributes, so 2NF and 3NF cannot be violated. BCNF still can be.'),
  ];
  const fmt = (a) => `{${a.join(', ')}}`;
  function genKey(L, r, marks) {
    const N = ERD.Norm, an = N.analyse(L.attrs, L.fds);
    const correct = an.keys[Math.floor(r() * an.keys.length)];
    const isKeyish = (s) => L.attrs.every((a) => N.closure(s, L.fds).has(a));
    const pool = N.subsets(L.attrs).filter((s) => !isKeyish(s) && s.length <= 3);
    const wrong = pick(pool, 3, r).map(fmt);
    const opts = shuffle([fmt(correct), ...wrong], r);
    return { kind: 'mcq', marks, text: `Relation <b>R(${L.attrs.join(', ')})</b> obeys these dependencies:<br><code>${L.fds.map(N.fdText).join('; ')}</code><br>Which set of attributes is a <b>candidate key</b> of R?`, options: opts, correct: opts.indexOf(fmt(correct)), why: `The closure of ${fmt(correct)} contains every attribute, and removing anything breaks that.`, pre: true };
  }
  function genNF(L, r, marks) {
    const N = ERD.Norm, an = N.analyse(L.attrs, L.fds);
    const opts = ['1NF', '2NF', '3NF', 'BCNF'];
    return { kind: 'mcq', marks, text: `Relation <b>R(${L.attrs.join(', ')})</b> obeys these dependencies:<br><code>${L.fds.map(N.fdText).join('; ')}</code><br>Candidate key(s): ${an.keys.map(fmt).join(' and ')}. What is the <b>highest normal form</b> R is in?`, options: opts, correct: opts.indexOf(an.nf), why: N.explain(an), pre: true };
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

  /* ---------------- D: JSON & XML ---------------- */
  const SHOP = `{
  "store": "Corner Shop",
  "products": [
    { "name": "Pen", "price": 2.5, "tags": ["office"], "stock": 120 },
    { "name": "Stapler", "price": 12, "tags": ["office"], "stock": 8 },
    { "name": "Folder", "price": 1.2, "tags": ["office", "school"], "stock": 300 },
    { "name": "Calculator", "price": 18, "tags": ["school"], "stock": 0 }
  ]
}`;
  const LIB = `<library>
  <book id="101" genre="scifi"><title>Dune</title><author>Frank Herbert</author><price>12.5</price></book>
  <book id="102" genre="classic"><title>Emma</title><author>Jane Austen</author><price>8</price></book>
  <book id="103" genre="scifi"><title>Neuromancer</title><author>William Gibson</author><price>9.5</price></book>
  <book id="104" genre="classic"><title>Persuasion</title><author>Jane Austen</author><price>7</price></book>
</library>`;
  const POOL_D_JSON = [
    { q: 'Write a <b>JSON object</b> for a book: <code>title</code> "Emma", <code>year</code> 1815 (a number), <code>authors</code> an array holding "Jane Austen", and <code>inPrint</code> true (a boolean).', answer: '{ "title": "Emma", "year": 1815, "authors": ["Jane Austen"], "inPrint": true }' },
    { q: 'Write a <b>JSON object</b> for a person: <code>name</code> "Ana", <code>age</code> 21 (a number) and an <code>address</code> object with <code>city</code> "Kingston" and <code>country</code> "JM".', answer: '{ "name": "Ana", "age": 21, "address": { "city": "Kingston", "country": "JM" } }' },
  ];
  const POOL_D_JPATH = [
    { q: 'Write a <b>JSONPath</b> that selects the <b>names of products that are out of stock</b> (stock is 0).', format: 'json', doc: SHOP, answer: '$.products[?(@.stock==0)].name' },
    { q: 'Write a <b>JSONPath</b> that selects the <b>names of products costing more than 10</b>.', format: 'json', doc: SHOP, answer: '$.products[?(@.price>10)].name' },
    { q: 'Write a <b>JSONPath</b> that selects the <b>price of the first product</b>.', format: 'json', doc: SHOP, answer: '$.products[0].price' },
  ];
  const POOL_D_XPATH = [
    { q: 'Write an <b>XPath</b> that selects the <b>authors of sci-fi books</b> (attribute genre).', format: 'xml', doc: LIB, answer: "//book[@genre='scifi']/author" },
    { q: 'Write an <b>XPath</b> that selects the <b>id attribute of books costing more than 8</b>.', format: 'xml', doc: LIB, answer: '//book[price>8]/@id' },
    { q: 'Write an <b>XPath</b> that gives the <b>number of classic books</b>.', format: 'xml', doc: LIB, answer: "count(//book[@genre='classic'])" },
  ];
  const POOL_D_MCQ = [
    mc('Which of these is <b>valid JSON</b>?', ['{ a: 1 }', "{ 'a': 1 }", '{ "a": 1, }', '{ "a": 1, "b": [1, 2] }'], 3, 'Keys need double quotes, and no trailing comma is allowed.'),
    mc('Which statement about <b>XML</b> is true?', ['A document must have exactly one root element', 'Attribute values need no quotes', 'Tag names are case-insensitive', 'Closing tags are optional'], 0, 'Well-formed XML has one root, quoted attributes, case-sensitive tags and every tag closed.'),
    mc('Storing each customer\'s orders <b>inside</b> the customer\'s JSON document is called…', ['Embedding', 'Normalising', 'Sharding', 'Indexing'], 0, 'Embedding nests related data in one document instead of linking by foreign key.'),
    mc('Which format has <b>built-in schema validation (XSD), namespaces and attributes</b>?', ['JSON', 'XML', 'CSV', 'Key-value'], 1, 'Those are XML features. JSON has an optional separate JSON Schema.'),
  ];

  /* ---------------- E: database systems and SQL ---------------- */
  const POOL_E_SQL = [
    mc('Which join keeps <b>every row of the left table</b>, even with no match on the right?', ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'NATURAL JOIN'], 1, 'LEFT (OUTER) JOIN pads unmatched left rows with NULLs.'),
    mc('In SQL, <b>HAVING</b> filters…', ['Rows before grouping', 'Groups after aggregation', 'Columns', 'Tables'], 1, 'WHERE filters rows; HAVING filters the groups produced by GROUP BY.'),
    mc('<code>COUNT(Grade)</code> differs from <code>COUNT(*)</code> because it ignores…', ['Duplicate values', 'NULL values', 'Zero values', 'Text values'], 1, 'COUNT(column) counts only non-NULL values; COUNT(*) counts rows.'),
    mc('A <b>foreign key</b> enforces…', ['Uniqueness of the column', 'Referential integrity', 'Sorted order', 'Faster searching'], 1, 'Every foreign key value must match an existing key in the referenced table (or be NULL).'),
    mc('In SQL, <code>NULL = NULL</code> evaluates to…', ['TRUE', 'FALSE', 'UNKNOWN', '0'], 2, 'Comparisons with NULL are UNKNOWN. Use IS NULL to test for it.'),
  ];
  const dbtItems = () => {
    const out = [];
    (ERD.DBT_LEVELS || []).filter((l) => l.kind === 'quiz').forEach((L) => L.questions.forEach((q) => {
      const lead = { 't-model': 'Which <b>data model</b> is shown?', 't-lang': 'Which <b>kind of database</b> uses this query language?', 't-acid': 'Is this an <b>ACID</b> or a <b>BASE</b> property?<br>', 't-cap': 'During a network partition, what should this system do?<br>' }[L.id] || '';
      out.push(mc(`${lead}${q.q ? esc(q.q) : ''}`, L.options, q.correct, q.why, q.snippet));
    }));
    return out;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- builder ---------------- */
  /** @returns an array of questions: { id, sec, kind, marks, text, … } */
  X.build = function (seed) {
    const r = X.rng(seed);
    const qs = [];
    const add = (sec, q, marks) => qs.push({ ...q, sec, marks: marks || q.marks || 5 });
    const mcqs = (arr, n, sec) => pick(arr, n, r).forEach((q) => {
      const order = shuffle(q.options.map((_, i) => i), r);
      add(sec, { ...q, options: order.map((i) => q.options[i]), correct: order.indexOf(q.correct) });
    });

    mcqs(POOL_A, 4, 'A');

    const nl = ERD.NORM_LEVELS;
    add('B', genKey(pick(nl, 1, r)[0], r, 5), 5);
    add('B', genNF(pick(nl, 1, r)[0], r, 5), 5);
    mcqs(POOL_B, 2, 'B');

    const marksC = [6, 7, 7];
    pick(POOL_C, 3, r).forEach((q, i) => add('C', { kind: 'ra', text: q.q, answer: q.answer }, marksC[i]));

    const jq = pick(POOL_D_JSON, 1, r)[0]; add('D', { kind: 'json', text: jq.q, answer: jq.answer }, 6);
    const jp = pick(POOL_D_JPATH, 1, r)[0]; add('D', { kind: 'path', text: jp.q, format: 'json', doc: jp.doc, answer: jp.answer }, 5);
    const xp = pick(POOL_D_XPATH, 1, r)[0]; add('D', { kind: 'path', text: xp.q, format: 'xml', doc: xp.doc, answer: xp.answer }, 5);
    mcqs(POOL_D_MCQ, 1, 'D'); qs[qs.length - 1].marks = 4;

    mcqs([...POOL_E_SQL, ...dbtItems()], 4, 'E');

    qs.forEach((q, i) => { q.id = i + 1; });
    return qs;
  };
})();
