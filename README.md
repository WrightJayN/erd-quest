# ERD Quest

An interactive game for practising Entity-Relationship Diagrams (CMP2018 Database Design).

**▶ Play it online: https://wrightjayn.github.io/erd-quest/**

## Run it
Play online at the link above, or download this repo and double-click `index.html`. It runs in any modern browser with no install. The SQL engine is bundled, so nothing needs the internet (it is only used for the font). If your browser blocks the SQL parts when opened straight from disk, run a local server instead: `python -m http.server`.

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

## Home screen: five parts, then the exam
The content follows the CMP2018 syllabus and what the past papers (2019 to 2026) actually ask. See [SYLLABUS.md](SYLLABUS.md) for the mapping and what was left out.

**Part 1: ERDs & relational notation.** The 12 levels above plus the sandbox.

**Part 2: Relational model & normalization.**
- *Concept levels:* keys and the two integrity rules; "Spot the violation" (click the rows that break entity or referential integrity); which anomaly (insertion/update/deletion); name that dependency (full, partial, transitive); normal-form definitions up to 4NF and multi-valued dependencies.
- *Normalization levels* (8): each gives a table, sample rows and its dependencies, then three steps: find a candidate key (live closure), name the highest normal form (1NF to 4NF, with the reason), and decompose. The decomposition is checked for: every attribute placed, every table in at least the target form, no duplicate tables, lossless join (chase test with FDs and MVDs), and the **primary and foreign keys marked correctly**, as the exam asks. Includes the past-paper car servicing table, a BCNF level that loses a dependency, and a 4NF level (courses and hobbies).

Add a level in `js/normlevels.js` (`attrs`, `rows`, `fds` as `'A, B -> C'`, optional `mvds` as `'A ->> B'`, `target`, `answer`). Engine: `js/normalize.js`.

**Part 3: Relational algebra.** Ten levels on a small university database: select, project, natural and theta join, difference, intersection, rename with product, and division, plus "Algebra in Plain English" (explain an expression, link to SQL). Type an expression (symbol buttons or ASCII like `sigma`, `pi`, `join`) and see your result next to the expected one, every step of the calculation, and the equivalent SQL. Answers are checked on the visible data and on a hidden second dataset, so a query that only works by luck is flagged.
Syntax: `σ[cond](E)`, `π[a, b](E)`, `ρ[old->new](E)`, `E ⋈ F`, `E ⋈[cond] F`, `E × F`, `E ∪ F`, `E ∩ F`, `E − F`, `E ÷ F`. Levels: `js/ralevels.js`; engine: `js/ra.js`.

**Part 4: SQL.** Fifteen levels run on a real SQLite engine (sql.js, bundled in `js/vendor/`, so it works offline) against a company database (Department, Employee, Client, Project): SELECT/WHERE, ORDER BY, joins, SUM/COUNT with GROUP BY, LEFT JOIN with counts, HAVING, subqueries (MAX, NOT IN), self-join, UPDATE, DELETE with LIKE, INSERT, CREATE TABLE with constraints, ALTER TABLE and CREATE VIEW. Each statement is run on two datasets (the visible one and a hidden one with ties and edge cases), so answers that only work by luck are flagged; any correct SQL passes. DDL levels are marked by running tests against the table you created. Levels: `js/sqllevels.js`; engine: `js/sqlx.js`.

**Part 5: Alternatives to databases.**
- *Concept levels:* structured vs semi-structured vs unstructured; NoSQL vs relational; types of NoSQL and their uses (document vs column-oriented, key-value, graph); MongoDB basics from the lab manual (insert/find/update/delete, embedding); JSON vs XML advantages, disadvantages and when to use each.
- *JSON & XML levels* (11): fix broken JSON/XML; write a record in JSON and XML; table to nested JSON (dependents); table to XML; a well-formed XML document with a declaration and a repeated element, and the same course in JSON; group-by result as JSON and XML; embedding as the MongoDB answer to foreign keys. Checked structurally (key and array order don't matter, numbers vs text do) with a list of differences and a live tree view. Levels: `js/semilevels.js`; helpers: `js/semi.js`.

Concept quizzes live in `js/dbtlevels.js`. Multiple-choice order and options are shuffled on every fresh attempt.

## Final Exam Challenge
A mixed paper of 19 questions marked out of 100 across five sections: ERDs & relational notation, relational model & normalization, relational algebra, alternatives (JSON, XML, NoSQL) and SQL. Each attempt draws a different paper (seeded) from larger question banks with shuffled options. Candidate-key and normal-form questions are generated from the normalization engine. Typed answers (algebra, SQL, JSON, XML) are marked by running or comparing them (algebra and SQL on two datasets; right on the visible data only earns half marks). 45-minute timed mode (auto-submits at zero) or untimed practice mode; progress is saved so you can leave and resume. The result screen shows a grade, a per-section breakdown and a full review with model answers. Banks: `js/examdata.js`.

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
