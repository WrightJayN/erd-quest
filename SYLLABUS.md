# Syllabus cross-reference (CMP2018 Database Design)

Source: *Syllabus Outline, Last Revision November 2016*, the lecture notes, the MongoDB lab manual, and the ten past papers
(December 2019 to July/August 2026). Scope requested: ERDs & relational notation, normalization, relational algebra,
types of database systems and alternatives (XML, JSON), and SQL, **without topics that the past papers never test**.

| Syllabus | What the past papers ask | Where it is in the game |
|---|---|---|
| Unit 3 conceptual modelling (entity, relationship, attribute, aggregation, generalization/specialization) | Q1 of every paper: 30-mark ER diagram with cardinality and participation + 10-mark relational notation | Part 1 (12 levels from past papers/lectures + sandbox) |
| Unit 4 keys, entity & referential integrity | Dec 2022, Dec 2023, Apr 2019, May 2026, Jul 2025: key types, the two integrity rules, spot violations | Part 2 concept levels: *Keys & Integrity Rules*, *Spot the Violation* |
| Unit 4 functional dependency, redundancy, anomalies | Every paper: define anomalies with examples, classify dependencies, dependency diagram | Part 2: *Which Anomaly?*, *Name That Dependency* |
| Unit 4 normalization **to at least 4NF**, PK/FK identification | Every paper: "derive the normalized relations that conform to at least 4NF, identify PK and FK"; BCNF vs MVD (Dec 2019) | Part 2: 8 normalization levels (1NF to 4NF, MVD, PK/FK marking), *Normal Forms* quiz |
| Unit 5 relational algebra (σ π ⋈ − ∩ ρ ×) | Every paper: 3 to 4 expressions; "explain in English"; RA or calculus (May 2026) | Part 3: 10 levels + *Algebra in Plain English* |
| Unit 7 SQL (DDL, DML, SELECT, joins, subqueries, aggregates, GROUP BY, HAVING, views) | Every paper: CREATE TABLE with CHECK, ALTER, UPDATE, DELETE with LIKE, INSERT, joins, LEFT JOIN counts, MAX subquery, HAVING, views; DDL vs DML | Part 4: 15 levels run on SQLite |
| Unit 6 alternatives to databases, XML, JSON | Every paper since 2019: structured/semi-structured/unstructured, NoSQL vs RDBMS, types of NoSQL, write a table as XML/JSON, group-by JSON to XML, advantages/disadvantages, when to use XML | Part 5: 5 concept levels + 11 JSON/XML levels |
| MongoDB lab manual | Dec 2022 Q6: PK-FK in MongoDB (embedding); column vs document-oriented | Part 5: *MongoDB Basics*, *Embedding*, *Types of NoSQL* |

## Deliberately left out
Mentioned in the syllabus or lectures but **not asked in any past paper**, so left out to avoid overwhelming:

- Relational calculus (the lecture marks it "????"; the May 2026 paper lets you choose algebra instead), outer-join algebra symbols and the assignment operator.
- Hierarchical and network models (nodes, owner/member sets).
- Units 1 and 2: file systems vs DBMS, strategic database planning, DDLC, ANSI/SPARC levels, DBA roles. These **do** appear in some papers (a "Database Planning and the DDLC" question) but are outside the topics requested for this game.

## Removed from the first version because no paper asks for them
ACID/BASE, the CAP theorem, row-vs-column block counting, sharding, Redis commands, graph traversal, JSONPath and XPath queries.
