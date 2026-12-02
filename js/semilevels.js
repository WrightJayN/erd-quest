/* ERD Quest — JSON & XML levels (semi-structured data).
   kind 'doc'   : write or fix a document; checked against the structure of the model `answer`.
   kind 'query' : write JSONPath / XPath expressions; checked by comparing what they select with the model path.
   kind 'quiz'  : choose the best data model for each scenario. */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  const shop = `{
  "store": "Corner Shop",
  "products": [
    { "name": "Pen", "price": 2.5, "tags": ["office"], "stock": 120 },
    { "name": "Stapler", "price": 12, "tags": ["office"], "stock": 8 },
    { "name": "Folder", "price": 1.2, "tags": ["office", "school"], "stock": 300 },
    { "name": "Calculator", "price": 18, "tags": ["school"], "stock": 0 }
  ]
}`;
  const library = `<library>
  <book id="101" genre="scifi">
    <title>Dune</title>
    <author>Frank Herbert</author>
    <price>12.5</price>
  </book>
  <book id="102" genre="classic">
    <title>Emma</title>
    <author>Jane Austen</author>
    <price>8</price>
  </book>
  <book id="103" genre="scifi">
    <title>Neuromancer</title>
    <author>William Gibson</author>
    <price>9.5</price>
  </book>
  <book id="104" genre="classic">
    <title>Persuasion</title>
    <author>Jane Austen</author>
    <price>7</price>
  </book>
</library>`;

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
      lesson: 'JSON looks like JavaScript but is much stricter. Any parser rejects a single mistake, which is why validators matter.',
    },
    {
      id: 'x-fix', kind: 'doc', format: 'xml', title: 'Fix the XML', difficulty: 1, concepts: ['XML well-formedness', 'Closing tags', 'Attributes'],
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
      lesson: 'In a relational database those enrolments would live in a separate table linked by a key. Here they are nested inside the student: one read gets everything.',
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
      id: 'j-embed', kind: 'doc', format: 'json', title: 'Tables into a Document', difficulty: 3, concepts: ['Embedding', 'One-to-many', 'Denormalisation'],
      prompt: `Two relational tables hold authors and their books:
<div class="mini2"><table><tr><th>Author</th><th>AID</th><th>Name</th></tr><tr><td></td><td>A1</td><td>Jane Austen</td></tr><tr><td></td><td>A2</td><td>William Gibson</td></tr></table>
<table><tr><th>Book</th><th>BID</th><th>AID</th><th>Title</th><th>Year</th></tr><tr><td></td><td>B1</td><td>A1</td><td>Emma</td><td>1815</td></tr><tr><td></td><td>B2</td><td>A1</td><td>Persuasion</td><td>1817</td></tr><tr><td></td><td>B3</td><td>A2</td><td>Neuromancer</td><td>1984</td></tr></table></div>
Write <b>one JSON array</b> with an object per author (key <code>name</code>) that <b>embeds</b> their books in a <code>books</code> array. Each book object has <code>title</code> and <code>year</code> (a number). Leave out the IDs.`,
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
      lesson: 'Embedding makes reads fast but duplicates data if a book had several authors. That is why many-to-many relationships are awkward in document stores and natural in relational ones.',
    },
    {
      id: 'j-query', kind: 'query', format: 'json', title: 'Query the JSON', difficulty: 3, concepts: ['JSONPath', 'Filters', 'Arrays'],
      prompt: 'Here is a shop\'s stock as JSON. Write <b>JSONPath</b> expressions to pull values out of it. <code>$</code> is the whole document; use <code>.key</code>, <code>[0]</code>, <code>[*]</code> and <code>[?(@.price &lt; 10)]</code>.',
      tip: '$.products is the array; $.products[*] is every item in it; add .name to get one field from each.',
      document: shop,
      queries: [
        { ask: 'The <b>name of the store</b>.', path: '$.store' },
        { ask: 'The <b>names of all products</b>.', path: '$.products[*].name' },
        { ask: 'The <b>price of the second product</b> (arrays start at 0).', path: '$.products[1].price' },
        { ask: 'The <b>names of products that cost less than 10</b>.', path: '$.products[?(@.price<10)].name' },
        { ask: 'The <b>names of products that are in stock (stock above 0) and cost more than 2</b> (combine two conditions with &amp;&amp;).', path: '$.products[?(@.stock>0 && @.price>2)].name' },
      ],
      hints: ['Use $.products[*] to step into the array, then .name for a field.', 'A filter is [?( condition )] where @ stands for the current item: [?(@.price<10)]'],
      lesson: 'JSONPath is to JSON what a SELECT … WHERE is to a table: choose a set of items, then project a field.',
    },
    {
      id: 'x-query', kind: 'query', format: 'xml', title: 'Query the XML', difficulty: 3, concepts: ['XPath', 'Predicates', 'Attributes'],
      prompt: 'Here is a library as XML. Write <b>XPath</b> expressions. <code>/</code> steps into children, <code>//</code> finds a name anywhere, <code>@id</code> is an attribute, and <code>[ … ]</code> filters.',
      tip: '//title finds every &lt;title&gt; element. //book[@genre=\'scifi\'] finds only the sci-fi books; add /title to get their titles.',
      document: library,
      queries: [
        { ask: 'All <b>titles</b>.', path: '//title' },
        { ask: 'The titles of the <b>sci-fi</b> books (attribute genre).', path: "//book[@genre='scifi']/title" },
        { ask: 'The <b>id</b> of the book titled <i>Emma</i> (an attribute).', path: "//book[title='Emma']/@id" },
        { ask: 'Titles of books by <b>Jane Austen</b> that cost <b>less than 8</b>.', path: "//book[author='Jane Austen' and price<8]/title" },
        { ask: 'The <b>number of books</b> (use a function).', path: 'count(//book)' },
      ],
      hints: ['Attributes are written @name. Compare them inside a predicate: [@genre=\'scifi\'].', 'You can test a child element too: [title=\'Emma\']. Combine tests with and.'],
      lesson: 'XPath is a standard (used in XSLT, XQuery and many tools). The same expressions work in browsers, Java, Python and more.',
    },
    {
      id: 'q-pick', kind: 'quiz', title: 'Pick the Right Database', difficulty: 2, concepts: ['Relational vs NoSQL', 'XML vs JSON', 'Trade-offs'],
      prompt: 'For each scenario, choose the <b>best-fitting</b> kind of database or data format.',
      tip: 'Ask: how structured is the data? What is the main access pattern: joins, lookups by key, traversing connections, or scanning one column?',
      options: ['Relational (SQL)', 'Document (JSON)', 'XML', 'Key-value', 'Graph', 'Column store'],
      questions: [
        { q: 'A bank moves money between accounts. Every transfer must be all-or-nothing, and reports join many tables.', correct: 0, why: 'Strict structure, relationships and ACID transactions are what relational databases are built for.' },
        { q: 'A blog keeps posts whose shape varies: some have images, some have polls, all have nested comments. New fields appear every month.', correct: 1, why: 'Flexible, nested, evolving records are the sweet spot of document stores such as MongoDB.' },
        { q: 'Two companies exchange invoices. The format must be validated against an agreed schema (XSD) and may mix text with markup.', correct: 2, why: 'XML has mature schema validation, namespaces and mixed content, which is why it is still common in enterprise and publishing.' },
        { q: 'A website keeps each visitor\'s shopping cart, looked up by session ID, and needs extremely fast reads and writes.', correct: 3, why: 'When access is always "give me the value for this key", a key-value store such as Redis is simplest and fastest.' },
        { q: 'A social network asks: "friends of my friends who also like jazz".', correct: 4, why: 'Questions about connections of connections are traversals, which graph databases do directly instead of many joins.' },
        { q: 'An analytics team averages one measurement across billions of sensor rows and rarely reads whole rows.', correct: 5, why: 'Column stores keep each column together, so scanning and compressing one column is very fast.' },
      ],
      lesson: 'There is rarely one right answer in real life. The skill is naming the trade-off: structure and consistency versus flexibility and speed.',
    },
  ];
})();
