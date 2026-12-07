const express = require('express');
const bcrypt = require('bcrypt');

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

      const user = rows && rows[0];

      // 3. Compare password hashes safely & return generic 401 on failure
      // (Avoids leaking whether the username exists)
      const isValid = user ? await bcrypt.compare(password, user.password_hash) : false;
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid credentials.' });
      }

      // 4. Never return password_hash in the response payload
      return res.status(200).json({
        status: 'ok',
        user: {
          id: user.id,
          username: user.username,
        },
      });
    } catch (err) {
      // 5. Log the error safely (without req.body.password) and return 500
      console.error('Login error:', err.message);
      return res.status(500).json({ error: 'Internal server error.' });
    }
  });

  return app;
}

module.exports = { createApp };
