/* ERD Quest — levels. Attribute syntax:
   *key   _partial key (discriminator)   +multivalued   /derived   name(child,child) composite
   name|alias|alias  → accepted alternative spellings.
   Relationship ends: [entity, 'one'|'many', 'total'|'partial', role]  ('one' = arrow at that entity) */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  ERD.LEVELS = [
    {
      id: 'college',
      title: 'Community College',
      difficulty: 1,
      concepts: ['Entities', 'Attributes', 'Keys', '1:M', 'Optional participation'],
      prompt: `A community college wants to track which course each student is registered in.
Every student has a unique <b>student ID</b>, and the college stores each student's <b>name</b> (first name and last name), <b>date of birth</b> and <b>email</b>.
Each course has a unique <b>course ID</b>, a <b>course name</b>, a <b>description</b> and a number of <b>credits</b>.
A student can register for <b>only one</b> course, but a course may have <b>several</b> students.
A student <b>may</b> be entered in the system before choosing a course.`,
      tip: 'Start with the nouns (entities), then their facts (attributes), then the verb that links them (relationship).',
      entities: [
        { name: 'Student', x: 220, y: 330, side: 'up', attrs: ['*studentID|id|studentNo', 'name|fullName(firstName|fname,lastName|lname)', 'DOB', 'email'] },
        { name: 'Course', x: 780, y: 330, side: 'up', attrs: ['*courseID|id|courseCode', 'courseName|name|title', 'description|desc', 'credits|credit'] },
      ],
      relationships: [
        { name: 'Registers', alias: ['RegistersFor', 'Enrols', 'Enrolls', 'Takes', 'RegisteredIn'], ends: [['Student', 'many', 'partial'], ['Course', 'one', 'partial']],
          clue: '“A student can register for only one course” puts the arrow (ONE) at Course. “A student may be entered before choosing a course” means Student\'s participation is partial (single line).' },
      ],
    },
    {
      id: 'managers',
      title: 'Department Managers',
      difficulty: 1,
      concepts: ['1:1', 'Mandatory participation'],
      prompt: `A company records its employees and departments.
Each employee is identified by their <b>TRN</b> and has a <b>first name</b> and <b>last name</b>.
Each department has a unique <b>department name</b> and a <b>budget</b>.
Every department <b>must</b> be managed by <b>exactly one</b> employee, and an employee can manage <b>at most one</b> department.
Not every employee is a manager.`,
      tip: 'Read the relationship both ways, starting each direction with ONE occurrence.',
      entities: [
        { name: 'Employee', alias: ['Manager'], x: 220, y: 330, attrs: ['*TRN', 'firstName|fname', 'lastName|lname'] },
        { name: 'Department', alias: ['Dept'], x: 780, y: 330, attrs: ['*deptName|name|departmentName', 'budget'] },
      ],
      relationships: [
        { name: 'Manages', alias: ['ManagedBy', 'Heads'], ends: [['Employee', 'one', 'partial'], ['Department', 'one', 'total']],
          clue: 'One employee manages at most one department AND one department is managed by one employee, so there are arrows at BOTH ends (1:1). Every department MUST have a manager, so Department has a double line. Not every employee manages, so Employee keeps a single line.' },
      ],
    },
    {
      id: 'loans',
      title: 'Loans & Payments',
      difficulty: 2,
      concepts: ['Weak entity', 'Discriminator', 'Identifying relationship'],
      prompt: `A bank stores loans and the payments made on them.
Each loan has a unique <b>loan number</b> and an <b>amount</b>.
Payments are numbered 1, 2, 3… <b>separately for each loan</b>, so payment number 1 exists for many different loans.
For each payment the bank records the <b>payment number</b>, <b>payment date</b> and <b>payment amount</b>.
A payment <b>cannot exist</b> without its loan, and a loan may have many payments.`,
      tip: 'If something can only be identified with help from another entity, it is WEAK. Weak does not simply mean "mandatory".',
      entities: [
        { name: 'Loan', x: 220, y: 330, attrs: ['*loanNumber|loanNo|loanID', 'amount|loanAmount'] },
        { name: 'Payment', weak: true, x: 780, y: 330, attrs: ['_paymentNumber|paymentNo|payNo|payNumber', 'payDate|paymentDate|date', 'payAmount|paymentAmount|amount'] },
      ],
      relationships: [
        { name: 'Makes', alias: ['Has', 'Pays', 'LoanPayment', 'PaidBy', 'Receives', 'Repaid', 'For'], identifying: true, ends: [['Loan', 'one', 'partial'], ['Payment', 'many', 'total']],
          clue: 'A payment belongs to exactly one loan, so the arrow (ONE) is at Loan. A payment cannot exist without its loan, so Payment has a double line. The link to the owner is an IDENTIFYING relationship (double diamond).' },
      ],
    },
    {
      id: 'rentals',
      title: 'Book Rentals',
      difficulty: 2,
      concepts: ['M:N', 'Relationship attributes', 'Bridge relation'],
      prompt: `A bookstore rents books to its customers.
Each customer has a <b>customer ID</b>, <b>name</b>, <b>date of birth</b> and <b>email</b>.
Each book has a <b>book ID</b>, <b>author</b> and <b>title</b>.
A customer can rent <b>many</b> books, and over time a book can be rented by <b>many</b> customers.
The store must track the <b>date rented</b> and <b>date returned</b> every time a book is rented.
(Assume the store has only one copy of each book.)`,
      tip: 'If a fact describes the link between two entities and not either entity alone, it belongs on the relationship.',
      entities: [
        { name: 'Customer', alias: ['Client'], x: 220, y: 300, attrs: ['*customerID|id|custID', 'name|customerName', 'DOB', 'email'] },
        { name: 'Book', x: 780, y: 300, attrs: ['*bookID|id|ISBN', 'author', 'title'] },
      ],
      relationships: [
        { name: 'Rents', alias: ['Rental', 'Rent', 'Borrows', 'RentedBy'], ends: [['Customer', 'many', 'partial'], ['Book', 'many', 'partial']], attrs: ['dateRented|rentDate|rentedDate|dateOut', 'dateReturned|returnDate|returnedDate'], side: 'down',
          clue: 'Many customers ↔ many books: no arrows (M:N). Customers and books can exist without a rental, so both lines are single. Date rented/returned describe each rental, so they hang off the Rents diamond.' },
      ],
    },
    {
      id: 'gym',
      title: 'FitLife Gym',
      difficulty: 2,
      concepts: ['Composite', 'Multivalued', 'Derived'],
      prompt: `FitLife Gym registers its members.
Each member has a <b>member ID</b>, a <b>name</b> made up of first name and last name, a <b>date of birth</b>, and <b>one or more phone numbers</b>.
The gym also wants to see each member's <b>age</b>, which is <b>calculated</b> from the date of birth.
Each trainer has a <b>trainer ID</b>, a <b>name</b> and a <b>specialty</b>.
Every member <b>must</b> be assigned to exactly one trainer. A trainer may coach many members or none at all.`,
      tip: 'Composite = made of parts. Multivalued = several values (double oval). Derived = calculated (dashed oval).',
      entities: [
        { name: 'Member', x: 220, y: 340, attrs: ['*memberID|id|memberNo', 'name(firstName|fname,lastName|lname)', 'DOB', '+phone|phoneNumbers|phones|contactNo', '/age'] },
        { name: 'Trainer', alias: ['Coach'], x: 780, y: 340, attrs: ['*trainerID|id', 'name|trainerName', 'specialty|speciality'] },
      ],
      relationships: [
        { name: 'Coaches', alias: ['AssignedTo', 'Trains', 'Coached', 'Assigned', 'Has'], ends: [['Member', 'many', 'total'], ['Trainer', 'one', 'partial']],
          clue: 'Each member has exactly one trainer, so the arrow is at Trainer. Every member MUST be assigned, so Member has a double line. A trainer may coach none, so Trainer has a single line.' },
      ],
    },
    {
      id: 'boss',
      title: "Who's the Boss?",
      difficulty: 3,
      concepts: ['Unary (recursive)', 'Role names'],
      prompt: `A company stores its employees. Each employee has an <b>employee ID</b>, a <b>name</b> and a <b>salary</b>.
Some employees <b>supervise</b> other employees.
An employee may supervise <b>many</b> employees, but each employee has <b>at most one</b> supervisor.
The CEO has no supervisor.`,
      tip: 'A unary relationship connects the SAME entity twice. Drag two links from the diamond to the entity and give each a role name.',
      entities: [
        { name: 'Employee', alias: ['Staff'], x: 300, y: 330, attrs: ['*empID|employeeID|id|empNo', 'name|empName', 'salary'] },
      ],
      relationships: [
        { name: 'Supervises', alias: ['SupervisedBy', 'Manages', 'ReportsTo', 'Supervise'], x: 680, y: 330, ends: [['Employee', 'one', 'partial', 'supervisor'], ['Employee', 'many', 'partial', 'supervisee']],
          clue: 'Each employee has at most ONE supervisor, so one link has an arrow (the supervisor role). A supervisor can have many supervisees, so the other link has no arrow. The CEO has no supervisor and not everyone supervises, so both lines are single.' },
      ],
    },
    {
      id: 'library',
      title: 'People of the Library',
      difficulty: 3,
      concepts: ['Specialisation', 'ISA', 'Disjoint', 'Total'],
      prompt: `A library keeps records of people. Every person has a <b>person ID</b>, a <b>name</b>, a <b>date of birth</b> and an <b>email</b>.
A person is <b>either</b> an employee <b>or</b> a customer, <b>never both</b>, and <b>every</b> person must be one of the two.
Employees have a <b>salary</b>. Customers have a <b>credit rating</b>.`,
      tip: 'Shared attributes go on the general (super) entity. Each subtype keeps only its own attributes, and they inherit the key.',
      entities: [
        { name: 'Person', x: 500, y: 200, attrs: ['*personID|id', 'name', 'DOB', 'email'] },
        { name: 'Employee', alias: ['Staff'], x: 300, y: 470, side: 'down', attrs: ['salary'] },
        { name: 'Customer', alias: ['Member', 'Borrower'], x: 700, y: 470, side: 'down', attrs: ['creditRating|rating'] },
      ],
      relationships: [],
      isa: [{ super: 'Person', subs: ['Employee', 'Customer'], disjoint: true, total: true, x: 500, y: 335,
        clue: '“Either … or, never both” makes the specialisation DISJOINT. “Every person must be one of the two” makes it TOTAL (double line from Person to the triangle).' }],
    },
    {
      id: 'bookstaff',
      title: 'Rentals Need Staff',
      difficulty: 3,
      concepts: ['Aggregation', 'Relationship sets', 'Lecture 4'],
      prompt: `A bookstore rents books to its customers. Each customer has a <b>customer ID</b>, <b>name</b>, <b>date of birth</b> and <b>email</b>. Each book has a <b>book ID</b>, <b>author</b> and <b>title</b>.
A customer can rent many books and a book can be rented by many customers. The store tracks the <b>date rented</b> and <b>date returned</b> for every rental.
The store now also records its employees: each employee has an <b>employee ID</b>, <b>name</b>, <b>date of birth</b> and <b>email</b>.
<b>Every rental must be handled by an employee</b>. One employee can handle many rentals.`,
      tip: 'An employee handles a RENTAL, not a customer or a book on their own. When a relationship must take part in another relationship, wrap it in an aggregate (dashed box) and link to the box.',
      entities: [
        { name: 'Customer', alias: ['Client'], x: 180, y: 280, attrs: ['*customerID|id|custID', 'name|customerName', 'DOB', 'email'] },
        { name: 'Book', x: 760, y: 280, attrs: ['*bookID|id|ISBN', 'author', 'title'] },
        { name: 'Employee', alias: ['Staff', 'Worker'], x: 470, y: 640, side: 'down', attrs: ['*empID|employeeID|id', 'name|empName', 'DOB', 'email'] },
      ],
      relationships: [
        { name: 'Rents', alias: ['Rental', 'Rent', 'Borrows'], x: 470, y: 280, ends: [['Customer', 'many', 'partial'], ['Book', 'many', 'partial']], attrs: ['dateRented|rentDate|rentedDate', 'dateReturned|returnDate|returnedDate'], side: 'up',
          clue: 'Many customers rent many books: M:N, no arrows, single lines. The dates describe each rental, so they hang off the Rents diamond.' },
        { name: 'Handles', alias: ['Assigned', 'HandledBy', 'Processes', 'Manages'], x: 470, y: 470, ends: [['Employee', 'one', 'partial'], ['@Rents', 'many', 'total']],
          clue: 'Each rental is handled by ONE employee (arrow at Employee). EVERY rental must be handled, so the aggregate has a double line. An employee may handle none yet, so Employee keeps a single line.' },
      ],
    },
    {
      id: 'clinic',
      title: 'Mayo HealthCare (Exam Challenge)',
      difficulty: 4,
      concepts: ['Everything!', 'Aggregation', 'May 2026 exam'],
      prompt: `A private clinic needs a database to manage patient visits.
Each patient has an automatically generated <b>patient ID</b>, a <b>TRN</b>, a <b>name</b> (first, middle, last), a <b>date of birth</b> and <b>one or more phone numbers</b>.
Every doctor has a unique <b>doctor ID</b>, a <b>name</b> and an <b>email</b>. A doctor is <b>either</b> a general practitioner <b>or</b> a specialist. Specialists also have a <b>certification number</b> and a <b>consultation fee</b>.
Patients book appointments with doctors. An <b>appointment number</b> is unique <b>only within a specific doctor</b>, and each appointment records the <b>date/time</b> and a <b>status</b>. An appointment <b>cannot exist</b> unless the doctor exists, and each appointment is booked by exactly one patient.
During an appointment the doctor may diagnose one or more conditions. Each condition has a unique <b>code</b> and a <b>description</b>. For each condition diagnosed in an appointment, the clinic stores the doctor's <b>notes</b> and the <b>severity</b>.
For quality assurance, any diagnosis marked high severity <b>must be reviewed by a specialist</b> doctor. The clinic records the <b>review date</b> and the <b>review decision</b>. The review applies to the <b>specific diagnosis</b> made for that appointment.
A patient may <b>refer</b> other patients. Each patient is referred by at most one patient.`,
      tip: 'Work one sentence at a time. The review is about a diagnosis (a relationship!), so you will need an aggregate. Adapted from the May 2026 final exam, Question 1.',
      entities: [
        { name: 'Patient', x: 230, y: 330, side: 'up', attrs: ['*patientID|id', 'TRN', 'name(firstName|fname,middleName|mname,lastName|lname)', 'DOB', '+phone|phoneNumbers|phones'] },
        { name: 'Doctor', x: 880, y: 330, side: 'up', attrs: ['*doctorID|id', 'name|doctorName', 'email'] },
        { name: 'GP', alias: ['GeneralPractitioner', 'General'], x: 760, y: 640, side: 'down', attrs: [] },
        { name: 'Specialist', x: 1010, y: 640, side: 'down', attrs: ['certificationNo|certNo|certificationNumber|certificationID', 'consultationFee|fee'] },
        { name: 'Appointment', weak: true, x: 520, y: 600, side: 'down', attrs: ['_appointmentNo|apptNo|appointmentNumber', 'dateTime|date|appointmentDate|time|appointmentDateTime', 'status'] },
        { name: 'Condition', alias: ['Diagnosis'], x: 280, y: 950, side: 'down', attrs: ['*code|conditionCode', 'description|desc'] },
      ],
      relationships: [
        { name: 'Schedules', alias: ['Has', 'With', 'Attends', 'Holds', 'Sees', 'Conducts', 'BookedWith'], identifying: true, x: 700, y: 460, ends: [['Doctor', 'one', 'partial'], ['Appointment', 'many', 'total']],
          clue: 'An appointment number is only unique within a doctor, so Appointment is WEAK and Doctor is its owner. Use an identifying (double) diamond with the arrow at Doctor and a double line at Appointment.' },
        { name: 'Books', alias: ['Makes', 'Book', 'BookedBy'], x: 380, y: 470, ends: [['Patient', 'one', 'partial'], ['Appointment', 'many', 'total']],
          clue: 'Each appointment is booked by exactly one patient, so the arrow is at Patient and Appointment has a double line. A patient may have no appointments yet, so Patient has a single line.' },
        { name: 'Diagnoses', alias: ['Diagnosis', 'Diagnosed', 'Diagnose'], x: 280, y: 780, ends: [['Appointment', 'many', 'partial'], ['Condition', 'many', 'partial']], attrs: ['notes|doctorsNotes|note', 'severity|severityLevel'], side: 'left',
          clue: 'An appointment can have many conditions and a condition can be diagnosed in many appointments (M:N, no arrows). Notes and severity describe each diagnosis, so they belong on the relationship.' },
        { name: 'Refers', alias: ['Referral', 'ReferredBy', 'Refer'], x: 60, y: 560, ends: [['Patient', 'one', 'partial', 'referrer'], ['Patient', 'many', 'partial', 'referred']],
          clue: 'A patient is referred by at most ONE patient (arrow on the referrer role), and a referrer can refer many patients. Nobody is forced to refer anyone, so both lines are single.' },
        { name: 'Reviews', alias: ['Review', 'ReviewedBy', 'Reviewed'], x: 760, y: 880, ends: [['Specialist', 'one', 'partial', 'reviewer'], ['@Diagnoses', 'many', 'partial']], attrs: ['reviewDate|dateReviewed|date', 'decision|reviewDecision'], side: 'down',
          clue: 'The review is of a specific diagnosis, and a diagnosis is itself a relationship, so wrap Diagnoses in an aggregate and link Reviews to the box. Each diagnosis is reviewed by at most ONE specialist (arrow at Specialist). Only high-severity diagnoses are reviewed, so the aggregate\'s participation is partial.' },
      ],
      isa: [{ super: 'Doctor', subs: ['GP', 'Specialist'], disjoint: true, total: true, x: 880, y: 490,
        clue: 'A doctor is “either” a GP “or” a specialist, so the specialisation is DISJOINT and TOTAL (every doctor is one of the two).' }],
    },
    {
      id: 'mentorship',
      title: 'Student Mentorship Programme',
      difficulty: 4,
      concepts: ['Dec 2022 exam', 'Unary M:N', 'Aggregation', 'Composite'],
      prompt: `The university's Student Services Centre is starting a student mentorship programme and needs a database to track it.
For each student it stores the <b>name</b> (first, middle and last), <b>date of birth</b>, <b>gender</b>, <b>email address</b>, <b>phone number</b> and <b>programme year</b>. Students enrol in a programme of study, which has a <b>programme code</b>, <b>name</b>, <b>type</b> (undergraduate or postgraduate) and <b>duration</b>.
Students may <b>mentor other students</b> (mentees). A mentee's mentor may change over time, so the <b>date the mentorship began and ended</b> must be stored. When a mentorship ends, the mentor submits a report giving its <b>duration</b> and a <b>description</b>.
<b>Each mentorship must be supervised by a counselor</b> at the Centre. Students may also visit the Centre to speak to a counselor at any time; the <b>date of the visit</b> and a small <b>fee</b> of $500 are stored. They may see a different counselor on each visit. For each counselor the Centre stores the <b>name</b>, <b>employment date</b>, <b>contact number</b> and <b>email</b>.
<i>Assume each student has a student ID, each counselor has a counselor ID, and the report's duration and description are stored on the mentorship.</i>`,
      tip: 'Adapted from the December 2022 final exam, Question 1. The counselor supervises a MENTORSHIP (a link between two students), so that relationship must become an aggregate.',
      entities: [
        { name: 'Student', alias: ['Mentor', 'Mentee'], x: 330, y: 360, side: 'up', attrs: ['*studentID|id|studentNo', 'name(firstName|fname,middleName|mname,lastName|lname)', 'DOB', 'gender', 'email|emailAddress', 'phone|phoneNo|contactNo', 'programmeYear|year|progYear|yearOfStudy'] },
        { name: 'Programme', alias: ['Program', 'ProgrammeOfStudy', 'Course'], x: 330, y: 760, side: 'down', attrs: ['*programmeCode|code|progCode|programCode', 'name|programmeName|programName', 'type|programmeType', 'duration'] },
        { name: 'Counselor', alias: ['Counsellor'], x: 980, y: 360, side: 'up', attrs: ['*counselorID|counsellorID|id', 'name|counselorName', 'employmentDate|dateEmployed|empDate|hireDate', 'contactNo|phone|contactNumber', 'email'] },
      ],
      relationships: [
        { name: 'EnrollsIn', alias: ['Enrolls', 'Enrols', 'EnrolsIn', 'Enrol', 'Enroll', 'Studies', 'Registers'], x: 330, y: 570, ends: [['Student', 'many', 'total|partial'], ['Programme', 'one', 'partial|total']],
          clue: 'A student enrols in ONE programme (arrow at Programme); a programme has many students. Every student is enrolled, so Student has a double line (single is acceptable if you state the assumption).' },
        { name: 'Mentors', alias: ['Mentorship', 'Mentor', 'Mentoring', 'MentoredBy'], x: 70, y: 360, ends: [['Student', 'many|one', 'partial', 'mentor'], ['Student', 'many', 'partial', 'mentee']], attrs: ['startDate|dateBegan|beginDate|dateStarted', 'endDate|dateEnded', 'reportDuration|duration', 'reportDescription|description'], side: 'down',
          clue: 'Unary: Student is linked to itself twice, with roles mentor and mentee. A mentor has many mentees, and because a mentee\'s mentor changes over time, a mentee has many mentors (M:N). Not every student mentors or is mentored, so both lines are single. Start/end dates and the report belong on the relationship.' },
        { name: 'Supervises', alias: ['SupervisedBy', 'Oversees', 'Supervise'], x: 660, y: 150, ends: [['Counselor', 'one', 'partial|total'], ['@Mentors', 'many', 'total']],
          clue: 'A counselor supervises a mentorship, which is a relationship, so wrap Mentors in an aggregate. Each mentorship is supervised by ONE counselor (arrow at Counselor) and EVERY mentorship must be supervised (double line at the aggregate).' },
        { name: 'Visits', alias: ['Visit', 'SpeaksTo', 'Consults', 'Meets', 'Sees'], x: 660, y: 520, ends: [['Student', 'many', 'partial'], ['Counselor', 'many', 'partial']], attrs: ['visitDate|date|dateOfVisit', 'fee|visitFee'], side: 'down',
          clue: 'A student can visit many times and see a different counselor each time; a counselor sees many students (M:N). Visiting is optional. The visit date and fee describe each visit, so they belong on the relationship.' },
      ],
    },
    {
      id: 'pharma',
      title: 'Clinical Pharmacokinetics Research',
      difficulty: 4,
      concepts: ['May 2024 exam', 'Weak entity', 'ISA', 'Aggregation', 'Derived'],
      prompt: `A Clinical Pharmacokinetics division needs a database of its research projects.
Each research project has a system-generated <b>project ID</b>, a <b>description</b>, the <b>date it commenced</b> and a <b>status</b> (current, pending or complete). Each project is funded by a <b>single grant</b>.
A researcher may <b>work on several projects</b>; for each project they work on, the division stores the <b>date they started and ended</b> so it can <b>calculate the duration</b>. Each project <b>must be led by a principal researcher</b>.
For researchers it stores the <b>TRN</b>, <b>name</b>, <b>DOB</b>, <b>gender</b>, <b>email</b> and main <b>mobile number</b>. Researchers are <b>senior</b>, <b>adjunct</b>, <b>associate</b> or <b>graduate students</b> interning at the division. For graduate students it stores the <b>thesis topic</b> and the <b>university</b>.
Each project has experiments, <b>numbered sequentially for each project</b>, with a <b>sequence number</b>, <b>date conducted</b>, <b>result</b>, <b>duration</b> and a <b>list of subjects</b>.
The division records which drugs were used in each experiment and in what <b>quantity</b>. Drugs have a <b>drug code</b>, <b>name</b>, <b>expiry date</b> and the <b>name of the company</b> that provided it. <b>A drug used in a particular experiment must be authorised by a researcher.</b>
<i>Assume each grant has a grant ID and an amount.</i>`,
      tip: 'Adapted from the April/May 2024 final exam, Question 1. Experiments are numbered per project (weak!). Authorisation applies to a drug USED IN an experiment, which is a relationship, so you need an aggregate.',
      entities: [
        { name: 'Grant', alias: ['Funding'], x: 110, y: 330, attrs: ['*grantID|grantNo|id', 'amount|grantAmount'] },
        { name: 'Project', alias: ['ResearchProject'], x: 480, y: 330, attrs: ['*projectID|id', 'description|desc', 'dateCommenced|startDate|commencedDate|dateStarted', 'status|stage'] },
        { name: 'Researcher', x: 1000, y: 330, attrs: ['*TRN', 'name', 'DOB', 'gender', 'email', 'mobile|mobileNo|phone|mobileNumber'] },
        { name: 'Senior', alias: ['SeniorResearcher'], x: 1110, y: 600, side: 'down', attrs: [] },
        { name: 'Adjunct', alias: ['AdjunctResearcher'], x: 1250, y: 600, side: 'down', attrs: [] },
        { name: 'Associate', alias: ['AssociateResearcher'], x: 1390, y: 600, side: 'down', attrs: [] },
        { name: 'GraduateStudent', alias: ['Graduate', 'GradStudent', 'Intern', 'GraduateIntern'], x: 1560, y: 600, side: 'down', attrs: ['thesisTopic|thesis|topic', 'university|universityName'] },
        { name: 'Experiment', weak: true, x: 480, y: 690, side: 'right', attrs: ['_sequenceNo|seqNo|sequenceNumber|experimentNo|seq', 'dateConducted|date', 'result|results', 'duration', '+subjects|subject|subjectList|listOfSubjects'] },
        { name: 'Drug', alias: ['Drugs'], x: 480, y: 1040, side: 'down', attrs: ['*drugCode|code', 'name|drugName', 'expiryDate|expiry|expDate', 'companyName|company|drugCompany|manufacturer|pharmaceuticalCompany'] },
      ],
      relationships: [
        { name: 'Funds', alias: ['FundedBy', 'Funding', 'Finances', 'Sponsors'], x: 295, y: 330, ends: [['Grant', 'one', 'partial|total'], ['Project', 'many', 'total']],
          clue: 'Each project is funded by a SINGLE grant, so the arrow is at Grant, and every project must have one (double line at Project). Whether a grant can exist without a project is your assumption.' },
        { name: 'WorksOn', alias: ['Works', 'WorkOn', 'AssignedTo', 'Researches'], x: 740, y: 230, ends: [['Researcher', 'many', 'partial|total'], ['Project', 'many', 'partial|total']], attrs: ['startDate|dateStarted', 'endDate|dateEnded', '/duration|timeSpent'], side: 'up',
          clue: 'A researcher works on several projects and a project has several researchers (M:N). Start/end dates describe the work on a project, so they go on the relationship, and duration is CALCULATED from them (derived, dashed oval).' },
        { name: 'Leads', alias: ['LedBy', 'Lead', 'Heads', 'PrincipalOf', 'Manages'], x: 740, y: 430, ends: [['Researcher', 'one', 'partial'], ['Project', 'many', 'total']],
          clue: 'Each project MUST be led by ONE principal researcher: arrow at Researcher, double line at Project. Not every researcher leads a project.' },
        { name: 'Conducts', alias: ['Has', 'Includes', 'Contains', 'Runs', 'Performs'], identifying: true, x: 480, y: 510, ends: [['Project', 'one', 'partial|total'], ['Experiment', 'many', 'total']],
          clue: 'Experiments are numbered sequentially FOR EACH project, so Experiment is weak (sequence number is its discriminator) and is owned by Project through an identifying relationship.' },
        { name: 'Uses', alias: ['Used', 'UsedIn', 'Administers', 'Tests'], x: 480, y: 870, ends: [['Experiment', 'many', 'partial|total'], ['Drug', 'many', 'partial']], attrs: ['quantity|qty|amount'], side: 'left',
          clue: 'An experiment can use many drugs and a drug can be used in many experiments (M:N). The quantity describes the drug in that experiment, so it belongs on the relationship.' },
        { name: 'Authorises', alias: ['Authorizes', 'AuthorisedBy', 'AuthorizedBy', 'Approves', 'Authorisation', 'Authorization'], x: 860, y: 870, ends: [['Researcher', 'one', 'partial'], ['@Uses', 'many', 'total']],
          clue: 'A researcher authorises a drug used in a particular experiment, which is the Uses relationship, so wrap Uses in an aggregate. Each use is authorised by ONE researcher (arrow) and every use MUST be authorised (double line at the aggregate).' },
      ],
      isa: [{ super: 'Researcher', subs: ['Senior', 'Adjunct', 'Associate', 'GraduateStudent'], disjoint: true, total: true, x: 1250, y: 450,
        clue: 'The four researcher types are listed as the kinds of researcher, so assume each researcher is exactly one type: DISJOINT and TOTAL. Only graduate students have extra attributes.' }],
    },
    {
      id: 'jambeat',
      title: 'JamBeat Records',
      difficulty: 4,
      concepts: ['Aug 2026 exam', 'ISA', 'Weak entity', 'Aggregation', 'Unary'],
      prompt: `JamBeat Records Ltd. wants a database for its recording artists, albums and music awards.
An automatically generated <b>album ID</b> identifies each album, and the company records the <b>album title</b>, <b>release date</b> and <b>genre</b>. Albums are <b>either</b> studio albums <b>or</b> live albums. For studio albums it records the <b>recording studio</b> and <b>producer</b>; for live albums, the <b>concert venue</b> and <b>performance date</b>.
Each album contains several tracks. Tracks are <b>numbered sequentially within an album</b>, and each track has a <b>title</b> and <b>duration</b>.
Artists are identified by an <b>artist ID</b>, with a <b>name</b> (first, middle and last), <b>stage name</b>, <b>email</b> and <b>all contact numbers</b>. Artists may perform on more than one track, and each track may feature many artists. For each performance the company records the <b>instrument</b> played and <b>which artist was the lead</b> performer.
Each year the company presents awards in recognition of <b>an artist's performance on a particular track</b>. For each award it records the <b>award name</b>, <b>category</b> and <b>year</b> presented.
An album may be <b>related to another album</b> as a sequel, remix or tribute album.
<i>Assume each award has an award ID.</i>`,
      tip: 'Adapted from the July/August 2026 final exam, Question 1. An award recognises a PERFORMANCE (artist on a track), which is a relationship, so it needs an aggregate.',
      entities: [
        { name: 'Album', x: 300, y: 330, attrs: ['*albumID|id', 'title|albumTitle', 'releaseDate|dateReleased', 'genre'] },
        { name: 'StudioAlbum', alias: ['Studio'], x: 150, y: 640, side: 'down', attrs: ['recordingStudio|studio|studioName', 'producer'] },
        { name: 'LiveAlbum', alias: ['Live'], x: 450, y: 640, side: 'down', attrs: ['venue|concertVenue', 'performanceDate|dateOfPerformance|date'] },
        { name: 'Track', alias: ['Song'], weak: true, x: 760, y: 330, side: 'down', attrs: ['_trackNo|trackNumber|number|trackNum', 'title|trackTitle', 'duration|length'] },
        { name: 'Artist', alias: ['Performer'], x: 1280, y: 330, side: 'right', attrs: ['*artistID|id', 'name(firstName|fname,middleName|mname,lastName|lname)', 'stageName', 'email', '+contactNo|phone|contactNumber|contactNumbers|phoneNumbers'] },
        { name: 'Award', x: 1020, y: 760, side: 'down', attrs: ['*awardID|id', 'awardName|name', 'category|awardCategory', 'year|yearPresented'] },
      ],
      relationships: [
        { name: 'Contains', alias: ['Has', 'Includes', 'Holds', 'On'], identifying: true, x: 530, y: 330, ends: [['Album', 'one', 'total|partial'], ['Track', 'many', 'total']],
          clue: 'Tracks are numbered within an album, so Track is WEAK (track number is the discriminator) and Album owns it through an identifying relationship: arrow at Album, double line at Track.' },
        { name: 'Performs', alias: ['PerformsOn', 'Performance', 'Features', 'Plays', 'Perform'], x: 1020, y: 330, ends: [['Artist', 'many', 'partial|total'], ['Track', 'many', 'total|partial']], attrs: ['instrument|instrumentPlayed', 'isLead|lead|leadPerformer|leadArtist|isLeadPerformer'], side: 'up',
          clue: 'Artists perform on many tracks and tracks feature many artists (M:N). Instrument and lead performer describe each performance, so they belong on the relationship.' },
        { name: 'Recognises', alias: ['Recognizes', 'Wins', 'Receives', 'AwardedFor', 'Awarded', 'Presented', 'Recognition', 'Honours', 'GivenFor'], x: 1020, y: 590, ends: [['Award', 'many', 'total'], ['@Performs', 'one', 'partial']],
          clue: 'An award recognises an artist\'s performance on a track, which is the Performs relationship, so wrap Performs in an aggregate. Each award is for ONE performance (arrow at the aggregate) and every award must recognise one (double line at Award). Not every performance wins.' },
        { name: 'RelatedTo', alias: ['Related', 'Relates', 'IsRelatedTo', 'Sequel', 'BasedOn'], x: 60, y: 330, ends: [['Album', 'one|many', 'partial', 'original'], ['Album', 'many', 'partial', 'related']], attrs: ['relationType|type|relationshipType|relation'], side: 'down',
          clue: 'Unary: Album is linked to itself, with roles original and related. A sequel/remix/tribute relates to another album (one original), and an original can have many related albums. The kind of relation (sequel, remix or tribute) describes the link, so it is an attribute of the relationship.' },
      ],
      isa: [{ super: 'Album', subs: ['StudioAlbum', 'LiveAlbum'], disjoint: true, total: true, x: 300, y: 480,
        clue: 'Albums are classified as “either” studio “or” live, so the specialisation is DISJOINT and TOTAL.' }],
    },
  ];
})();
