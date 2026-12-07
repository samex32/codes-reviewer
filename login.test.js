const { describe, it, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const { createApp } = require('./login');

describe('POST /login', () => {
  let server;
  let baseUrl;
  let mockDb;

  before(async () => {
    const validHash = await bcrypt.hash('CorrectHorseBatteryStaple', 10);

    mockDb = {
      lastQuery: null,
      lastParams: null,
      shouldFail: false,
      async query(sql, params) {
        this.lastQuery = sql;
        this.lastParams = params;
        if (this.shouldFail) {
          throw new Error('DB connection lost');
        }
        if (params[0] === 'alice') {
          return [{ id: 1, username: 'alice', password_hash: validHash }];
        }
        return [];
      },
    };

    const app = createApp(mockDb);
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  beforeEach(() => {
    mockDb.shouldFail = false;
    mockDb.lastQuery = null;
    mockDb.lastParams = null;
  });

  after(() => {
    server.close();
  });

  it('returns 200 and user profile without password_hash on valid credentials', async () => {
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'CorrectHorseBatteryStaple' }),
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.deepEqual(body, { status: 'ok', user: { id: 1, username: 'alice' } });
    assert.equal(body.user.password_hash, undefined);
  });

  it('returns 401 on wrong password', async () => {
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'WrongPassword' }),
    });

    assert.equal(res.status, 401);
  });

  it('passes SQL injection payloads safely as bound parameters', async () => {
    const payload = "' OR '1'='1";
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: payload, password: 'any' }),
    });

    assert.equal(res.status, 401);
    assert.equal(mockDb.lastQuery.includes('?'), true);
    assert.deepEqual(mockDb.lastParams, [payload]);
  });

  it('uses the parameterized SQL query template without interpolation', async () => {
    const payload = "' OR '1'='1 --";
    await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: payload, password: 'any' }),
    });

    assert.equal(
      mockDb.lastQuery,
      'SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1'
    );
    assert.equal(mockDb.lastQuery.includes(payload), false);
    assert.deepEqual(mockDb.lastParams, [payload]);
  });

  it('returns 400 when username or password is missing or non-string', async () => {
    const invalidBodies = [
      { username: { $ne: null }, password: '' },
      { username: 'alice', password: 123 },
      { username: ['alice'], password: 'password' },
      { username: 'alice', password: null },
    ];

    for (const body of invalidBodies) {
      const res = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      assert.equal(res.status, 400);
    }
  });

  it('returns 400 for whitespace-only username or password', async () => {
    const invalidBodies = [
      { username: '   ', password: 'CorrectHorseBatteryStaple' },
      { username: '\t\n', password: 'CorrectHorseBatteryStaple' },
      { username: 'alice', password: '   ' },
    ];

    for (const body of invalidBodies) {
      const res = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      assert.equal(res.status, 400);
    }
  });

  it('trims surrounding whitespace from the username', async () => {
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: '  alice  ',
        password: 'CorrectHorseBatteryStaple',
      }),
    });

    assert.equal(res.status, 200);
    assert.deepEqual(mockDb.lastParams, ['alice']);
  });

  it('returns 500 when the database throws an error', async () => {
    mockDb.shouldFail = true;
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'CorrectHorseBatteryStaple' }),
    });

    assert.equal(res.status, 500);
  });
});
