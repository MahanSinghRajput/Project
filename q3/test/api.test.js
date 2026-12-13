// Sample tests. Run with: npm test  (MongoDB must be running)
// They use a separate database "blog_test", so your real data is safe.
require('dotenv').config();
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../src/app');

let server, base, author, other, reader, articleId;

async function call(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, ...(await res.json()) };
}

async function signup(name, role) {
  const email = `${name}@test.com`;
  await call('POST', '/api/auth/register', { name, email, password: 'secret123', role });
  const r = await call('POST', '/api/auth/login', { email, password: 'secret123' });
  return r.data.token;
}

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'blog_test' });
  await mongoose.connection.dropDatabase();
  await mongoose.model('User').init(); // make sure the unique email index exists
  await new Promise((done) => (server = app.listen(0, done)));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('register: 201 without password, 400, 409', async () => {
  const body = { name: 'A', email: 'a@test.com', password: 'secret123' };
  const r = await call('POST', '/api/auth/register', body);
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.data.password, undefined);
  assert.strictEqual(r.data.role, 'reader');
  assert.strictEqual((await call('POST', '/api/auth/register', body)).status, 409);
  assert.strictEqual((await call('POST', '/api/auth/register', { ...body, password: '123' })).status, 400);
});

test('login: 401 for wrong or missing password', async () => {
  assert.strictEqual((await call('POST', '/api/auth/login', { email: 'a@test.com', password: 'wrong!!' })).status, 401);
  assert.strictEqual((await call('POST', '/api/auth/login', { email: 'a@test.com' })).status, 401);
});

test('token missing, invalid, expired', async () => {
  assert.strictEqual((await call('GET', '/api/articles')).message, 'Token missing');
  assert.strictEqual((await call('GET', '/api/articles', null, 'abc')).message, 'Invalid token');
  const old = jwt.sign({ id: 'x', role: 'reader', exp: 1 }, process.env.JWT_SECRET);
  assert.strictEqual((await call('GET', '/api/articles', null, old)).message, 'Token expired');
});

test('only author can publish; author comes from token', async () => {
  author = await signup('author1', 'author');
  other = await signup('author2', 'author');
  reader = await signup('reader1', 'reader');
  const article = { title: 'Hello', body: 'This is a long enough article body.', author: '0'.repeat(24) };
  assert.strictEqual((await call('POST', '/api/articles', article, reader)).status, 403);
  const r = await call('POST', '/api/articles', article, author);
  assert.strictEqual(r.status, 201);
  assert.strictEqual(r.data.author, jwt.decode(author).id);
  articleId = r.data._id;
  assert.strictEqual((await call('POST', '/api/articles', { title: 'x', body: 'short' }, author)).status, 400);
  assert.strictEqual((await call('GET', '/api/articles', null, reader)).data[0].author.name, 'author1');
});

test('reader like counts once; author cannot like', async () => {
  const url = `/api/articles/${articleId}/like`;
  await call('POST', url, null, reader);
  assert.strictEqual((await call('POST', url, null, reader)).data.likes, 1);
  assert.strictEqual((await call('POST', url, null, author)).status, 403);
});

test('only the owner can delete', async () => {
  const url = `/api/articles/${articleId}`;
  assert.strictEqual((await call('DELETE', url, null, reader)).status, 403);
  assert.strictEqual((await call('DELETE', url, null, other)).status, 403);
  assert.strictEqual((await call('DELETE', url, null, author)).status, 200);
  assert.strictEqual((await call('DELETE', url, null, author)).status, 404);
});
