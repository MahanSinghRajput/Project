// Sample tests. Run with: npm test  (MongoDB must be running)
// They use a separate database "library_test", so your real data is safe.
require('dotenv').config();
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const app = require('../src/app');

let server, base, bookId, issueId;
const days = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

async function call(method, url, body) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, ...(await res.json()) };
}

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'library_test' });
  await mongoose.connection.dropDatabase();
  await new Promise((done) => (server = app.listen(0, done)));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('create book: availableCopies = totalCopies', async () => {
  const r = await call('POST', '/api/books', {
    title: 'Clean Code', author: 'Robert Martin', category: 'Technology', totalCopies: 2,
  });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.data.availableCopies, 2);
  bookId = r.data._id;
});

test('invalid book gives 400', async () => {
  const r = await call('POST', '/api/books', { title: 'A' });
  assert.strictEqual(r.status, 400);
  assert.strictEqual(r.success, false);
});

test('filter books by category', async () => {
  assert.strictEqual((await call('GET', '/api/books?category=Technology')).data.length, 1);
  assert.strictEqual((await call('GET', '/api/books?category=History')).data.length, 0);
});

test('POST issue with missing fields gives 400 with list', async () => {
  const r = await call('POST', '/api/issues', { book: bookId });
  assert.strictEqual(r.status, 400);
  assert.deepStrictEqual(r.data.missing, ['memberId', 'memberName', 'dueDate']);
});

test('wrong memberId gives 400 and does not reduce copies', async () => {
  const r = await call('POST', '/api/issues', { book: bookId, memberId: 'ABC', memberName: 'X', dueDate: days(1) });
  assert.strictEqual(r.status, 400);
  assert.strictEqual((await call('GET', '/api/books')).data[0].availableCopies, 2);
});

test('issue a book (3 days overdue)', async () => {
  const r = await call('POST', '/api/issues', { book: bookId, memberId: 'LIB0042', memberName: 'Asha', dueDate: days(-3) });
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.data.status, 'issued');
  issueId = r.data._id;
});

test('409 for same member, 409 when no copies, 404 unknown book', async () => {
  const same = { book: bookId, memberId: 'LIB0042', memberName: 'Asha', dueDate: days(5) };
  assert.strictEqual((await call('POST', '/api/issues', same)).status, 409);
  assert.strictEqual((await call('POST', '/api/issues', { ...same, memberId: 'LIB0001' })).status, 201);
  assert.strictEqual((await call('POST', '/api/issues', { ...same, memberId: 'LIB0002' })).status, 409);
  assert.strictEqual((await call('POST', '/api/issues', { ...same, book: '0'.repeat(24) })).status, 404);
});

test('list with filter, sort and pagination', async () => {
  const r = await call('GET', '/api/issues?limit=1');
  assert.strictEqual(r.data.total, 2);
  assert.strictEqual(r.data.totalPages, 2);
  assert.strictEqual(r.data.items[0].memberId, 'LIB0042');
  const overdue = await call('GET', '/api/issues?overdue=true');
  assert.strictEqual(overdue.data.total, 1);
});

test('get one issue: populated book, 400 and 404', async () => {
  const r = await call('GET', `/api/issues/${issueId}`);
  assert.strictEqual(r.data.book.title, 'Clean Code');
  assert.strictEqual(r.data.book.author, 'Robert Martin');
  assert.strictEqual((await call('GET', '/api/issues/123')).status, 400);
  assert.strictEqual((await call('GET', `/api/issues/${'0'.repeat(24)}`)).status, 404);
});

test('return: fine Rs 30, copy added back, second return 400', async () => {
  const r = await call('PATCH', `/api/issues/${issueId}/return`);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.data.fine, 30);
  assert.strictEqual((await call('GET', '/api/books')).data[0].availableCopies, 1);
  assert.strictEqual((await call('PATCH', `/api/issues/${issueId}/return`)).status, 400);
});

test('stats by category', async () => {
  const r = await call('GET', '/api/issues/stats');
  assert.deepStrictEqual(r.data, [{ category: 'Technology', totalIssues: 2, stillIssued: 1, totalFine: 30 }]);
});

test('unknown route gives 404', async () => {
  assert.strictEqual((await call('GET', '/api/nothing')).status, 404);
});
