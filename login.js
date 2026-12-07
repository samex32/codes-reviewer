const express = require('express');
const app = express();

app.post('/login', (req, res) => {
  const query = "SELECT * FROM users WHERE username = '" + req.body.username + "'";
  console.log("Login attempt with password:", req.body.password);
  db.query(query, (err, user) => {
    if (user) {
      res.send({ status: "ok", user: user });
    }
  });
});
