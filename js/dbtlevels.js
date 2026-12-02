/* ERD Quest — "types of database systems" levels.
   kinds: quiz (choose / sort), layout (row vs column store), shard (pick a shard key), graph (traverse), kv (key-value commands). */
(function () {
  const ERD = (window.ERD = window.ERD || {});

  /* ---- data for the visual levels ---- */
  const LAYOUT = {
    cols: ['OrderID', 'Customer', 'City', 'Price', 'Qty'],
    rows: [
      [1, 'Ana', 'Kingston', 20, 2], [2, 'Ben', 'Montego Bay', 35, 1], [3, 'Cleo', 'Kingston', 12, 5], [4, 'Dev', 'Mandeville', 50, 1],
      [5, 'Eli', 'Kingston', 8, 10], [6, 'Fay', 'Montego Bay', 27, 3], [7, 'Gus', 'Mandeville', 41, 2], [8, 'Hana', 'Kingston', 16, 4],
    ],
    block: 8,
  };
  const ORDERS = [ // OrderID, CustomerID, Country, Month
    [1, 1, 'JM', 11], [2, 1, 'JM', 12], [3, 2, 'JM', 12], [4, 3, 'UK', 11], [5, 2, 'JM', 12], [6, 3, 'UK', 10],
    [7, 4, 'JM', 11], [8, 4, 'JM', 12], [9, 5, 'US', 3], [10, 6, 'JM', 7], [11, 5, 'US', 11], [12, 6, 'JM', 12],
  ];
  const GRAPH = {
    pos: { Ana: [70, 120], Ben: [210, 45], Cleo: [210, 195], Dev: [370, 45], Eli: [370, 195], Fay: [520, 45], Gus: [520, 195] },
    edges: [['Ana', 'Ben'], ['Ana', 'Cleo'], ['Ben', 'Dev'], ['Cleo', 'Dev'], ['Cleo', 'Eli'], ['Dev', 'Fay'], ['Eli', 'Gus'], ['Fay', 'Gus']],
    jazz: ['Ben', 'Eli', 'Gus'],
  };

  ERD.DBT_LEVELS = [
    {
      id: 't-model', kind: 'quiz', title: 'Recognise the Model', difficulty: 1, concepts: ['Relational', 'Document', 'Key-value', 'Graph', 'Column', 'XML'],
      prompt: 'Each box shows the <b>same kind of information</b> stored in a different way. Which data model is it?',
      tip: 'Look at the shape: rows and columns, nested braces, key = value, arrows between things, whole columns, or tags.',
      options: ['Relational', 'Document (JSON)', 'Key-value', 'Graph', 'Column store', 'XML'],
      questions: [
        { snippet: 'StudentID | Name | Major\n1         | Ana  | CS\n2         | Ben  | IT', correct: 0, why: 'Rows and columns with a fixed set of columns: the relational model.' },
        { snippet: '{ "_id": 1, "name": "Ana",\n  "major": "CS",\n  "courses": ["Databases", "Networks"] }', correct: 1, why: 'A self-contained nested record with arrays: a document (JSON) store.' },
        { snippet: 'user:1001  =  "Ana"\ncart:1001  =  "[3,7,9]"', correct: 2, why: 'Just a key and an opaque value. You can only look things up by key.' },
        { snippet: '(Ana)-[:FRIEND]->(Ben)\n(Ben)-[:LIKES]->(Jazz)', correct: 3, why: 'Things (nodes) joined by named relationships (edges): a graph.' },
        { snippet: 'Name  : Ana, Ben, Cleo\nMajor : CS,  IT,  CS\nGPA   : 3.8, 3.1, 3.5', correct: 4, why: 'Each column is stored together as one list. This is how column stores lay data out.' },
        { snippet: '<student id="1">\n  <name>Ana</name>\n  <major>CS</major>\n</student>', correct: 5, why: 'Nested tags with attributes: XML.' },
      ],
      lesson: 'The same facts, six shapes. Each shape makes some questions easy and others awkward.',
    },
    {
      id: 't-lang', kind: 'quiz', title: 'Whose Query Is This?', difficulty: 2, concepts: ['SQL', 'MongoDB', 'Redis', 'Cypher', 'XPath'],
      prompt: 'Every kind of database has its own language. Match each query to the system it belongs to.',
      tip: 'SQL reads like English with SELECT/FROM/WHERE. Cypher draws pictures with ( ) and -[ ]->. XPath looks like a file path.',
      options: ['SQL (relational)', 'MongoDB (document)', 'Redis (key-value)', 'Cypher (graph)', 'XPath (XML)'],
      questions: [
        { snippet: "SELECT Name FROM Student WHERE Major = 'CS';", correct: 0, why: 'SELECT … FROM … WHERE is SQL.' },
        { snippet: 'db.students.find({ major: "CS" }, { name: 1 })', correct: 1, why: 'A collection, a JSON-like filter object: MongoDB.' },
        { snippet: 'GET session:42', correct: 2, why: 'One command, one key. Typical of Redis and other key-value stores.' },
        { snippet: "MATCH (a:Person {name:'Ana'})-[:FRIEND]->(f)\nRETURN f.name", correct: 3, why: 'The pattern drawn with ( ) and -[ ]-> is Cypher, the graph query language of Neo4j.' },
        { snippet: "/library/book[@genre='scifi']/title", correct: 4, why: 'A path through the tree with a filter in [ ]: XPath.' },
        { snippet: 'db.orders.aggregate([\n  { $group: { _id: "$city", total: { $sum: "$amount" } } }\n])', correct: 1, why: 'Pipeline stages written as JSON objects with $ operators: MongoDB aggregation.' },
      ],
      lesson: 'Learning a new database is mostly learning its query language and which questions it is good at.',
    },
    {
      id: 't-acid', kind: 'quiz', title: 'ACID or BASE?', difficulty: 2, concepts: ['ACID', 'BASE', 'Consistency'],
      prompt: 'Relational databases usually promise <b>ACID</b> transactions. Many NoSQL systems follow <b>BASE</b> (Basically Available, Soft state, Eventually consistent). Sort each statement.',
      tip: 'ACID = Atomicity, Consistency, Isolation, Durability: strict guarantees. BASE relaxes them to stay fast and available at scale.',
      options: ['ACID', 'BASE'],
      questions: [
        { q: 'A money transfer either completes fully or not at all.', correct: 0, why: 'Atomicity: all or nothing.' },
        { q: 'Reads may briefly return slightly out-of-date data, but all copies converge soon.', correct: 1, why: 'Eventual consistency is the "E" in BASE.' },
        { q: 'After a commit, the change survives a power cut.', correct: 0, why: 'Durability.' },
        { q: 'The system keeps accepting writes even when some servers cannot reach each other.', correct: 1, why: 'Basically Available: prefers staying up to being perfectly in sync.' },
        { q: 'Concurrent transactions behave as if they had run one after another.', correct: 0, why: 'Isolation.' },
        { q: 'Data can change over time without any new input, as replicas catch up.', correct: 1, why: 'Soft state: the data may still be settling.' },
        { q: 'Every foreign key and constraint is valid after each transaction.', correct: 0, why: 'Consistency, the C in ACID.' },
        { q: 'The design deliberately trades strict consistency for scale and availability.', correct: 1, why: 'That trade-off is the whole idea behind BASE.' },
      ],
      lesson: 'ACID suits money and records that must never be wrong. BASE suits huge, always-on systems that can tolerate brief inconsistency.',
    },
    {
      id: 't-cap', kind: 'quiz', title: 'The CAP Trade-off', difficulty: 3, concepts: ['CAP theorem', 'Partitions', 'Availability'],
      prompt: 'A network failure <b>splits</b> your database servers so they cannot talk to each other (a partition). The CAP theorem says you must now choose: stay <b>consistent</b> (refuse some requests) or stay <b>available</b> (answer, possibly with stale data). What should each system do?',
      tip: 'Ask what is worse: an error message, or a slightly wrong answer?',
      options: ['Stay consistent (refuse some requests)', 'Stay available (may serve stale data)'],
      questions: [
        { q: 'Bank account balances during a transfer.', correct: 0, why: 'A wrong balance is worse than a short outage, so refuse the request until the servers agree.' },
        { q: 'The "like" counter under a social media post.', correct: 1, why: 'Nobody is harmed if the count is off by a few for a moment. Keep serving.' },
        { q: 'Final booking of the last seat on a flight.', correct: 0, why: 'Selling the same seat twice is costly, so the booking must be consistent.' },
        { q: 'Browsing a product catalogue in an online shop.', correct: 1, why: 'A slightly old price or description is better than a blank page.' },
        { q: 'A lock service that decides which server is the leader.', correct: 0, why: 'Two leaders at once would be a disaster, so it must stay consistent.' },
        { q: 'A shopping cart that must always accept "add to cart".', correct: 1, why: 'Lost sales hurt more than occasionally merging two copies of a cart later (the famous Dynamo design).' },
      ],
      lesson: 'You never get all three of Consistency, Availability and Partition tolerance. Partitions happen, so the real choice is C or A.',
    },
    {
      id: 't-layout', kind: 'layout', title: 'Row Store or Column Store?', difficulty: 3, concepts: ['Row-oriented', 'Column-oriented', 'Disk blocks'],
      prompt: 'Databases read data from disk in <b>blocks</b> (here, 8 cells per block). A <b>row store</b> saves each row together. A <b>column store</b> saves each column together. For every query, pick the layout that reads <b>fewer blocks</b>.',
      tip: 'Few rows but many columns → row store. Many rows but few columns → column store.',
      hints: ['Count how many columns and how many rows the query needs.', 'Whole rows sit next to each other in a row store; whole columns sit next to each other in a column store.'],
      layout: LAYOUT,
      queries: [
        { ask: 'Average <b>Price</b> over all orders.', cells: LAYOUT.rows.map((r, i) => [i, 3]) },
        { ask: 'Show <b>everything</b> about order #5.', cells: LAYOUT.cols.map((c, j) => [4, j]) },
        { ask: 'Total <b>Qty</b> of orders whose <b>City</b> is Kingston.', cells: LAYOUT.rows.flatMap((r, i) => [[i, 2], [i, 4]]) },
        { ask: 'Show <b>Customer</b> and <b>City</b> for orders #1 and #2.', cells: [[0, 1], [0, 2], [1, 1], [1, 2]] },
      ],
      lesson: 'Row stores are great for transactions (read or write whole records). Column stores are great for analytics (aggregate a few columns across millions of rows).',
    },
    {
      id: 't-shard', kind: 'shard', title: 'Shard It', difficulty: 3, concepts: ['Sharding', 'Shard key', 'Hot spots', 'Scatter-gather'],
      prompt: 'An <b>orders</b> table is too big for one server, so it is split across <b>3 nodes</b> (sharding). The <b>shard key</b> decides which node holds each row.<br>Pick a key so that (1) the rows are spread <b>evenly</b> (no hot node holds more than 5 of the 12), and (2) the most common query, <b>"all orders of one customer"</b>, only has to visit <b>one node</b>.',
      tip: 'If the router doesn\'t know which node has the data, it has to ask every node (scatter-gather). A key that clusters data on one node creates a hot spot.',
      hints: ['Check each key: is it even? Does the customer query hit one node?', 'Orders of one customer should land together, but different customers should be spread out.'],
      orders: ORDERS,
      keys: [
        { id: 'order', label: 'OrderID', note: 'hash: OrderID mod 3', node: (o) => o[0] % 3, routes: false },
        { id: 'cust', label: 'CustomerID', note: 'hash: CustomerID mod 3', node: (o) => o[1] % 3, routes: true },
        { id: 'country', label: 'Country', note: 'hash of the country code', node: (o) => ERD.DBT.hashStr(o[2]) % 3, routes: false },
        { id: 'month', label: 'Month (range)', note: 'Jan–Apr / May–Aug / Sep–Dec', node: (o) => (o[3] <= 4 ? 0 : o[3] <= 8 ? 1 : 2), routes: false },
      ],
      lesson: 'A good shard key has many different values (so data spreads) and matches how you query (so one node can answer).',
    },
    {
      id: 't-graph', kind: 'graph', title: 'Friends of Friends', difficulty: 3, concepts: ['Graph model', 'Traversal', 'Hops'],
      prompt: 'A social network is stored as a <b>graph</b>: people are nodes and friendships are edges. A <b>♪</b> marks people who like jazz. Answer by clicking the nodes (or a number).',
      tip: 'A "hop" follows one edge. Direct friends are 1 hop away, friends-of-friends are 2 hops away.',
      hints: ['Start at Ana and follow one edge to find her direct friends.', 'Friends-of-friends are 2 hops away, and do not include Ana herself or anyone already a direct friend.'],
      graph: GRAPH,
      steps: [
        { ask: 'Click <b>Ana\'s direct friends</b>.', type: 'set', answer: (g) => ERD.DBT.neighbours(g.edges, 'Ana') },
        { ask: 'Click Ana\'s <b>friends-of-friends</b>: exactly 2 hops away, so not Ana and not her direct friends.', type: 'set', answer: (g) => { const d = ERD.DBT.hops(g.edges, 'Ana'); return Object.keys(d).filter((n) => d[n] === 2); } },
        { ask: 'Of those, click the ones who <b>like jazz ♪</b>.', type: 'set', answer: (g) => { const d = ERD.DBT.hops(g.edges, 'Ana'); return Object.keys(d).filter((n) => d[n] === 2 && g.jazz.includes(n)); } },
        { ask: 'How many <b>hops</b> is the shortest path from <b>Ana to Gus</b>?', type: 'num', answer: (g) => ERD.DBT.hops(g.edges, 'Ana').Gus },
      ],
      lesson: 'In SQL, "friends of friends" needs a self-join for every hop. A graph database just follows the edges, which is why it stays fast as the hops grow.',
    },
    {
      id: 't-kv', kind: 'kv', title: 'Talk to a Key-Value Store', difficulty: 2, concepts: ['Key-value', 'Redis commands', 'Hashes, lists, sets'],
      prompt: 'This is a tiny Redis-style store. Type commands and finish each task. Commands you can use: <code>SET</code> <code>GET</code> <code>DEL</code> <code>INCR</code> <code>EXISTS</code> <code>TTL</code> <code>HSET</code> <code>HGET</code> <code>HGETALL</code> <code>RPUSH</code> <code>LPUSH</code> <code>LRANGE</code> <code>SADD</code> <code>SMEMBERS</code> <code>KEYS</code>.',
      tip: 'Everything is found by its key. Values can be plain text, a hash (little record), a list (ordered) or a set (no duplicates).',
      hints: ['Example: SET greeting "hello" stores text, GET greeting reads it back.', 'Add EX 30 to SET to make a key expire in 30 seconds: SET key value EX 30'],
      tasks: [
        { ask: 'Store the text <code>Ana</code> under the key <code>visitor:1</code>, then <b>read it back</b>.', check: (s, h) => s.str['visitor:1'] === 'Ana' && h.some((x) => /^GET\s+visitor:1$/i.test(x.cmd) && x.out === '"Ana"'), solution: 'SET visitor:1 Ana\nGET visitor:1' },
        { ask: 'Count page views: make the key <code>views</code> hold <b>3</b> by increasing it three times (no SET).', check: (s, h) => s.str.views === '3' && !h.some((x) => /^SET\s+views/i.test(x.cmd)), solution: 'INCR views\nINCR views\nINCR views' },
        { ask: 'Store a user as a <b>hash</b> <code>user:1</code> with <code>name</code> = Ana and <code>city</code> = Kingston, then <b>read just the city</b>.', check: (s, h) => !!s.hash['user:1'] && s.hash['user:1'].name === 'Ana' && s.hash['user:1'].city === 'Kingston' && h.some((x) => /^HGET\s+user:1\s+city$/i.test(x.cmd) && x.out === '"Kingston"'), solution: 'HSET user:1 name Ana city Kingston\nHGET user:1 city' },
        { ask: 'Make the <b>list</b> <code>playlist</code> hold Blue, Red, Gold <b>in that order</b>, then show the whole list.', check: (s, h) => (s.list.playlist || []).join() === 'Blue,Red,Gold' && h.some((x) => /^LRANGE\s+playlist\s+0\s+-1$/i.test(x.cmd)), solution: 'RPUSH playlist Blue Red Gold\nLRANGE playlist 0 -1' },
        { ask: 'Make the <b>set</b> <code>likes:ana</code> contain jazz and rock. Add <b>jazz twice</b> and watch what happens.', check: (s, h) => (s.set['likes:ana'] || []).slice().sort().join() === 'jazz,rock' && h.filter((x) => /^SADD\s+likes:ana\s+jazz$/i.test(x.cmd)).length >= 2, solution: 'SADD likes:ana jazz\nSADD likes:ana jazz\nSADD likes:ana rock' },
        { ask: 'Store <code>session:42</code> = <code>active</code> so that it <b>expires in 60 seconds</b>.', check: (s) => s.str['session:42'] === 'active' && s.ttl['session:42'] === 60, solution: 'SET session:42 active EX 60' },
      ],
      lesson: 'Key-value stores are simple and extremely fast. The price is that you can only ask "what is at this key?", never "which keys have value X?".',
    },
  ];
})();
