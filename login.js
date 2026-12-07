const express = require('express');
const bcrypt = require('bcrypt');

// Keep unknown-user authentication on a bcrypt comparison path. Generate this
// once at process startup; its cost should match the application's normal hash cost.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-not-used-for-authentication', 10);
const BCRYPT_HASH_PATTERN = /^\$2[ab]\$(0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/;

function createApp(db) {
  const app = express();
  app.use(express.json());

  app.post('/login', async (req, res) => {
    const { username, password } = req.body || {};

    // 1. Validate input before hitting the database
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    try {
      // 2. Use parameterized queries (?) to prevent SQL injection
      const rows = await db.query(
        'SELECT id, username, password_hash FROM users WHERE username = ? LIMIT 1',
        [username.trim()]
      );

      if (!Array.isArray(rows)) {
        throw new TypeError('Database query must return an array');
      }

      const user = rows[0];
      const hasValidPasswordHash = Boolean(
        user && typeof user.password_hash === 'string' && BCRYPT_HASH_PATTERN.test(user.password_hash)
      );

      // Always perform bcrypt work, including for unknown users or malformed hashes,
      // so those cases do not immediately reveal whether an account exists.
      const hashToCompare = hasValidPasswordHash ? user.password_hash : DUMMY_PASSWORD_HASH;
      const passwordMatches = await bcrypt.compare(password, hashToCompare);
      if (!hasValidPasswordHash || !passwordMatches) {
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      // 3. Never return password_hash in the response payload
      return res.status(200).json({
        status: 'ok',
        user: {
          id: user.id,
          username: user.username,
        },
      });
    } catch (err) {
      // 4. Log the error safely (without req.body.password) and return 500
      console.error('Login error:', err.message);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  });

  return app;
}

module.exports = { createApp };
