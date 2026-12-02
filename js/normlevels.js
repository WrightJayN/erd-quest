/* ERD Quest — normalization levels.
   fds: 'A,B -> C,D' strings. rows: sample data that really obeys the dependencies.
   target: the normal form every table of the decomposition must reach. answer: a model decomposition. */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  ERD.NORM_LEVELS = [
    {
      id: 'n-enrol', title: 'Enrolment Mix-up', difficulty: 1, target: '4NF',
      concepts: ['Candidate key', 'Partial dependency', '2NF'],
      prompt: `A college keeps everything about enrolments in <b>one table</b>. Each row says which student took which course and what grade they got.
A student has one name, a course has one title, and a student gets <b>one grade per course</b>.`,
      tip: 'Ask of every column: "what do I need to know to look this up?" If you only need part of the key, that is a partial dependency.',
      attrs: ['StudentID', 'StudentName', 'CourseID', 'CourseTitle', 'Grade'],
      rows: [
        ['S01', 'Ana Brown', 'C10', 'Databases', 78],
        ['S01', 'Ana Brown', 'C20', 'Networks', 85],
        ['S02', 'Kemar Reid', 'C10', 'Databases', 64],
        ['S03', 'Tia Lee', 'C20', 'Networks', 91],
        ['S03', 'Tia Lee', 'C10', 'Databases', 70],
      ],
      fds: ['StudentID -> StudentName', 'CourseID -> CourseTitle', 'StudentID, CourseID -> Grade'],
      anomaly: 'Ana\'s name is stored twice and "Databases" three times. Rename a course and you must edit every row (update anomaly). A course nobody has taken yet can\'t be stored at all (insert anomaly).',
      hints: {
        key: 'Which attributes together tell you exactly one row? A student takes many courses, and a course has many students.',
        nf: 'Look at StudentName: do you need the whole key to find it, or only StudentID?',
        decomp: 'Give each "thing" its own table (Student, Course), and keep the grade in a table that links the two.',
      },
      answer: [
        { name: 'Student', attrs: ['StudentID', 'StudentName'] },
        { name: 'Course', attrs: ['CourseID', 'CourseTitle'] },
        { name: 'Enrolment', attrs: ['StudentID', 'CourseID', 'Grade'] },
      ],
    },
    {
      id: 'n-emp', title: 'Employees & Departments', difficulty: 1, target: '4NF',
      concepts: ['Transitive dependency', '3NF'],
      prompt: `A company stores each employee together with their department's details.
Every employee works in <b>exactly one</b> department. Each department has one name and one phone number.`,
      tip: 'A non-key column should depend on "the key, the whole key and nothing but the key". Here something depends on a column that is not the key.',
      attrs: ['EmpID', 'EmpName', 'DeptID', 'DeptName', 'DeptPhone'],
      rows: [
        ['E1', 'Marcus Hall', 'D1', 'Sales', '555-0101'],
        ['E2', 'Lena Cruz', 'D1', 'Sales', '555-0101'],
        ['E3', 'Omar Said', 'D2', 'IT', '555-0202'],
        ['E4', 'Priya Nair', 'D2', 'IT', '555-0202'],
        ['E5', 'Sam Ortiz', 'D3', 'HR', '555-0303'],
      ],
      fds: ['EmpID -> EmpName, DeptID', 'DeptID -> DeptName, DeptPhone'],
      anomaly: 'The Sales phone number appears in every Sales row. If the department moves, you must change every employee row. Delete the last HR employee and you lose the fact that HR exists (delete anomaly).',
      hints: {
        key: 'EmpID alone points to one row. Can any smaller set do it? Is anything left over to add?',
        nf: 'There is only one attribute in the key, so no partial dependency is possible. Check DeptName: does EmpID give it directly, or through DeptID?',
        decomp: 'Pull out whatever DeptID determines into its own table, and leave DeptID behind as the link.',
      },
      answer: [
        { name: 'Employee', attrs: ['EmpID', 'EmpName', 'DeptID'] },
        { name: 'Department', attrs: ['DeptID', 'DeptName', 'DeptPhone'] },
      ],
    },
    {
      id: 'n-clinic', title: 'Clinic Appointments', difficulty: 2, target: '4NF',
      concepts: ['Two transitive dependencies', '3NF'],
      prompt: `A clinic records every appointment with the patient's and the doctor's details beside it.
An appointment is for <b>one patient</b> with <b>one doctor</b> on one date. A doctor has one specialty.`,
      tip: 'One table can hide more than one transitive dependency. Each "determinant" that is not a key wants a table of its own.',
      attrs: ['ApptID', 'ApptDate', 'PatientID', 'PatientName', 'DoctorID', 'DoctorName', 'Specialty'],
      rows: [
        ['A1', '2026-03-02', 'P1', 'Jo Grant', 'D1', 'Dr Shaw', 'Cardiology'],
        ['A2', '2026-03-02', 'P2', 'Mia Cole', 'D1', 'Dr Shaw', 'Cardiology'],
        ['A3', '2026-03-04', 'P1', 'Jo Grant', 'D2', 'Dr Ito', 'Dermatology'],
        ['A4', '2026-03-05', 'P3', 'Ray Fox', 'D2', 'Dr Ito', 'Dermatology'],
        ['A5', '2026-03-09', 'P2', 'Mia Cole', 'D2', 'Dr Ito', 'Dermatology'],
      ],
      fds: ['ApptID -> ApptDate, PatientID, DoctorID', 'PatientID -> PatientName', 'DoctorID -> DoctorName, Specialty'],
      anomaly: 'Jo Grant\'s name is repeated for each visit, and Dr Ito\'s specialty for every appointment. A patient who has not booked yet can\'t be recorded.',
      hints: {
        key: 'ApptID appears once per row. Does it reach every other column?',
        nf: 'The key is a single column, so look for a dependency that passes through PatientID or DoctorID.',
        decomp: 'You need three tables: the appointment itself, plus one for each person that the appointment points to.',
      },
      answer: [
        { name: 'Appointment', attrs: ['ApptID', 'ApptDate', 'PatientID', 'DoctorID'] },
        { name: 'Patient', attrs: ['PatientID', 'PatientName'] },
        { name: 'Doctor', attrs: ['DoctorID', 'DoctorName', 'Specialty'] },
      ],
    },
    {
      id: 'n-orders', title: 'Order Lines', difficulty: 2, target: '4NF',
      concepts: ['Composite key', 'Partial + transitive', 'Lossless join'],
      prompt: `A shop keeps one row for each <b>product on each order</b>.
An order belongs to one customer and has one date. A product has one name and one price. Each order line has a quantity.`,
      tip: 'Do the partial dependencies first (split on parts of the key), then check each new table for transitive ones.',
      attrs: ['OrderID', 'ProductID', 'CustomerID', 'CustomerName', 'OrderDate', 'ProductName', 'UnitPrice', 'Qty'],
      rows: [
        ['O1', 'P1', 'C1', 'Zara Wells', '2026-02-01', 'Pen', 2.5, 10],
        ['O1', 'P2', 'C1', 'Zara Wells', '2026-02-01', 'Stapler', 12, 1],
        ['O2', 'P1', 'C2', 'Dev Rao', '2026-02-03', 'Pen', 2.5, 4],
        ['O3', 'P3', 'C1', 'Zara Wells', '2026-02-07', 'Folder', 1.2, 25],
        ['O3', 'P1', 'C1', 'Zara Wells', '2026-02-07', 'Pen', 2.5, 5],
      ],
      fds: ['OrderID -> CustomerID, OrderDate', 'CustomerID -> CustomerName', 'ProductID -> ProductName, UnitPrice', 'OrderID, ProductID -> Qty'],
      anomaly: 'The price of a Pen is stored on every line that mentions a Pen, and Zara\'s name on every one of her lines. A product that has never been ordered can\'t be stored.',
      hints: {
        key: 'A single order has many products, and a product is on many orders. What identifies one line?',
        nf: 'Qty needs both parts of the key. What about CustomerID and UnitPrice?',
        decomp: 'Four tables: the order header, the customer, the product and the order line (the only table that needs both keys).',
      },
      answer: [
        { name: 'Orders', attrs: ['OrderID', 'CustomerID', 'OrderDate'] },
        { name: 'Customer', attrs: ['CustomerID', 'CustomerName'] },
        { name: 'Product', attrs: ['ProductID', 'ProductName', 'UnitPrice'] },
        { name: 'OrderLine', attrs: ['OrderID', 'ProductID', 'Qty'] },
      ],
    },
    {
      id: 'n-servicing', title: 'Car Servicing (Past Paper)', difficulty: 3, target: '4NF',
      concepts: ['Multi-valued dependency', 'Partial + transitive', '4NF'],
      prompt: `A garage records each <b>service job</b>. A job has one date, one customer and one mechanic. A job can use <b>several replacement parts</b>, and each part is listed on its own row.
Customers and mechanics each have one name.`,
      tip: 'The parts used on a job are independent of the other facts about the job. A fact that repeats for every part is a sign of redundancy.',
      attrs: ['JobNo', 'ServiceDate', 'CustomerID', 'CustomerName', 'MechanicID', 'MechanicName', 'ReplacementPart'],
      rows: [
        ['J001', '02-Jun-2026', 'C101', 'John Brown', 'M01', 'David Green', 'Oil Filter'],
        ['J001', '02-Jun-2026', 'C101', 'John Brown', 'M01', 'David Green', 'Engine Oil'],
        ['J002', '04-Jun-2026', 'C102', 'Lisa Smith', 'M03', 'Karen White', 'Brake Pads'],
        ['J002', '04-Jun-2026', 'C102', 'Lisa Smith', 'M03', 'Karen White', 'Brake Fluid'],
        ['J003', '06-Jun-2026', 'C103', 'Mark Johnson', 'M02', 'Peter Lewis', 'Air Filter'],
      ],
      fds: ['JobNo -> ServiceDate, CustomerID, MechanicID', 'CustomerID -> CustomerName', 'MechanicID -> MechanicName'],
      mvds: ['JobNo ->> ReplacementPart'],
      anomaly: "John Brown's name and the job date repeat for every part. Add a new part to J001 and you must copy all the job details again; a job with no parts yet can't be recorded at all (the key includes ReplacementPart).",
      hints: {
        key: 'A job can have many parts, so JobNo alone repeats. What do you need to add to make each row unique?',
        nf: 'JobNo → ServiceDate needs only part of the key (JobNo, ReplacementPart).',
        decomp: 'Pull out the job facts, the customer, the mechanic, and keep one small table for the parts of each job (JobNo, ReplacementPart).',
      },
      answer: [
        { name: 'Job', attrs: ['JobNo', 'ServiceDate', 'CustomerID', 'MechanicID'] },
        { name: 'Customer', attrs: ['CustomerID', 'CustomerName'] },
        { name: 'Mechanic', attrs: ['MechanicID', 'MechanicName'] },
        { name: 'JobPart', attrs: ['JobNo', 'ReplacementPart'] },
      ],
    },
    {
      id: 'n-project', title: 'Project Staffing', difficulty: 3, target: '4NF',
      concepts: ['Chain of dependencies', 'Dependency preservation'],
      prompt: `A firm tracks <b>which employees work on which projects</b> and for how many hours.
Each project has one name and one project manager. A manager has one phone number. Hours are recorded <b>per employee per project</b>.`,
      tip: 'Follow the arrows: ProjectID → ProjectManager → ManagerPhone is a chain. Cut the chain at the link that is not a key.',
      attrs: ['EmpID', 'ProjectID', 'EmpName', 'ProjectName', 'ProjectManager', 'ManagerPhone', 'Hours'],
      rows: [
        ['E1', 'P1', 'Ana', 'Payroll', 'Kim', '555-0111', 12],
        ['E1', 'P2', 'Ana', 'Website', 'Lou', '555-0222', 8],
        ['E2', 'P1', 'Ben', 'Payroll', 'Kim', '555-0111', 20],
        ['E3', 'P2', 'Cy', 'Website', 'Lou', '555-0222', 15],
        ['E3', 'P3', 'Cy', 'Mobile', 'Kim', '555-0111', 6],
      ],
      fds: ['EmpID -> EmpName', 'ProjectID -> ProjectName, ProjectManager', 'ProjectManager -> ManagerPhone', 'EmpID, ProjectID -> Hours'],
      anomaly: 'Kim\'s phone number is stored in every row of every project Kim manages. Ben exists only inside his assignment rows: remove his last assignment and you lose Ben altogether (delete anomaly).',
      hints: {
        key: 'Neither EmpID nor ProjectID alone reaches Hours. Together they reach everything.',
        nf: 'EmpName needs only EmpID: that is the first violation. Fix that, and then watch the chain through ProjectManager.',
        decomp: 'Four tables: Employee, Project (with its manager), Manager (with phone) and the Assignment that holds Hours.',
      },
      answer: [
        { name: 'Employee', attrs: ['EmpID', 'EmpName'] },
        { name: 'Project', attrs: ['ProjectID', 'ProjectName', 'ProjectManager'] },
        { name: 'Manager', attrs: ['ProjectManager', 'ManagerPhone'] },
        { name: 'Assignment', attrs: ['EmpID', 'ProjectID', 'Hours'] },
      ],
    },
    {
      id: 'n-tutor', title: 'Tutor Matching (BCNF)', difficulty: 4, target: 'BCNF',
      concepts: ['3NF vs BCNF', 'Overlapping keys', 'Lost dependency'],
      prompt: `A tutoring centre records which tutor helps which student in which subject.
A student has <b>one tutor per subject</b>. Each tutor teaches <b>exactly one subject</b>, but a subject can have several tutors.`,
      tip: 'Every attribute here is part of some key, so 3NF is satisfied. BCNF is stricter: every determinant must be a key.',
      attrs: ['StudentID', 'Subject', 'Tutor'],
      rows: [
        ['S1', 'Math', 'Dr Gray'],
        ['S2', 'Math', 'Dr Fox'],
        ['S3', 'Math', 'Dr Gray'],
        ['S1', 'Physics', 'Dr Hall'],
        ['S3', 'Physics', 'Dr Hall'],
      ],
      fds: ['StudentID, Subject -> Tutor', 'Tutor -> Subject'],
      anomaly: 'Dr Gray\'s subject is stored in every row Dr Gray appears in. If Dr Gray switches to Physics you must update many rows, or the data contradicts itself.',
      hints: {
        key: 'There are two candidate keys here. Try {StudentID, Subject}, then try swapping Subject for Tutor.',
        nf: 'Every attribute is in some key, so there are no non-prime attributes to cause a 2NF or 3NF violation. What about the determinant Tutor?',
        decomp: 'Split on the offending dependency: Tutor → Subject becomes its own table, and Tutor stays behind to link students to tutors.',
      },
      answer: [
        { name: 'TutorSubject', attrs: ['Tutor', 'Subject'] },
        { name: 'StudentTutor', attrs: ['StudentID', 'Tutor'] },
      ],
      lesson: 'BCNF decomposition is always lossless but can lose a dependency. Here "a student has one tutor per subject" can no longer be enforced inside one table. That is the classic reason 3NF is sometimes preferred in practice.',
    },
    {
      id: 'n-hobby', title: 'Courses & Hobbies (4NF)', difficulty: 4, target: '4NF',
      concepts: ['Multi-valued dependency', 'BCNF vs 4NF'],
      prompt: `A student can take <b>several courses</b> and has <b>several hobbies</b>. Courses and hobbies have nothing to do with each other, but both are stored in the same table, so every course is paired with every hobby.`,
      tip: 'This table has no functional dependencies at all, so it is already in BCNF. 4NF looks for independent multi-valued facts about the same attribute.',
      attrs: ['StudentID', 'Course', 'Hobby'],
      rows: [
        [101, 'Database Design', 'Singing'],
        [101, 'Database Design', 'Gaming'],
        [101, 'Programming I', 'Singing'],
        [101, 'Programming I', 'Gaming'],
        [102, 'Physics', 'Cooking'],
      ],
      fds: [],
      mvds: ['StudentID ->> Course', 'StudentID ->> Hobby'],
      anomaly: "To record a new hobby for student 101 you must add a row for every course they take. To add a hobby for student 102 you must invent a course (\"???\"), or the hobby can't be stored.",
      hints: {
        key: 'There are no FDs, so every attribute is needed: the key is all three attributes together.',
        nf: 'No FDs means no violations up to BCNF. Are Course and Hobby independent of each other for the same student?',
        decomp: "One table per independent fact: the student's courses, and the student's hobbies.",
      },
      answer: [
        { name: 'Student_Course', attrs: ['StudentID', 'Course'] },
        { name: 'Student_Hobby', attrs: ['StudentID', 'Hobby'] },
      ],
      lesson: 'A relation can be in BCNF and still have redundancy. 4NF removes it by splitting independent multi-valued facts into separate tables.',
    },
  ];
  ERD.NORM_LEVELS.forEach((L) => { L.fds = L.fds.map(ERD.Norm.parseFD); L.mvds = (L.mvds || []).map(ERD.Norm.parseFD); });
})();
