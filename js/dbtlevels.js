/* ERD Quest — concept levels (quiz / spot-the-rows) for the relational model, normalization, relational algebra and
   alternatives to databases. Content follows the CMP2018 syllabus and what the past papers actually ask.
   group: 'norm' (Part 2) | 'ra' (Part 3) | 'alt' (Part 5).
   quiz questions carry their own `options` unless the level has a shared `options` list. */
(function () {
  const ERD = (window.ERD = window.ERD || {});
  const mc = (q, options, correct, why, snippet) => ({ q, options, correct, why, snippet });

  ERD.DBT_LEVELS = [
    /* ===================== PART 2: relational model and normalization ===================== */
    {
      id: 'c-keys', group: 'norm', kind: 'quiz', title: 'Keys & Integrity Rules', difficulty: 1, concepts: ['Candidate key', 'Primary key', 'Foreign key', 'Integrity'],
      prompt: 'Past papers ask you to define and compare the kinds of keys, and to state the two integrity rules. Answer each.',
      tip: 'Entity integrity is about primary keys. Referential integrity is about foreign keys.',
      questions: [
        mc('Which set of attributes uniquely identifies every row <b>with nothing unnecessary in it</b>?', ['Candidate key', 'Foreign key', 'Composite attribute', 'Domain'], 0, 'A candidate key is a minimal set of attributes that uniquely identifies each row.'),
        mc('A table has three candidate keys. The one <b>chosen</b> to identify its rows is the…', ['Primary key', 'Foreign key', 'Derived key', 'Domain key'], 0, 'One candidate key is chosen as the primary key. The others are alternate keys.'),
        mc('A key made of <b>two or more attributes</b> is called a…', ['Composite key', 'Foreign key', 'Multivalued key', 'Weak key'], 0, 'For example (StudentID, CourseID) in an Enrolment table.'),
        mc('An attribute in one relation that holds the <b>primary key value of another relation</b> is a…', ['Foreign key', 'Candidate key', 'Discriminator', 'Derived attribute'], 0, 'Foreign keys are how relations are linked.'),
        mc('<b>Entity integrity</b> states that…', ['No part of a primary key may be NULL, and key values must be unique', 'Every foreign key must be NULL', 'Every attribute must have a value', 'A table must have at least two columns'], 0, 'Every row must be identifiable, so primary key values must exist and be unique.'),
        mc('<b>Referential integrity</b> states that…', ['A foreign key value must match an existing primary key value in its home relation, or be NULL', 'A primary key value cannot be changed', 'A foreign key must be unique', 'Every table needs a foreign key'], 0, 'It stops a row pointing at something that does not exist.'),
        mc('In relational terms, the <b>domain</b> of an attribute is…', ['The set of values that attribute is allowed to take', 'The table the attribute belongs to', 'The primary key of the table', 'The relationship it takes part in'], 0, 'For example, the domain of Gender might be {Male, Female}.'),
        mc('An Employee row has a <b>NULL foreign key</b> in DeptID. Is that allowed?', ['Yes: NULL means "no related department", which supports partial participation', 'No: a foreign key can never be NULL', 'Only if DeptID is also the primary key', 'Only if the table has no primary key'], 0, 'Referential integrity allows NULL. It is how partial participation is implemented.'),
      ],
      lesson: 'Primary key columns can never be NULL (entity integrity). Foreign key columns can be NULL, but if they have a value it must exist in the home relation (referential integrity).',
    },
    {
      id: 'c-integrity', group: 'norm', kind: 'rows', title: 'Spot the Violation', difficulty: 2, concepts: ['Entity integrity', 'Referential integrity'],
      prompt: 'Each question shows a table. <b>Click the rows that break the rule</b>, then press Check. Click again to deselect.',
      tip: 'Entity integrity: primary key values must be present and unique. Referential integrity: a non-NULL foreign key must match a key in the other table.',
      tables: [
        { name: 'Student', cols: ['StudentID', 'FirstName', 'LastName'], rows: [[2001, 'Alicia', 'Brown'], [null, 'Marcus', 'Grant'], [2003, null, 'Thomas'], [2001, 'David', 'Lee']] },
        { name: 'Department', cols: ['DeptID', 'DeptName'], rows: [['D01', 'Human Resources'], ['D02', 'IT'], ['D03', 'Finance']] },
        { name: 'Employee', cols: ['EmpID', 'EmpName', 'DeptID'], rows: [['E100', 'Carla', 'D01'], ['E101', 'Ryan', 'D05'], ['E102', 'Mark', null], ['E103', 'Nia', 'D02']] },
        { name: 'Enrolment', cols: ['StudentID', 'CourseID', 'Grade'], rows: [[1, 'C1', 80], [1, 'C2', 65], [2, 'C1', 70], [1, 'C1', 90], [2, null, 55]] },
      ],
      questions: [
        { ask: 'Table <b>Student</b> (primary key StudentID): which rows violate <b>entity integrity</b>?', table: 0, correct: [0, 1, 3], why: 'Row 2 has a NULL primary key. Rows 1 and 4 both use 2001, so the key is not unique. A NULL in FirstName is fine: it is not part of the key.' },
        { ask: 'Table <b>Employee</b> (DeptID is a foreign key to Department): which rows violate <b>referential integrity</b>?', table: 2, correct: [1], why: 'D05 does not exist in Department. Row 3 has a NULL foreign key, which is allowed (no department yet).' },
        { ask: 'Table <b>Enrolment</b> (primary key is (StudentID, CourseID)): which rows violate <b>entity integrity</b>?', table: 3, correct: [0, 3, 4], why: 'Rows 1 and 4 repeat (1, C1), so the composite key is not unique. Row 5 has a NULL in CourseID, which is part of the key.' },
      ],
      lesson: 'NULL in a primary key (or any part of it) breaks entity integrity. NULL in a foreign key is allowed, but a non-NULL value must exist in the referenced table.',
    },
    {
      id: 'c-anomaly', group: 'norm', kind: 'quiz', title: 'Which Anomaly?', difficulty: 2, concepts: ['Insertion', 'Update', 'Deletion anomalies'],
      prompt: 'This table, from a past paper, stores project work in one place. The primary key is <b>(StaffID, ProjectCode)</b>.<pre class="sqlcode dbsnip">StaffID  ProjectCode  Budget  Hours  StaffName   DeptNum  DeptName\nE1011    CMP23        55      10     Ali Buten   2        HR\nE1011    MAT21        63      7      Ali Buten   2        HR\nE1024    CMP23        55      5      Dee Syde    1        Sales\nE1024    HUM98        35      10     Dee Syde    1        Sales\nE1032    MAT21        63      2      Bran Stark  3        Finance</pre>Name the anomaly in each situation.',
      tip: 'Insertion: you can\'t add one fact without another. Update: one fact is stored many times, so a change has to be made in many places. Deletion: removing one fact accidentally removes another.',
      options: ['Insertion anomaly', 'Update anomaly', 'Deletion anomaly'],
      questions: [
        { q: 'You want to add a new employee, E3166 Edward Pitt, to Finance, but he has no project yet.', correct: 0, why: 'ProjectCode is part of the primary key and cannot be NULL (entity integrity), so Edward cannot be stored without a project.' },
        { q: 'The budget of CMP23 changes to 61, and only the first CMP23 row is edited.', correct: 1, why: 'The budget is repeated on every CMP23 row, so the data now contradicts itself.' },
        { q: 'Bran Stark\'s only row (E1032, MAT21) is deleted because he left the project.', correct: 2, why: 'The Finance department (and the fact that Bran exists) disappears with the row.' },
        { q: 'Ali Buten\'s name must be corrected, which means editing two separate rows.', correct: 1, why: 'StaffName is stored once for every project the person works on: redundancy makes updates risky.' },
        { q: 'A new project, ENG55 with budget 40, is approved but nobody has been assigned yet.', correct: 0, why: 'StaffID is part of the key, so a project cannot be recorded until someone is assigned.' },
        { q: 'The only row for HUM98 is removed when Dee Syde finishes. The budget of HUM98 is lost.', correct: 2, why: 'Deleting the assignment also deletes the only record of the project\'s budget.' },
      ],
      lesson: 'All three anomalies come from redundancy: facts about different things (staff, project, department) packed into one table. Normalization separates them.',
    },
    {
      id: 'c-deps', group: 'norm', kind: 'quiz', title: 'Name That Dependency', difficulty: 3, concepts: ['Full functional', 'Partial', 'Transitive'],
      prompt: 'The table <b>StaffProject(StaffID, ProjCode, ProjBudget, Hours, StaffName, DeptNum, DeptName)</b> has the primary key <b>(StaffID, ProjCode)</b>. Classify each dependency.',
      tip: 'Partial: a non-key attribute depends on only PART of the key. Transitive: a non-key attribute depends on another non-key attribute. Full functional: depends on the WHOLE key.',
      options: ['Full functional dependency', 'Partial dependency', 'Transitive dependency'],
      questions: [
        { q: 'StaffID → StaffName', correct: 1, why: 'StaffName needs only StaffID, which is part of the key: partial.' },
        { q: 'ProjCode → ProjBudget', correct: 1, why: 'The budget needs only ProjCode, part of the key: partial.' },
        { q: 'StaffID, ProjCode → Hours', correct: 0, why: 'Hours depends on the whole key: a full functional dependency.' },
        { q: 'DeptNum → DeptName (DeptNum is not part of the key)', correct: 2, why: 'A non-key attribute (DeptName) depends on another non-key attribute (DeptNum): transitive.' },
        { q: 'In Employee(EmpID, EmpName, DeptID, DeptName) with key EmpID:  DeptID → DeptName', correct: 2, why: 'EmpID → DeptID → DeptName: DeptName depends on the key only through DeptID.' },
        { q: 'In Employee(EmpID, EmpName, DeptID, DeptName) with key EmpID:  EmpID → EmpName', correct: 0, why: 'EmpName depends on the whole (single-attribute) key: full functional dependency.' },
      ],
      lesson: 'Partial dependencies are removed to reach 2NF, transitive dependencies to reach 3NF.',
    },
    {
      id: 'c-nf', group: 'norm', kind: 'quiz', title: 'Normal Forms', difficulty: 3, concepts: ['1NF to 4NF', 'BCNF', 'Multi-valued dependency'],
      prompt: 'Questions in the style of the past papers: definitions and when each normal form applies.',
      tip: '1NF atomic values, 2NF no partial dependencies, 3NF no transitive dependencies, BCNF every determinant is a key, 4NF no non-trivial multi-valued dependencies.',
      questions: [
        mc('What is the <b>minimum normal form</b> every relational table must satisfy?', ['1NF', '2NF', '3NF', 'BCNF'], 0, 'First normal form: every attribute holds a single (atomic) value and there are no repeating groups.'),
        mc('A table with a <b>composite primary key</b> has <b>StaffName</b> depending on only <b>StaffID</b>. Which form is violated?', ['2NF', '3NF', 'BCNF', '4NF'], 0, 'A partial dependency violates 2NF.'),
        mc('A non-key attribute depends on <b>another non-key attribute</b>. Which form is violated?', ['3NF', '2NF', '1NF', '4NF'], 0, 'A transitive dependency violates 3NF.'),
        mc('Kent: "every non-key attribute depends on <b>the key, the whole key, and nothing but the key</b>". Which part is about <b>2NF</b>?', ['"the whole key" (no partial dependencies)', '"nothing but the key" (no transitive dependencies)', '"the key" (the attribute has a value)', 'None: it is about BCNF'], 0, '"The whole key" rules out partial dependencies (2NF). "Nothing but the key" rules out transitive dependencies (3NF).'),
        mc('How does <b>BCNF</b> differ from 3NF?', ['In BCNF every determinant must be a key, even when it determines a key attribute', 'BCNF removes repeating groups', 'BCNF allows partial dependencies', 'There is no difference'], 0, '3NF tolerates A → B when B is part of a key. BCNF does not.'),
        mc('Student(StudentID, Course, Hobby): a student has several courses and several hobbies, and the two are <b>independent</b>. Which dependency is this?', ['A multi-valued dependency (StudentID →→ Course, StudentID →→ Hobby)', 'A partial dependency', 'A transitive dependency', 'A functional dependency'], 0, 'Two independent multi-valued attributes depending on the same attribute is a multi-valued dependency.'),
        mc('Which normal form removes <b>multi-valued dependencies</b>?', ['4NF', '3NF', 'BCNF', '2NF'], 0, 'A relation is in 4NF if it is in BCNF and has no non-trivial multi-valued dependencies.'),
        mc('To fix Student(StudentID, Course, Hobby) for 4NF you…', ['Split it into Student_Course(StudentID, Course) and Student_Hobby(StudentID, Hobby)', 'Add a new key column', 'Delete the Hobby column', 'Move Course into the primary key'], 0, 'One table per independent multi-valued fact removes the repetition and the insertion problems.'),
      ],
      lesson: 'Every table you design should reach at least 4NF in the exam: remove partial dependencies, then transitive ones, then check for BCNF and multi-valued dependencies. Remember to mark primary and foreign keys.',
    },

    /* ===================== PART 3: relational algebra ===================== */
    {
      id: 'c-english', group: 'ra', kind: 'quiz', title: 'Algebra in Plain English', difficulty: 2, concepts: ['Reading expressions', 'RA ↔ SQL'],
      prompt: 'Papers ask you to <b>explain an algebra expression in English</b>. Use the Student(SID, Name, Year, Major), Enrol(SID, CID, Grade) and Course(CID, Title, Credits, Dept) tables.',
      tip: 'Read from the inside out: first the relations, then the joins, then σ (which rows), then π (which columns).',
      questions: [
        mc('What does this mean in English?', ["All the details of students whose major is CS", 'The names of all students', 'The number of students', 'Students who are not in CS'], 0, 'σ chooses rows: here the rows where Major is CS. No π, so all columns are kept.', "σ[Major='CS'](Student)"),
        mc('What does this mean in English?', ['The names and majors of all students', 'The names of students whose major is Name', 'All rows of Student', 'Students with the same name and major'], 0, 'π chooses columns: just Name and Major.', 'π[Name, Major](Student)'),
        mc('What does this mean in English?', ['The names of students who are enrolled in at least one course', 'The names of students who are not enrolled', 'The grades of all students', 'The courses taken by students'], 0, 'The join keeps only students that have a matching Enrol row.', 'π[Name](Student ⋈ Enrol)'),
        mc('What does this mean in English?', ['The IDs of students who are not enrolled in any course', 'The IDs of students enrolled in every course', 'The IDs of all students', 'The IDs that appear in both tables'], 0, 'All student IDs minus those that appear in Enrol.', 'π[SID](Student) − π[SID](Enrol)'),
        mc('What does this mean in English?', ['The IDs of courses taken by both student 1 and student 2', 'The IDs of courses taken by student 1 or student 2', 'The IDs of students 1 and 2', 'Courses taken by neither student'], 0, 'Intersection keeps what is in both sets.', "π[CID](σ[SID=1](Enrol)) ∩ π[CID](σ[SID=2](Enrol))"),
        mc('Which SQL statement means the same as this algebra?', ['SELECT Name FROM Student WHERE Year > 1', 'SELECT * FROM Student WHERE Name > 1', 'SELECT Year FROM Student WHERE Name > 1', 'SELECT Name FROM Student HAVING Year > 1'], 0, 'π is the SELECT list, σ is the WHERE clause.', 'π[Name](σ[Year>1](Student))'),
        mc('Which relational algebra operator corresponds to the SQL <b>WHERE</b> clause?', ['σ (selection)', 'π (projection)', '⋈ (join)', 'ρ (rename)'], 0, 'σ filters rows, as WHERE does. π corresponds to the SELECT list.'),
        mc('Which expression returns the Cartesian product followed by a join condition?', ['Student ⋈[Student.SID = Enrol.SID] Enrol (a theta join)', 'Student ∪ Enrol', 'Student − Enrol', 'π[SID](Student)'], 0, 'A theta join pairs rows from two relations where a condition holds. Natural join is the special case matching equal attribute names.'),
      ],
      lesson: 'σ ↔ WHERE, π ↔ SELECT list, ⋈ ↔ JOIN, − ↔ "not in / except", ∪ ↔ UNION, ∩ ↔ INTERSECT.',
    },

    /* ===================== PART 5: alternatives to databases ===================== */
    {
      id: 'c-data', group: 'alt', kind: 'quiz', title: 'Structured, Semi-structured or Unstructured?', difficulty: 1, concepts: ['Types of data'],
      prompt: 'Every recent paper asks you to classify data and justify it. Choose the best category for each.',
      tip: 'Structured: fixed tables of rows and columns. Semi-structured: has tags or keys but the attributes can vary (JSON, XML). Unstructured: free text, images, audio, video.',
      options: ['Structured', 'Semi-structured', 'Unstructured'],
      questions: [
        { q: 'Customer accounts stored in relational tables (ID, name, email, purchase total).', correct: 0, why: 'Fixed columns and types in tables: structured.' },
        { q: 'A product catalogue where electronics have battery life and screen size, but clothing has fabric type and size options.', correct: 1, why: 'Each item has labelled fields, but the fields differ between items: semi-structured (a natural fit for JSON documents).' },
        { q: 'Website activity logs with attributes that vary from event to event.', correct: 1, why: 'Labelled but irregular records: semi-structured.' },
        { q: 'Recorded lecture videos.', correct: 2, why: 'Binary media has no internal fields a database can query directly: unstructured.' },
        { q: 'Discussion forum posts made of free text, images and attachments.', correct: 2, why: 'Free-form content: unstructured.' },
        { q: 'Student records: student ID, name, email, programme.', correct: 0, why: 'Fixed attributes for every student: structured.' },
        { q: 'An XML file that describes each course, where programming courses list software requirements and photography courses list camera requirements.', correct: 1, why: 'Tagged, self-describing, but not every record has the same tags: semi-structured.' },
        { q: 'Vehicle information a buyer copies from a classified advert (a paragraph of free text and photos).', correct: 2, why: 'Free text and photos: unstructured.' },
      ],
      lesson: 'Relational databases are built for structured data. Semi-structured data fits documents (JSON/XML). Unstructured data is usually kept as files or in NoSQL stores.',
    },
    {
      id: 'c-nosql', group: 'alt', kind: 'quiz', title: 'NoSQL vs Relational', difficulty: 2, concepts: ['Flexible schema', 'Horizontal scaling', 'RDBMS strengths'],
      prompt: 'Past papers ask you to describe NoSQL, compare it with an RDBMS and recommend one. Answer these key points.',
      tip: 'NoSQL: flexible schemas and scale-out. RDBMS: fixed schema, joins, strong consistency for structured data.',
      questions: [
        mc('What does <b>NoSQL</b> mean?', ['"Not only SQL": non-relational databases that store data in formats other than tables', 'A database with no query language', 'A database that cannot store text', 'A faster version of SQL Server'], 0, 'It covers document, key-value, column-oriented and graph databases.'),
        mc('A <b>flexible schema</b> means…', ['Documents in one collection need not have the same fields', 'Every row has exactly the same columns', 'The database has no data', 'Tables cannot be changed'], 0, 'That is why catalogues with varying attributes suit document databases.'),
        mc('<b>Horizontal scaling</b> (scale-out) means…', ['Adding more servers to share the load', 'Buying one bigger server', 'Adding more columns', 'Compressing the data'], 0, 'NoSQL systems are designed to spread data over many nodes. It is harder with relational databases because related data is difficult to spread out.'),
        mc('Which is an advantage of an <b>RDBMS</b> over most NoSQL databases?', ['A fixed schema with joins and integrity constraints suits structured, related data', 'It stores unstructured video natively', 'It scales out effortlessly', 'It needs no design'], 0, 'RDBMSs enforce structure and integrity, ideal for structured business data.'),
        mc('A company stores customer accounts and purchases, and also product reviews with photos. What is a sensible recommendation?', ['Keep structured accounts/purchases in the RDBMS and use NoSQL for reviews and varying product data', 'Move everything to NoSQL immediately', 'Delete the reviews', 'Store reviews as one huge table column'], 0, 'Use each where it fits: a hybrid approach is common.'),
        mc('Why are NoSQL databases popular for <b>big data and modern web applications</b>?', ['They handle huge volumes of varied data and scale out across servers', 'They never need backups', 'They always give stronger consistency than an RDBMS', 'They only store numbers'], 0, 'Volume, variety and speed are the big-data drivers.'),
        mc('MongoDB has no foreign keys. How can a PK–FK style relationship be achieved?', ['By embedding one document inside another', 'By using SQL JOIN', 'It is impossible', 'By renaming collections'], 0, 'Embedding (or storing a reference id) replaces the foreign key.'),
        mc('Which is a typical <b>disadvantage</b> of many NoSQL databases compared with an RDBMS?', ['Weaker or more limited support for joins and strict consistency', 'They cannot store JSON', 'They need a fixed schema', 'They cannot be queried'], 0, 'Flexibility and scale are traded for fewer built-in guarantees and joins.'),
      ],
      lesson: 'There is no single best answer. Say what each system is good at, link it to the data in the scenario, and recommend.',
    },
    {
      id: 'c-types', group: 'alt', kind: 'quiz', title: 'Types of NoSQL and Their Uses', difficulty: 2, concepts: ['Document', 'Column-oriented', 'Key-value', 'Graph'],
      prompt: 'Papers ask for at least two types of NoSQL database with use cases, and to compare <b>document-oriented</b> with <b>column-oriented</b>. Which type fits each situation best?',
      tip: 'Document: nested, flexible records close to application objects. Column-oriented: analytics over a few columns. Key-value: simple lookups by key. Graph: relationships between things.',
      options: ['Document-oriented', 'Column-oriented', 'Key-value', 'Graph'],
      questions: [
        { q: 'A product catalogue whose items have very different attributes, stored as nested records.', correct: 0, why: 'Flexible, nested records that map onto application objects: document-oriented.' },
        { q: 'Adding up total sales for the year across millions of rows, reading just one or two columns.', correct: 1, why: 'Column-oriented stores read only the needed columns and compress similar values well.' },
        { q: 'Caching each visitor\'s session, always looked up by session ID.', correct: 2, why: 'Lookups by one key are what key-value stores do best.' },
        { q: '"Which friends of my friends also like jazz?"', correct: 3, why: 'Connections between things are the strength of graph databases.' },
        { q: 'A blog whose posts have different fields (images, polls, nested comments) and whose structure changes often.', correct: 0, why: 'Document stores let each document have its own shape.' },
        { q: 'Which type is "not very consistent" because writing one record means several column writes?', correct: 1, why: 'Column-oriented databases are great for analytics but strongly consistent writes are harder.' },
      ],
      lesson: 'Document databases suit flexible, nested application data. Column-oriented databases suit analytics on a few columns across many rows.',
    },
    {
      id: 'c-mongo', group: 'alt', kind: 'quiz', title: 'MongoDB Basics', difficulty: 2, concepts: ['Collections & documents', 'insert / find', 'update / delete'],
      prompt: 'MongoDB is the document database used in the lab manual. A record is a <b>document</b> (like a JSON object) stored in a <b>collection</b> (like a table). Choose the right command.',
      tip: 'db.collection.insertOne({…}), find({criteria}), updateOne({criteria},{$set:{…}}), deleteOne / deleteMany({criteria}).',
      questions: [
        mc('Insert one document with the name Denise into the <b>technicians</b> collection.', ['db.technicians.insertOne({ name: "Denise" })', 'INSERT INTO technicians VALUES ("Denise")', 'db.technicians.find({ name: "Denise" })', 'db.technicians.add("Denise")'], 0, 'insertOne takes a document. The collection is created if it does not exist.'),
        mc('Display <b>all</b> documents in the technicians collection.', ['db.technicians.find()', 'db.technicians.show()', 'SELECT * FROM technicians', 'db.technicians.all()'], 0, 'find() with no criteria returns everything.'),
        mc('Find technicians who are <b>older than 30</b>.', ['db.technicians.find({ age: { $gt: 30 } })', 'db.technicians.find({ age > 30 })', 'db.technicians.find(age: 30)', 'db.technicians.find({ $age: 30 })'], 0, '$gt means greater than. Criteria are written as a document.'),
        mc('Find technicians named Dwight <b>and</b> older than 25.', ['db.technicians.find({ $and: [ { name: "Dwight" }, { age: { $gt: 25 } } ] })', 'db.technicians.find({ name: "Dwight" AND age > 25 })', 'db.technicians.find(name = "Dwight", age = 25)', 'db.technicians.where(Dwight, 25)'], 0, '$and takes an array of conditions. ($or works the same way.)'),
        mc('Change Denise\'s age to 40 (one document).', ['db.technicians.updateOne({ name: "Denise" }, { $set: { age: 40 } })', 'db.technicians.update(age = 40)', 'UPDATE technicians SET age = 40', 'db.technicians.set({ age: 40 })'], 0, 'updateOne(filter, update). $set replaces a field value.'),
        mc('Add 1 to every technician\'s age.', ['db.technicians.updateMany({}, { $inc: { age: 1 } })', 'db.technicians.updateOne({}, { age: age + 1 })', 'db.technicians.find({ $inc: 1 })', 'db.technicians.increase(age)'], 0, '$inc increments a field; updateMany with an empty filter touches every document.'),
        mc('Remove all technicians younger than 20.', ['db.technicians.deleteMany({ age: { $lt: 20 } })', 'DELETE FROM technicians WHERE age < 20', 'db.technicians.drop({ age: 20 })', 'db.technicians.remove()'], 0, 'deleteMany(filter). Careful: db.technicians.drop() removes the whole collection!'),
        mc('Insert a technician with an <b>embedded</b> address document.', ['db.technicians.insertOne({ name: "Lennis", address: { streetnum: 104, streetname: "Old Hope Road", town: "Kingston" } })', 'db.technicians.insertOne(name: "Lennis", address: 104)', 'db.technicians.insertOne({ name: "Lennis" }, address)', 'db.technicians.join(address)'], 0, 'Values may be documents themselves: embedding replaces a join.'),
      ],
      lesson: 'MongoDB avoids joins by embedding related data in one document, which is how its "primary key – foreign key" relationships are usually modelled.',
    },
    {
      id: 'c-jx', group: 'alt', kind: 'quiz', title: 'JSON vs XML: When and Why', difficulty: 2, concepts: ['Advantages', 'Disadvantages', 'When to use'],
      prompt: 'Papers ask for three advantages and disadvantages of XML and JSON, and when XML would be used instead of a database. Pick the best answer.',
      tip: 'JSON is light and maps to program objects. XML is verbose but self-describing, validated by schemas and good for exchanging documents between organisations.',
      questions: [
        mc('Which is an <b>advantage of JSON</b>?', ['It is lightweight and maps directly to objects in programming languages', 'It supports namespaces and XSD schemas', 'It needs closing tags', 'It can only hold numbers'], 0, 'JSON is compact, easy to read and parse, and popular for web and mobile apps.'),
        mc('Which is an <b>advantage of XML</b>?', ['It is self-describing, supports attributes, namespaces and schema validation (XSD)', 'It is shorter than JSON', 'It has no syntax rules', 'It is faster to parse than JSON'], 0, 'XML suits formal data exchange where documents must be validated.'),
        mc('Which is a <b>disadvantage of XML</b>?', ['It is verbose (lots of tags), so files are larger and slower to process', 'It cannot be read by people', 'It cannot nest data', 'It has no standard'], 0, 'The tags add size.'),
        mc('Which is a <b>disadvantage of JSON</b>?', ['It has no built-in comments, namespaces or standard schema validation', 'It cannot store arrays', 'It is hard to read', 'It only works with MongoDB'], 0, 'JSON Schema exists, but it is separate from the basic format.'),
        mc('When would it be <b>prudent to use XML instead of a database</b>?', ['To exchange a small amount of structured data between different organisations or systems', 'To store millions of transaction rows with joins', 'To enforce foreign keys', 'To run complex aggregates'], 0, 'A file format is a good fit for exchanging or transferring data; a database is for storing and querying lots of it.'),
        mc('Which is true of a <b>well-formed XML document</b>?', ['It has exactly one root element and every tag is properly closed and nested', 'It must be in a database', 'It may have two root elements', 'Tag names are not case-sensitive'], 0, 'Also: attribute values are quoted and tag names are case-sensitive.'),
        mc('Which format is usually the <b>preferred choice in mobile and web applications</b>, and why?', ['JSON: it is lightweight, easy to parse and works directly with JavaScript objects', 'XML: because it always uses less data', 'CSV: because it supports nesting', 'Neither can be used'], 0, 'Smaller payloads and simple parsing make JSON a common default for APIs.'),
        mc('In JSON, how do you represent a person who has <b>several dependents</b>?', ['An array of objects: "dependents": [ { … }, { … } ]', 'Several keys all called "dependent"', 'One string with commas', 'It cannot be done'], 0, 'Arrays hold repeating values; each dependent can be an object with its own fields.'),
      ],
      lesson: 'JSON for light, program-friendly data; XML for validated, document-style exchange. Both are semi-structured and let a single record hold nested, repeating data.',
    },
  ];
})();
