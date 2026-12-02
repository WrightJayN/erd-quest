# ERD Quest

An interactive game for practising Entity-Relationship Diagrams (CMP2018 Database Design).

**▶ Play it online: https://wrightjayn.github.io/erd-quest/**

## Run it
Play online at the link above, or download this repo and double-click `index.html`. It runs in any modern browser with no install or internet needed (internet is only used for the font).

## How it plays
1. Pick a level. Each one has a scenario written like a past-paper question.
2. **Stage 1: Build the ERD.** Drag entities (rectangles), attributes (ovals) and relationships (diamonds) onto the canvas, and link them with the `+` handle. The live feedback panel ticks off checkpoints and flags mistakes as you work.
3. **Stage 2: Relational notation.** Either *build it yourself* (graded instantly) or *view* the notation generated from your own ERD, with an explanation of each relation.

Notation follows the lectures: arrow = ONE, no arrow = MANY, double line = total participation,
double rectangle = weak entity, double diamond = identifying relationship, dashed underline = discriminator.

## Levels
1. Community College: entities, keys, 1:M, optional participation
2. Department Managers: 1:1, mandatory participation
3. Loans & Payments: weak entity, discriminator, identifying relationship
4. Book Rentals: M:N, relationship attributes, bridge relation
5. FitLife Gym: composite, multivalued, derived attributes
6. Who's the Boss?: unary relationship, role names
7. People of the Library: specialisation (ISA), disjoint/total
8. Rentals Need Staff: aggregation (the Lecture 4 bookstore example)
9. Mayo HealthCare: May 2026 exam, including the specialist review (aggregation)
10. Student Mentorship Programme: December 2022 exam
11. Clinical Pharmacokinetics Research: April/May 2024 exam
12. JamBeat Records: July/August 2026 exam
∞ Sandbox: model any scenario, structure checks plus auto relational notation

## Normalization levels (Part 2 on the home screen)
Each level gives one un-normalized table, sample rows and its functional dependencies, then three steps:
1. **Find a candidate key** by picking attributes (the game shows their closure live).
2. **Name the highest normal form** (1NF–BCNF) and get a plain-English reason if you are off.
3. **Decompose** into tables. Checked for: every attribute placed, each table in the target form, no duplicate tables,
   lossless join (chase test) and dependency preservation (3NF levels).

Levels: Enrolment Mix-up, Employees & Departments, Clinic Appointments, Order Lines, Project Staffing,
Tutor Matching (3NF vs BCNF, shows a lost dependency). To add one, add an object to `js/normlevels.js`
(`attrs`, `rows`, `fds` as `'A, B -> C'`, `target`, `answer`). The engine is in `js/normalize.js`.

## Relational algebra levels (Part 3 on the home screen)
Ten levels on a small university database (Student, Course, Enrol, Lecturer, Teaches): σ, π, ⋈, −, ∩, ρ with ×, and ÷.
Type an expression (symbol buttons or ASCII like `sigma`, `pi`, `join`) and see your result next to the expected one,
every step of the calculation, and the equivalent SQL. Answers are checked on the visible data **and** on a hidden
second dataset, so a query that only works by luck is flagged. Any expression that gives the right result passes.
Syntax: `σ[cond](E)`, `π[a, b](E)`, `ρ[old->new](E)`, `E ⋈ F`, `E ⋈[cond] F`, `E × F`, `E ∪ F`, `E ∩ F`, `E − F`, `E ÷ F`.
Add a level in `js/ralevels.js` (just a question and a model `answer`). The engine is in `js/ra.js`.

## JSON & XML levels (Part 4 on the home screen)
Eight levels on semi-structured data:
- **Fix** a broken JSON file and a broken XML file (friendly hints on quotes, commas, tag names, attributes). The fixed
  document must still hold the original information.
- **Write** a JSON record, the same record as XML, and a JSON array that embeds one-to-many rows from two tables.
  Checked structurally (key order and array order don't matter, numbers vs text do), with a list of what's different
  and a live tree view of what the computer parsed.
- **Query** a JSON document with JSONPath (`$.products[?(@.price<10)].name`) and an XML document with XPath
  (`//book[@genre='scifi']/title`, the browser's real XPath engine). Each query shows what it selected.
- **Choose** the best data model (relational, document, XML, key-value, graph, column store) for six scenarios.
Levels live in `js/semilevels.js`, the helpers in `js/semi.js`.

## Types of database systems (Part 5 on the home screen)
Eight levels comparing relational, document, key-value, graph, column and XML systems:
- **Recognise the model** and **match the query language** (SQL, MongoDB, Redis, Cypher, XPath) from snippets.
- **ACID or BASE?** and **the CAP trade-off**: sort statements and choose consistency or availability per scenario.
- **Row or column store?** Pick the layout that reads fewer disk blocks, with a block-by-block picture.
- **Shard it:** choose a shard key and see how 12 orders spread over 3 nodes (hot spots, scatter-gather).
- **Friends of friends:** click nodes on a graph to follow hops.
- **Key-value store:** a Redis-style command line (SET, GET, INCR, HSET, RPUSH, SADD, EX…) with six tasks.
Levels are in `js/dbtlevels.js`, the small engines (key-value store, block counting, graph hops) in `js/dbtengine.js`.

## Final Exam Challenge
A mixed paper of 19 questions marked out of 100 across five sections: ERDs & relational notation, normalization,
relational algebra, JSON & XML, and database systems & SQL. Each attempt draws a different paper (seeded) from larger
question banks with shuffled options. Candidate-key and normal-form questions are generated from the normalization
engine. Typed answers (algebra, JSON, JSONPath, XPath) are marked by running them (algebra on two datasets; right on
the visible data only earns half marks). 45-minute timed mode (auto-submits at zero) or untimed practice mode; progress
is saved so you can leave and resume. The result screen shows a grade, a per-section breakdown and a full review with
model answers. Banks are in `js/examdata.js`.

## Aggregation
Drag the **Aggregate** tool onto a relationship diamond (or select a diamond and click *Wrap in aggregate*).
A dashed box wraps the relationship and its entities; link an outer relationship to the box.
Dragging the box moves everything inside it. In relational notation, a relationship with an aggregate
becomes its own relation holding the wrapped relationship's primary key plus the other entity's key.

## Adding a level
Add an object to `js/levels.js`. Attribute shorthand: `*key`, `_discriminator`, `+multivalued`, `/derived`,
`name(first,last)` for composite, `name|alias` for accepted alternative spellings.
Relationship ends: `[entity, 'one'|'many', 'total'|'partial', role]`. Use `'@Rel'` as the entity to link to the
aggregate around relationship `Rel`, and `'many|one'` or `'total|partial'` to accept either answer
(the first is the model answer) where an exam scenario is ambiguous.

Progress is saved in the browser (localStorage).
