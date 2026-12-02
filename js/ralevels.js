/* ERD Quest — relational algebra levels.
   Two copies of the same university database: DB_SHOW (displayed) and DB_HIDDEN (used to catch answers that
   only work by luck on the visible rows). The expected result of each level is computed from its model answer. */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  const schema = {
    Student: ['SID', 'Name', 'Year', 'Major'],
    Course: ['CID', 'Title', 'Credits', 'Dept'],
    Enrol: ['SID', 'CID', 'Grade'],
    Lecturer: ['LID', 'LName', 'Dept'],
    Teaches: ['LID', 'CID'],
  };
  const mk = (data) => Object.fromEntries(Object.entries(schema).map(([n, cols]) => [n, { cols, rows: data[n] }]));

  ERD.RA_DB_SHOW = mk({
    Student: [[1, 'Ana', 2, 'CS'], [2, 'Ben', 1, 'IT'], [3, 'Cleo', 3, 'CS'], [4, 'Dev', 2, 'Math'], [5, 'Eli', 1, 'CS']],
    Course: [['C1', 'Databases', 3, 'CS'], ['C2', 'Networks', 3, 'IT'], ['C3', 'Calculus', 4, 'Math'], ['C4', 'Algorithms', 4, 'CS']],
    Enrol: [[1, 'C1', 80], [1, 'C2', 65], [1, 'C4', 90], [2, 'C2', 70], [3, 'C1', 55], [3, 'C4', 75], [4, 'C3', 88]],
    Lecturer: [['L1', 'Dr Gray', 'CS'], ['L2', 'Dr Hall', 'IT'], ['L3', 'Dr Ito', 'Math']],
    Teaches: [['L1', 'C1'], ['L1', 'C4'], ['L2', 'C2'], ['L3', 'C3']],
  });
  ERD.RA_DB_HIDDEN = mk({
    Student: [[1, 'Ana', 3, 'IT'], [2, 'Ben', 2, 'CS'], [3, 'Cleo', 1, 'Math'], [4, 'Dev', 2, 'CS'], [6, 'Fay', 1, 'IT']],
    Course: [['C1', 'Databases', 4, 'CS'], ['C2', 'Networks', 3, 'IT'], ['C3', 'Calculus', 4, 'Math'], ['C4', 'Algorithms', 3, 'CS'], ['C5', 'Security', 3, 'IT']],
    Enrol: [[1, 'C2', 72], [1, 'C1', 66], [1, 'C5', 81], [2, 'C1', 85], [2, 'C4', 58], [2, 'C5', 66], [3, 'C3', 90], [4, 'C1', 40], [4, 'C4', 95]],
    Lecturer: [['L1', 'Dr Gray', 'CS'], ['L2', 'Dr Hall', 'IT'], ['L3', 'Dr Ito', 'Math'], ['L4', 'Dr Moss', 'CS']],
    Teaches: [['L1', 'C1'], ['L4', 'C4'], ['L2', 'C2'], ['L2', 'C5'], ['L3', 'C3']],
  });

  ERD.RA_LEVELS = [
    {
      id: 'ra-select', title: 'Pick the Rows', difficulty: 1, concepts: ['Selection σ'],
      prompt: 'List <b>every student whose major is CS</b>, with all their details.',
      tip: 'σ (sigma) keeps the <i>rows</i> that satisfy a condition. Text values go in quotes.',
      answer: "σ[Major='CS'](Student)",
      hints: ["Start from the relation: Student. Then wrap it in σ with a condition on Major.", "σ[Major='CS'](Student)  has the shape σ[condition](relation)."],
    },
    {
      id: 'ra-project', title: 'Pick the Columns', difficulty: 1, concepts: ['Projection π'],
      prompt: 'List the <b>name and major</b> of every student (no other columns).',
      tip: 'π (pi) keeps the <i>columns</i> you name and throws the rest away. Duplicate rows disappear automatically.',
      answer: 'π[Name, Major](Student)',
      hints: ['π takes a list of attributes in square brackets, then the relation in brackets.', 'π[Name, Major](Student)'],
    },
    {
      id: 'ra-both', title: 'Rows then Columns', difficulty: 1, concepts: ['σ and π together'],
      prompt: 'List the <b>titles of courses worth more than 3 credits</b>.',
      tip: 'Work from the inside out: first choose the rows you want, then choose the columns to show.',
      answer: 'π[Title](σ[Credits>3](Course))',
      hints: ['Two steps: filter the courses with σ, then keep only Title with π.', 'The σ goes inside the π: π[…](σ[…](Course)).'],
    },
    {
      id: 'ra-join', title: 'Glue Two Tables', difficulty: 2, concepts: ['Natural join ⋈'],
      prompt: 'List each <b>student name together with the grades</b> they earned (two columns: Name, Grade).',
      tip: 'Name lives in Student and Grade lives in Enrol. ⋈ matches rows on the attributes both tables share (here SID).',
      answer: 'π[Name, Grade](Student ⋈ Enrol)',
      hints: ['Student and Enrol share the attribute SID, so Student ⋈ Enrol pairs each student with their enrolments.', 'Join first, then π to keep just Name and Grade.'],
    },
    {
      id: 'ra-joinsel', title: 'High Achievers', difficulty: 2, concepts: ['Join + selection'],
      prompt: 'List the <b>names of students who scored above 80</b> in at least one course.',
      tip: 'Join the tables that hold the facts, filter with σ, then project the answer.',
      answer: 'π[Name](σ[Grade>80](Student ⋈ Enrol))',
      hints: ['You need Name (Student) and Grade (Enrol): join them first.', 'σ[Grade>80] on the joined relation, then π[Name].'],
    },
    {
      id: 'ra-minus', title: 'Who Is Missing?', difficulty: 3, concepts: ['Difference −'],
      prompt: 'List the <b>IDs of students who are not enrolled in any course</b>.',
      tip: 'Relational algebra has no "NOT". Instead, take everyone and subtract the ones who do appear.',
      answer: 'π[SID](Student) − π[SID](Enrol)',
      hints: ['All student IDs minus the IDs that appear in Enrol.', 'Both sides need the same single attribute: π[SID](…) − π[SID](…).'],
    },
    {
      id: 'ra-intersect', title: 'Both Courses', difficulty: 3, concepts: ['Intersection ∩', 'Set operations'],
      prompt: 'List the <b>IDs of students enrolled in both C1 and C2</b>.',
      tip: 'A single row can\'t be in two courses at once. Find the C1 students, find the C2 students, then keep who is in both.',
      answer: "π[SID](σ[CID='C1'](Enrol)) ∩ π[SID](σ[CID='C2'](Enrol))",
      hints: ["Build the set of students for C1 first: π[SID](σ[CID='C1'](Enrol)).", 'Do the same for C2, then put ∩ between the two.'],
    },
    {
      id: 'ra-lecturer', title: 'Three-Way Join', difficulty: 3, concepts: ['Multi-table join', 'Chain of tables'],
      prompt: 'List the <b>names of lecturers who teach a course in which some student scored below 60</b>.',
      tip: 'Follow the trail: Lecturer → Teaches → Enrol. Each neighbouring pair shares an attribute.',
      answer: 'π[LName](σ[Grade<60](Lecturer ⋈ Teaches ⋈ Enrol))',
      hints: ['Lecturer and Teaches share LID; Teaches and Enrol share CID.', 'Join all three, σ on Grade, then π[LName].'],
    },
    {
      id: 'ra-pairs', title: 'Same Major Pairs', difficulty: 4, concepts: ['Rename ρ', 'Product ×', 'Self-join'],
      prompt: 'List <b>pairs of different students (SID, SID2) who share the same major</b>. Show each pair once, with the smaller ID first.',
      tip: 'To compare a table with itself you need two copies with different attribute names. ρ renames; × pairs every row with every row.',
      answer: 'π[SID, SID2](σ[Major=Major2 ∧ SID<SID2](Student × ρ[SID->SID2, Name->Name2, Year->Year2, Major->Major2](Student)))',
      hints: ['Make a second copy of Student with every attribute renamed: ρ[SID->SID2, Name->Name2, …](Student).', 'Product of the two copies, σ on Major=Major2 and SID<SID2 (the < removes self-pairs and mirror pairs), then π[SID, SID2].'],
    },
    {
      id: 'ra-divide', title: 'All of Them', difficulty: 4, concepts: ['Division ÷', '"For all" queries'],
      prompt: 'List the <b>IDs of students enrolled in every CS course</b> (all courses whose Dept is CS).',
      tip: '"For every …" is the job of division. R ÷ S gives the A-values that appear in R together with every row of S.',
      answer: "π[SID, CID](Enrol) ÷ π[CID](σ[Dept='CS'](Course))",
      hints: ['Left side: pairs (SID, CID) from Enrol. Right side: the list of CS course IDs.', "π[SID, CID](Enrol) ÷ π[CID](σ[Dept='CS'](Course))"],
    },
  ];

  /* expected tables are computed from the model answers */
  ERD.RA_LEVELS.forEach((L) => {
    const ast = ERD.RA.parse(L.answer);
    L.expectShow = ERD.RA.evaluate(ast, ERD.RA_DB_SHOW).table;
    L.expectHidden = ERD.RA.evaluate(ERD.RA.parse(L.answer), ERD.RA_DB_HIDDEN).table;
  });
})();
