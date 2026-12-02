/* ERD Quest — SQL levels, modelled on the CMP2018 past-paper SQL questions (SELECT with joins/aggregates/subqueries,
   UPDATE/DELETE/INSERT, CREATE TABLE with constraints, ALTER TABLE, CREATE VIEW).
   Two copies of the company database: SQL_DATA_SHOW (displayed) and SQL_DATA_HIDDEN (marking only, with edge cases). */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  ERD.SQL_DATA_SHOW = {
    Department: [[1, 'Sales', 'Kingston'], [2, 'IT', 'Mandeville'], [3, 'HR', 'Kingston']],
    Employee: [
      [101, 'Ana', 'Brown', 'Manager', '2018-03-01', 150000, 1, null],
      [102, 'Ben', 'Reid', 'Analyst', '2020-06-15', 90000, 2, 101],
      [103, 'Cleo', 'Lee', 'Developer', '2021-01-10', 110000, 2, 102],
      [104, 'Dev', 'Shaw', 'Clerk', '2019-09-30', 60000, 1, 101],
      [105, 'Eli', 'Penn', 'Developer', '2022-02-20', 105000, 2, 102],
      [106, 'Fay', 'Gray', 'Clerk', '2017-11-05', 55000, 3, null],
    ],
    Client: [[3001, 'Sarah', 'Blake', 'sarah@mail.com'], [3002, 'Tom', 'Grant', 'tom@mail.com'], [3003, 'Uma', 'Cole', 'uma@mail.com'], [3004, 'Pam', 'Pendle', 'pam@mail.com']],
    Project: [
      [1, 'Website Redesign', 'in progress', 50000, 3001, 103],
      [2, 'Payroll App', 'pending', 80000, 3002, 103],
      [3, 'Mobile App', 'complete', 120000, 3001, 105],
      [4, 'Audit', 'pending', 30000, 3003, 102],
    ],
  };
  ERD.SQL_DATA_HIDDEN = {
    Department: [[1, 'Sales', 'Montego Bay'], [2, 'IT', 'Kingston'], [3, 'HR', 'Kingston'], [4, 'Finance', 'Mandeville']],
    Employee: [
      [201, 'Gus', 'Hall', 'Manager', '2016-05-12', 140000, 4, null],
      [202, 'Hana', 'Ito', 'Analyst', '2019-12-31', 95000, 2, 201],
      [203, 'Ivan', 'Moss', 'Developer', '2020-01-01', 120000, 2, 202],
      [204, 'Jade', 'Penny', 'Clerk', '2018-08-08', 50000, 1, 201],
      [205, 'Kai', 'Nunez', 'Developer', '2023-03-03', 120000, 2, 202],
      [206, 'Lia', 'Otis', 'Analyst', '2021-07-07', 70000, 4, 201],
      [207, 'Max', 'Quill', 'Clerk', '2015-02-02', 52000, 3, null],
    ],
    Client: [[3001, 'Ola', 'Park', 'ola@mail.com'], [3002, 'Pia', 'Dunn', 'pia@mail.com'], [3003, 'Quin', 'Rowe', 'quin@mail.com'], [3004, 'Rex', 'Penfold', 'rex@mail.com'], [3005, 'Sue', 'Tate', 'sue@mail.com']],
    Project: [
      [1, 'Intranet', 'complete', 90000, 3001, 203],
      [2, 'CRM', 'in progress', 90000, 3001, 205],
      [3, 'Billing', 'pending', 60000, 3002, 203],
      [4, 'Portal', 'pending', 90000, 3003, 202],
      [5, 'Archive', 'complete', 20000, 3005, 206],
    ],
  };

  const dialect = 'This practice engine is SQLite, so join text with <code>||</code>. Your exam may use another dialect (the ideas are the same).';

  ERD.SQL_LEVELS = [
    {
      id: 's-select', kind: 'select', title: 'Basic SELECT', difficulty: 1, concepts: ['SELECT', 'WHERE'],
      prompt: 'Display the <b>first and last names</b> of every employee who earns <b>more than 100,000</b>.',
      tip: 'SELECT chooses the columns, FROM names the table, WHERE keeps only the rows that satisfy a condition.',
      answer: 'SELECT firstName, lastName FROM Employee WHERE salary > 100000',
      hints: ['You only need the Employee table.', 'SELECT firstName, lastName FROM Employee WHERE …'],
    },
    {
      id: 's-order', kind: 'select', ordered: true, title: 'Sorting', difficulty: 1, concepts: ['ORDER BY', 'Concatenation'],
      prompt: 'Display each employee\'s <b>full name</b> (first name, a space, then last name, in ONE column) and their <b>position</b>, sorted by <b>last name</b> A to Z.',
      tip: `ORDER BY sorts the result. ${dialect}`,
      answer: "SELECT firstName || ' ' || lastName AS fullName, position FROM Employee ORDER BY lastName",
      hints: ["Join the two names with ||: firstName || ' ' || lastName", 'End the query with ORDER BY lastName.'],
    },
    {
      id: 's-join', kind: 'select', title: 'Joining Tables', difficulty: 2, concepts: ['INNER JOIN', 'ON'],
      prompt: 'Display each employee\'s <b>first name, last name and the name of their department</b>.',
      tip: 'An INNER JOIN pairs rows from two tables where the ON condition is true. The condition usually matches a foreign key to a primary key.',
      answer: 'SELECT e.firstName, e.lastName, d.deptName FROM Employee e INNER JOIN Department d ON e.deptID = d.deptID',
      hints: ['Employee has deptID, which points at Department.deptID.', 'FROM Employee e INNER JOIN Department d ON e.deptID = d.deptID'],
    },
    {
      id: 's-agg', kind: 'select', ordered: true, title: 'Totals per Group', difficulty: 2, concepts: ['SUM', 'GROUP BY', 'ORDER BY'],
      prompt: 'What is the <b>total salary bill for each department</b>? Show the <b>department name and the total</b>, with the department names in <b>ascending order</b>.',
      tip: 'Aggregate functions (SUM, COUNT, MAX, MIN, AVG) collapse many rows into one. GROUP BY decides what the groups are.',
      answer: 'SELECT d.deptName, SUM(e.salary) FROM Employee e INNER JOIN Department d ON e.deptID = d.deptID GROUP BY d.deptName ORDER BY d.deptName',
      hints: ['You need the department name, so join Employee to Department first.', 'SELECT d.deptName, SUM(e.salary) … GROUP BY d.deptName ORDER BY d.deptName'],
    },
    {
      id: 's-left', kind: 'select', title: 'Include the Empty Ones', difficulty: 3, concepts: ['LEFT JOIN', 'COUNT', 'GROUP BY'],
      prompt: 'Display the <b>first and last name of each employee and the number of projects assigned to them</b>. <b>Include employees with no projects</b> (they should show 0).',
      tip: 'An inner join would drop employees with no projects. A LEFT JOIN keeps every row from the left table. COUNT(column) ignores NULLs, so count a column from the right-hand table.',
      answer: 'SELECT e.firstName, e.lastName, COUNT(p.projectID) FROM Employee e LEFT JOIN Project p ON e.empID = p.empID GROUP BY e.empID, e.firstName, e.lastName',
      hints: ['Employee on the left, Project on the right, LEFT JOIN on empID.', 'COUNT(p.projectID) gives 0 for employees with no match. GROUP BY the employee.'],
    },
    {
      id: 's-having', kind: 'select', title: 'Filtering Groups', difficulty: 3, concepts: ['HAVING', 'COUNT'],
      prompt: 'Display the <b>clients who have more than one project</b>. Show the client\'s <b>first name, last name and the number of projects</b>.',
      tip: 'WHERE filters rows before grouping. HAVING filters the groups after they are formed, so it is where a condition on COUNT goes.',
      answer: 'SELECT c.firstName, c.lastName, COUNT(*) FROM Client c INNER JOIN Project p ON c.clientID = p.clientID GROUP BY c.clientID, c.firstName, c.lastName HAVING COUNT(*) > 1',
      hints: ['Join Client to Project, group by client.', 'Add HAVING COUNT(*) > 1 after the GROUP BY.'],
    },
    {
      id: 's-max', kind: 'select', title: 'The Biggest One', difficulty: 3, concepts: ['Subquery', 'MAX'],
      prompt: 'Retrieve the <b>project(s) with the highest budget</b>. Show the project name and budget.',
      tip: 'There can be a tie, so don\'t just take the first row. Compare each budget with the result of a subquery that finds the maximum.',
      answer: 'SELECT projectName, budget FROM Project WHERE budget = (SELECT MAX(budget) FROM Project)',
      hints: ['First work out how to get the highest budget on its own: SELECT MAX(budget) FROM Project', 'Put that query in brackets after WHERE budget = …'],
    },
    {
      id: 's-notin', kind: 'select', title: 'Never Assigned', difficulty: 3, concepts: ['NOT IN', 'Subquery'],
      prompt: 'Display the <b>first and last names of employees who are not assigned to any project</b>.',
      tip: 'Another way to ask "who is missing?": keep employees whose ID is NOT IN the list of IDs that appear in Project.',
      answer: 'SELECT firstName, lastName FROM Employee WHERE empID NOT IN (SELECT empID FROM Project)',
      hints: ['The subquery lists the employees that DO have projects: SELECT empID FROM Project', 'WHERE empID NOT IN ( … )'],
    },
    {
      id: 's-self', kind: 'select', title: 'Employees and Their Managers', difficulty: 4, concepts: ['Self-join', 'Aliases'],
      prompt: 'Display each employee\'s <b>first name</b> together with their <b>manager\'s first name</b> (employees with no manager are left out).',
      tip: 'managerID points back at Employee.empID. Join the table to itself using two different aliases.',
      answer: 'SELECT e.firstName, m.firstName FROM Employee e INNER JOIN Employee m ON e.managerID = m.empID',
      hints: ['You need two copies of Employee: e (the employee) and m (the manager).', 'ON e.managerID = m.empID'],
    },
    {
      id: 's-update', kind: 'dml', table: 'Employee', title: 'UPDATE', difficulty: 2, concepts: ['UPDATE', 'SET', 'WHERE'],
      prompt: 'All employees <b>hired before 1 January 2020</b> receive a <b>10% increase</b> in salary. Write the statement. (Dates are text like <code>\'2020-01-01\'</code>.)',
      tip: 'UPDATE table SET column = new value WHERE condition. Without WHERE, every row changes!',
      answer: "UPDATE Employee SET salary = salary * 1.10 WHERE hireDate < '2020-01-01'",
      hints: ['UPDATE Employee SET salary = … WHERE …', 'salary * 1.10 is a 10% increase. Compare hireDate with < \'2020-01-01\'.'],
    },
    {
      id: 's-delete', kind: 'dml', table: 'Client', title: 'DELETE with LIKE', difficulty: 2, concepts: ['DELETE', 'LIKE', 'Wildcards'],
      prompt: 'Remove the <b>clients whose last name contains the letters "Pen"</b> anywhere in it.',
      tip: 'LIKE matches patterns: % stands for any number of characters. \'%Pen%\' means Pen with anything before and after.',
      answer: "DELETE FROM Client WHERE lastName LIKE '%Pen%'",
      hints: ['DELETE FROM table WHERE condition', "WHERE lastName LIKE '%Pen%'"],
    },
    {
      id: 's-insert', kind: 'dml', table: 'Project', title: 'INSERT', difficulty: 2, concepts: ['INSERT', 'VALUES'],
      prompt: 'Add a new project: ID <b>9</b>, name <b>Cloud Migration</b>, status <b>pending</b>, budget <b>70000</b>, for client <b>3001</b>, handled by employee <b>103</b> (use the table\'s column order).',
      tip: 'INSERT INTO table VALUES (…) lists a value for every column in order. Text goes in single quotes, numbers don\'t.',
      answer: "INSERT INTO Project VALUES (9, 'Cloud Migration', 'pending', 70000, 3001, 103)",
      hints: ['The Project columns are: projectID, projectName, status, budget, clientID, empID.', "INSERT INTO Project VALUES (9, 'Cloud Migration', …)"],
    },
    {
      id: 's-create', kind: 'ddl', title: 'CREATE TABLE with Rules', difficulty: 3, concepts: ['CREATE TABLE', 'PRIMARY KEY', 'CHECK', 'FOREIGN KEY'],
      prompt: `Create a table <b>Task</b> with these columns:<ul><li><code>taskID</code> whole number, the primary key</li><li><code>title</code> text, required (cannot be empty)</li><li><code>status</code> text that must be one of <code>pending</code>, <code>in progress</code> or <code>complete</code></li><li><code>hours</code> whole number that cannot be negative</li><li><code>projectID</code> whole number, a foreign key to <code>Project</code></li></ul>`,
      tip: 'CHECK adds a rule to a column (CHECK (hours >= 0)). NOT NULL makes a value required. REFERENCES creates a foreign key.',
      answer: "CREATE TABLE Task (taskID INTEGER PRIMARY KEY, title TEXT NOT NULL, status TEXT CHECK (status IN ('pending','in progress','complete')), hours INTEGER CHECK (hours >= 0), projectID INTEGER REFERENCES Project(projectID))",
      checks: [
        { label: 'A valid row is accepted', expect: 'ok', run: ["INSERT INTO Task (taskID, title, status, hours, projectID) VALUES (1, 'Design', 'pending', 5, 1)"] },
        { label: 'status "in progress" is accepted', expect: 'ok', run: ["INSERT INTO Task (taskID, title, status, hours, projectID) VALUES (2, 'Build', 'in progress', 8, 1)"] },
        { label: 'A status outside the three allowed values is rejected', expect: 'error', run: ["INSERT INTO Task (taskID, title, status, hours, projectID) VALUES (3, 'Test', 'started', 2, 1)"] },
        { label: 'Negative hours are rejected', expect: 'error', run: ["INSERT INTO Task (taskID, title, status, hours, projectID) VALUES (4, 'Fix', 'pending', -3, 1)"] },
        { label: 'A missing title is rejected', expect: 'error', run: ["INSERT INTO Task (taskID, title, status, hours, projectID) VALUES (5, NULL, 'pending', 1, 1)"] },
        { label: 'A duplicate taskID is rejected (primary key)', expect: 'error', run: ["INSERT INTO Task (taskID, title, status, hours, projectID) VALUES (6, 'A', 'pending', 1, 1)", "INSERT INTO Task (taskID, title, status, hours, projectID) VALUES (6, 'B', 'pending', 1, 1)"] },
      ],
      hints: ['One line per column: name, type, then any rules.', "status TEXT CHECK (status IN ('pending','in progress','complete')) and hours INTEGER CHECK (hours >= 0)"],
    },
    {
      id: 's-alter', kind: 'ddl', title: 'ALTER TABLE', difficulty: 2, concepts: ['ALTER TABLE', 'ADD COLUMN', 'DEFAULT'],
      prompt: 'Modify the <b>Employee</b> table to include a new column called <b>gender</b> (text) that is set to <b>female</b> initially (for existing rows and for new rows that don\'t say otherwise).',
      tip: 'ALTER TABLE changes a table\'s structure (this is DDL, data definition). DEFAULT supplies a value when none is given.',
      answer: "ALTER TABLE Employee ADD COLUMN gender TEXT DEFAULT 'female'",
      checks: [
        { label: 'Existing employees show gender = female', query: 'SELECT DISTINCT gender FROM Employee', rows: [['female']] },
        { label: 'A new employee row gets "female" automatically', run: ["INSERT INTO Employee (empID, firstName, lastName) VALUES (999, 'Zed', 'Test')"], query: 'SELECT gender FROM Employee WHERE empID = 999', rows: [['female']] },
      ],
      hints: ['ALTER TABLE tableName ADD COLUMN columnName type …', "… ADD COLUMN gender TEXT DEFAULT 'female'"],
    },
    {
      id: 's-view', kind: 'view', view: 'vwItStaff', title: 'CREATE VIEW', difficulty: 3, concepts: ['CREATE VIEW', 'JOIN'],
      prompt: 'Create a <b>view called vwItStaff</b> that shows each employee\'s <b>first name, last name, salary and department name</b> for employees who work in the <b>IT</b> department.',
      tip: 'A view is a saved query you can SELECT from like a table. CREATE VIEW name AS SELECT …',
      answer: "CREATE VIEW vwItStaff AS SELECT e.firstName, e.lastName, e.salary, d.deptName FROM Employee e INNER JOIN Department d ON e.deptID = d.deptID WHERE d.deptName = 'IT'",
      hints: ['Write the SELECT first (join Employee and Department, filter on deptName).', 'Then put CREATE VIEW vwItStaff AS in front of it.'],
    },
  ];
})();
