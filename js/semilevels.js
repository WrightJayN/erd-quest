/* ERD Quest — JSON & XML levels (Part 5). Every level is a document you write or fix, checked against the
   structure of the model `answer` (key order and array order don't matter; numbers vs text do).
   The tasks mirror the past-paper questions: represent a table in XML/JSON, nested lists, group-by results, well-formed XML. */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  ERD.SEMI_LEVELS = [
    {
      id: 'j-fix', kind: 'doc', format: 'json', title: 'Fix the JSON', difficulty: 1, concepts: ['JSON syntax', 'Double quotes', 'Commas'],
      prompt: 'This student record <b>won\'t parse</b>. Fix every syntax error without changing the information it holds.',
      tip: 'JSON is strict: keys and text need <b>double</b> quotes, items are separated by commas, and the last item has <b>no</b> trailing comma.',
      starter: `{
  'studentID': 1,
  "name": "Ana Brown",
  major: "CS",
  "courses": ["Databases", "Networks",],
}`,
      answer: `{
  "studentID": 1,
  "name": "Ana Brown",
  "major": "CS",
  "courses": ["Databases", "Networks"]
}`,
      hints: ['There are three separate problems: a quote style, a missing pair of quotes, and a comma.', 'Single quotes → double quotes. Quote the key major. Remove the comma after "Networks" (and the one after the closing ]).'],
      lesson: 'JSON looks like JavaScript but is much stricter. Any parser rejects a single mistake.',
    },
    {
      id: 'x-fix', kind: 'doc', format: 'xml', title: 'Fix the XML', difficulty: 1, concepts: ['Well-formed XML', 'Closing tags', 'Attributes'],
      prompt: 'This library file is <b>not well-formed</b> XML. Fix it so it parses, keeping both books and all their details.',
      tip: 'Well-formed XML: one root element, every tag closed, tags nested properly, tag names <b>case-sensitive</b>, attribute values in quotes.',
      starter: `<library>
  <book id=101>
    <title>Dune</Title>
    <author>Frank Herbert
  </book>
  <book id="102">
    <title>Emma</title>
    <author>Jane Austen</author>
  </book>
</library>`,
      answer: `<library>
  <book id="101">
    <title>Dune</title>
    <author>Frank Herbert</author>
  </book>
  <book id="102">
    <title>Emma</title>
    <author>Jane Austen</author>
  </book>
</library>`,
      hints: ['Three problems again: an attribute value, a tag name, and a tag that never closes.', 'Quote 101, write </title> in lower case, and close </author>.'],
      lesson: 'XML parsers must stop at the first error. That strictness is what lets different systems exchange XML reliably.',
    },
    {
      id: 'j-write', kind: 'doc', format: 'json', title: 'Write a JSON Record', difficulty: 2, concepts: ['Objects', 'Arrays', 'Nesting', 'Number vs text'],
      prompt: `Student <b>1, Ana Brown</b>, majors in <b>CS</b>. She is enrolled in <b>Databases</b> (grade <b>80</b>) and <b>Networks</b> (grade <b>65</b>).
Write one JSON object with the keys <code>studentID</code> (a number), <code>name</code>, <code>major</code> and <code>enrolments</code>.
<code>enrolments</code> is an array of objects, each with <code>course</code> (text) and <code>grade</code> (a number).`,
      tip: 'Numbers have no quotes; text does. A list of things becomes an array, and each thing with several facts becomes an object.',
      starter: '{\n  \n}',
      answer: `{
  "studentID": 1,
  "name": "Ana Brown",
  "major": "CS",
  "enrolments": [
    { "course": "Databases", "grade": 80 },
    { "course": "Networks", "grade": 65 }
  ]
}`,
      hints: ['The top level is an object { … }. enrolments is a key whose value is an array [ … ] of two objects.', '"grade": 80 (no quotes) is a number; "course": "Databases" is text.'],
      lesson: 'In a relational database those enrolments would live in a separate table linked by a key. Here they are nested inside the student.',
    },
    {
      id: 'x-write', kind: 'doc', format: 'xml', title: 'Write the Same in XML', difficulty: 2, concepts: ['Elements', 'Attributes', 'Nesting'],
      prompt: `Now write the same student in XML: a <code>&lt;student&gt;</code> element with the attribute <code>id="1"</code>, child elements <code>&lt;name&gt;</code> and <code>&lt;major&gt;</code> holding the text, and an <code>&lt;enrolments&gt;</code> element containing one <code>&lt;enrolment&gt;</code> per course. Each <code>&lt;enrolment&gt;</code> has the attributes <code>course</code> and <code>grade</code> and no content.
<br>Student <b>1, Ana Brown</b>, major <b>CS</b>. Databases (<b>80</b>), Networks (<b>65</b>).`,
      tip: 'An element can carry facts as attributes (inside the opening tag) or as child elements. Empty elements can close themselves: &lt;enrolment … /&gt;.',
      starter: '',
      answer: `<student id="1">
  <name>Ana Brown</name>
  <major>CS</major>
  <enrolments>
    <enrolment course="Databases" grade="80" />
    <enrolment course="Networks" grade="65" />
  </enrolments>
</student>`,
      hints: ['The root is <student id="1">. Inside it: <name>, <major> and <enrolments>.', '<enrolment course="Databases" grade="80" /> carries both facts as attributes and has no text.'],
      lesson: 'XML needs more characters than JSON for the same data, but it supports attributes, mixed text and markup, namespaces and schema validation (XSD).',
    },
    {
      id: 'j-people', kind: 'doc', format: 'json', title: 'Table to JSON: Nested Data', difficulty: 3, concepts: ['Nested objects', 'Arrays of objects', 'Table → JSON'],
      prompt: `Represent this table in JSON. An employee's <b>Name</b> and <b>Address</b> are nested objects, and <b>Dependents</b> is a list.
<div class="mini2"><table><tr><th>TRN</th><th>Name</th><th>Address</th><th>Dependents</th></tr><tr><td>10213</td><td>Bree Summer</td><td>2 Queens Ave, Kgn 3</td><td>Tori Birch, Tony Birch</td></tr><tr><td>21453</td><td>Jha Knoe</td><td>4 Browns Ave, Kgn 5</td><td>Seya Knoe</td></tr></table></div>
Use a top-level object with one key <code>Employees</code>, an array. Each employee has <code>TRN</code> (a number), <code>Name</code> {<code>FirstName</code>, <code>LastName</code>}, <code>Address</code> {<code>StreetNumber</code> (a number), <code>Street</code>, <code>Town</code>} and <code>Dependents</code>, an array of {<code>FirstName</code>, <code>LastName</code>}.`,
      tip: 'A cell with several values becomes an array. A cell with parts (a name, an address) becomes a nested object.',
      starter: '{\n  \n}',
      answer: `{
  "Employees": [
    {
      "TRN": 10213,
      "Name": { "FirstName": "Bree", "LastName": "Summer" },
      "Address": { "StreetNumber": 2, "Street": "Queens Ave", "Town": "Kgn 3" },
      "Dependents": [
        { "FirstName": "Tori", "LastName": "Birch" },
        { "FirstName": "Tony", "LastName": "Birch" }
      ]
    },
    {
      "TRN": 21453,
      "Name": { "FirstName": "Jha", "LastName": "Knoe" },
      "Address": { "StreetNumber": 4, "Street": "Browns Ave", "Town": "Kgn 5" },
      "Dependents": [
        { "FirstName": "Seya", "LastName": "Knoe" }
      ]
    }
  ]
}`,
      hints: ['The outer value is { "Employees": [ … ] } with one object per employee.', 'Even Seya, the only dependent of Jha, goes inside an array (with one item), so every employee has the same shape.'],
      lesson: 'A relational design needs a separate Dependent table and a foreign key. In JSON the dependents simply sit inside the employee.',
    },
    {
      id: 'x-order', kind: 'doc', format: 'xml', title: 'Table to XML', difficulty: 2, concepts: ['Root element', 'Repeating elements', 'Table → XML'],
      prompt: `Create XML to transfer the information in this table.
<div class="mini2"><table><tr><th>PurchaseOrder</th><th>ShipTo</th><th>OrderDate</th><th>Item</th><th>TotalValue</th></tr><tr><td>34556</td><td>237 Old Hope Road, Kgn 6</td><td>January 4, 2019</td><td>Books</td><td>U$120</td></tr><tr><td>34557</td><td>3 University Crescent, Kgn 6</td><td>January 15, 2019</td><td>Clothing</td><td>U$250</td></tr></table></div>
Use the root <code>&lt;PurchaseOrders&gt;</code> containing one <code>&lt;PurchaseOrder&gt;</code> per row. Each has the attribute <code>id</code> (the order number) and the child elements <code>&lt;ShipTo&gt;</code>, <code>&lt;OrderDate&gt;</code>, <code>&lt;Item&gt;</code> and <code>&lt;TotalValue&gt;</code>.`,
      tip: 'Every row becomes one repeating element. Wrap them all in a single root element so the document is well-formed.',
      starter: '',
      answer: `<PurchaseOrders>
  <PurchaseOrder id="34556">
    <ShipTo>237 Old Hope Road, Kgn 6</ShipTo>
    <OrderDate>January 4, 2019</OrderDate>
    <Item>Books</Item>
    <TotalValue>U$120</TotalValue>
  </PurchaseOrder>
  <PurchaseOrder id="34557">
    <ShipTo>3 University Crescent, Kgn 6</ShipTo>
    <OrderDate>January 15, 2019</OrderDate>
    <Item>Clothing</Item>
    <TotalValue>U$250</TotalValue>
  </PurchaseOrder>
</PurchaseOrders>`,
      hints: ['One <PurchaseOrder id="…"> per table row, all inside <PurchaseOrders>.', 'Each column other than the order number becomes a child element.'],
      lesson: 'A table maps naturally to XML: the table is the root, each row an element, each column a child element or attribute.',
    },
    {
      id: 'x-course', kind: 'doc', format: 'xml', requireDeclaration: true, title: 'Well-formed Course Document', difficulty: 3, concepts: ['XML declaration', 'One root', 'Repeating elements'],
      prompt: `A college wants to exchange course information with partner universities using XML. Build a <b>well-formed</b> document that <b>starts with the XML declaration</b> (<code>&lt;?xml version="1.0"?&gt;</code>) and has <b>one root element</b>.
<br>Course <b>CMP2018</b>, "Database Design", costs <b>38000</b>, runs <b>40</b> hours, taught by <b>Denise Allen</b> (instructor ID <b>I101</b>), offered as <b>Face-to-Face</b> and <b>Online</b>. Students who complete it receive a <b>Certificate of Completion</b>.
<br>Use: root <code>&lt;Course id="CMP2018"&gt;</code> with children <code>&lt;Title&gt;</code>, <code>&lt;Fee&gt;</code>, <code>&lt;DurationHours&gt;</code>, <code>&lt;Instructor id="I101"&gt;</code> (the name as text), <code>&lt;DeliveryModes&gt;</code> holding one <code>&lt;Mode&gt;</code> per mode, and <code>&lt;Certificate&gt;</code>.`,
      tip: 'A list of values (the two delivery modes) is a wrapper element containing repeated child elements.',
      starter: '',
      answer: `<?xml version="1.0"?>
<Course id="CMP2018">
  <Title>Database Design</Title>
  <Fee>38000</Fee>
  <DurationHours>40</DurationHours>
  <Instructor id="I101">Denise Allen</Instructor>
  <DeliveryModes>
    <Mode>Face-to-Face</Mode>
    <Mode>Online</Mode>
  </DeliveryModes>
  <Certificate>Certificate of Completion</Certificate>
</Course>`,
      hints: ['Start with <?xml version="1.0"?> on the first line, then the single root <Course id="CMP2018">.', '<DeliveryModes> contains two <Mode> elements.'],
      lesson: 'Markers of a good XML answer: declaration, one root, properly nested and closed tags, and repeating items as repeated elements.',
    },
    {
      id: 'j-course', kind: 'doc', format: 'json', title: 'The Same Course in JSON', difficulty: 3, concepts: ['Key-value pairs', 'Arrays', 'XML vs JSON'],
      prompt: `Now represent the same course in <b>JSON</b>. Use the keys <code>courseID</code>, <code>title</code>, <code>fee</code> (a number), <code>durationHours</code> (a number), <code>instructor</code> (an object with <code>id</code> and <code>name</code>), <code>deliveryModes</code> (an array of text) and <code>certificate</code>.`,
      tip: 'Compare with your XML: attributes and child elements both become keys, and the repeated <Mode> elements become an array.',
      starter: '{\n  \n}',
      answer: `{
  "courseID": "CMP2018",
  "title": "Database Design",
  "fee": 38000,
  "durationHours": 40,
  "instructor": { "id": "I101", "name": "Denise Allen" },
  "deliveryModes": ["Face-to-Face", "Online"],
  "certificate": "Certificate of Completion"
}`,
      hints: ['Top level is one object. deliveryModes is an array of two strings.', 'fee and durationHours are numbers, so no quotes.'],
      lesson: 'The JSON version is shorter, but XML can validate against a schema and carry attributes and namespaces.',
    },
    {
      id: 'j-group', kind: 'doc', format: 'json', title: 'Group By in JSON', difficulty: 3, concepts: ['Grouping', 'Arrays of objects', 'Restructuring'],
      prompt: `This JSON lists employees:<pre class="sqlcode dbsnip">[\n  {"name": "Anil", "dept": "IT"},\n  {"name": "Sunita", "dept": "HR"},\n  {"name": "Vikram", "dept": "IT"}\n]</pre>
A <code>groupBy</code> on <code>dept</code> has been executed. Rewrite the JSON to show the employees <b>grouped by department</b>: an array of objects, one per department, each with <code>dept</code> and an <code>employees</code> array of <code>{"name": …}</code> objects.`,
      tip: 'Grouping turns a flat list into a list of groups. The grouped-by value is stated once, and the matching items are collected under it.',
      starter: '[\n  \n]',
      answer: `[
  { "dept": "IT", "employees": [ { "name": "Anil" }, { "name": "Vikram" } ] },
  { "dept": "HR", "employees": [ { "name": "Sunita" } ] }
]`,
      hints: ['There are two departments, so two objects in the outer array.', 'IT collects Anil and Vikram; HR collects Sunita.'],
      lesson: 'Grouping is the JSON equivalent of GROUP BY: one result per group, with the grouped items nested inside.',
    },
    {
      id: 'x-group', kind: 'doc', format: 'xml', title: 'The Grouped Result in XML', difficulty: 3, concepts: ['JSON → XML', 'Nested elements'],
      prompt: `Represent the grouped result from the previous level in <b>XML</b>. Use the root <code>&lt;Departments&gt;</code>, one <code>&lt;Department&gt;</code> per group with the attribute <code>name</code>, and one <code>&lt;Employee&gt;</code> element (the employee's name as text) per employee.`,
      tip: 'JSON keys that hold a name or label often become XML attributes; arrays become repeated elements.',
      starter: '',
      answer: `<Departments>
  <Department name="IT">
    <Employee>Anil</Employee>
    <Employee>Vikram</Employee>
  </Department>
  <Department name="HR">
    <Employee>Sunita</Employee>
  </Department>
</Departments>`,
      hints: ['<Departments> is the root. Inside it, one <Department name="…"> per group.', 'IT has two <Employee> elements; HR has one.'],
      lesson: 'Converting between JSON and XML is mostly deciding what becomes an element, an attribute, and a repeated element.',
    },
    {
      id: 'j-embed', kind: 'doc', format: 'json', title: 'Tables into a Document (Embedding)', difficulty: 3, concepts: ['Embedding', 'PK–FK in MongoDB', 'One-to-many'],
      prompt: `Two relational tables hold authors and their books:
<div class="mini2"><table><tr><th>Author</th><th>AID</th><th>Name</th></tr><tr><td></td><td>A1</td><td>Jane Austen</td></tr><tr><td></td><td>A2</td><td>William Gibson</td></tr></table>
<table><tr><th>Book</th><th>BID</th><th>AID</th><th>Title</th><th>Year</th></tr><tr><td></td><td>B1</td><td>A1</td><td>Emma</td><td>1815</td></tr><tr><td></td><td>B2</td><td>A1</td><td>Persuasion</td><td>1817</td></tr><tr><td></td><td>B3</td><td>A2</td><td>Neuromancer</td><td>1984</td></tr></table></div>
MongoDB has no foreign keys, so the relationship is modelled by <b>embedding</b>. Write <b>one JSON array</b> with an object per author (key <code>name</code>) that embeds their books in a <code>books</code> array. Each book object has <code>title</code> and <code>year</code> (a number). Leave out the IDs.`,
      tip: 'Embedding replaces the foreign key: instead of Book pointing at its Author, the Author document contains its Books.',
      starter: '[\n  \n]',
      answer: `[
  {
    "name": "Jane Austen",
    "books": [
      { "title": "Emma", "year": 1815 },
      { "title": "Persuasion", "year": 1817 }
    ]
  },
  {
    "name": "William Gibson",
    "books": [
      { "title": "Neuromancer", "year": 1984 }
    ]
  }
]`,
      hints: ['The outer value is an array [ … ] with two author objects.', 'Austen has two books, so her books array holds two objects. Gibson\'s holds one.'],
      lesson: 'Embedding makes reads fast but duplicates data if a book had several authors. That is why many-to-many relationships are awkward in document stores.',
    },
  ];
})();
