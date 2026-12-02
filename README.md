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
