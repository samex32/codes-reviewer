const { describe, it, before, after } = require('node:test');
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

  after(() => {
    server.close();
  });

  it('returns 200 and user profile without password_hash on valid credentials', async () => {
    mockDb.shouldFail = false;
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
    mockDb.shouldFail = false;
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'WrongPassword' }),
    });

    assert.equal(res.status, 401);
  });

  it('passes SQL injection payloads safely as bound parameters', async () => {
    mockDb.shouldFail = false;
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

  it('returns 400 when username or password is missing or non-string', async () => {
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: { $ne: null }, password: '' }),
    });

    assert.equal(res.status, 400);
  });

  it('returns 500 when the database throws an error', async () => {
    mockDb.shouldFail = true;
    const res = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'CorrectHorseBatteryStaple' }),
    });

    assert.equal(res.status, 500);
    mockDb.shouldFail = false;
  });
});
