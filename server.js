// server.js
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// --- DB connection ---
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'Abiramikondaiyan@123',
  database: 'fitpulse'
});

db.connect(err => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  }
  console.log('✅ Connected to MySQL');
});

/* ------------------- AUTH (unchanged logic) ------------------- */

// SIGNUP (kept same behaviour you had)
app.post("/signup", (req, res) => {
  const { name, email, password, city } = req.body;
  if (!name || !email || !password || !city) {
    return res.status(400).json({ message: "All fields are required" });
  }
  const sql = "INSERT INTO users (name, email, password, city, role, created_at) VALUES (?, ?, ?, ?, 'user', NOW())";
  db.query(sql, [name, email, password, city], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ message: "Email already exists" });
      console.error("DB error (signup):", err);
      return res.status(500).json({ message: "Database error" });
    }
    const newUser = { id: result.insertId, name, email, city, role: "user" };
    res.status(200).json({ message: "Signup successful", user: newUser });
  });
});

// LOGIN (kept same behaviour you had)
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password required' });
  const sql = 'SELECT user_id, name, email, city, role FROM users WHERE email = ? AND password = ?';
  db.query(sql, [email, password], (err, results) => {
    if (err) {
      console.error('Login error:', err.message);
      return res.status(500).json({ message: 'Server error' });
    }
    if (results.length === 0) return res.status(401).json({ message: 'Invalid email or password' });
    const user = results[0];
    return res.json({
      message: 'Login successful',
      userId: user.user_id,
      name: user.name,
      email: user.email,
      city: user.city,
      role: user.role
    });
  });
});

/* ------------------- DASHBOARD USER FETCH ------------------- */
app.get('/api/user/:email', (req, res) => {
  const userEmail = req.params.email;
  const sql = 'SELECT name, email, city, role, created_at AS memberSince FROM users WHERE email = ?';
  db.query(sql, [userEmail], (err, result) => {
    if (err) {
      console.error('DB error (get user):', err.message);
      return res.status(500).json({ error: 'Database error' });
    }
    if (result.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(result[0]);
  });
});

  // -------- TRAINER CRUD ROUTES --------
app.post('/api/trainers', (req, res) => {
  const { name, email, password, city, specialization, experience, contact, bio } = req.body;
  if (!name || !email || !password || !city || !specialization)
    return res.status(400).json({ message: 'Missing required fields' });

  const insertUser = 'INSERT INTO users (name, email, password, city, role) VALUES (?, ?, ?, ?, "trainer")';
  db.query(insertUser, [name, email, password, city], (err, result) => {
    if (err) {
      console.error('Error adding user:', err);
      return res.status(500).json({ message: 'Database error inserting user' });
    }

    const userId = result.insertId;
    const insertTrainer = `
      INSERT INTO trainers (user_id, specialization, experience, contact, bio)
      VALUES (?, ?, ?, ?, ?)
    `;
    db.query(insertTrainer, [userId, specialization, experience || null, contact || null, bio || null], (err2) => {
      if (err2) {
        console.error('Error adding trainer:', err2);
        return res.status(500).json({ message: 'Database error inserting trainer' });
      }
      res.status(201).json({ message: 'Trainer added successfully' });
    });
  });
});

app.get('/api/trainers', (req, res) => {
  const sql = `
    SELECT t.trainer_id, u.name, u.email, u.city, t.specialization, t.experience, t.contact, t.bio
    FROM trainers t
    JOIN users u ON t.user_id = u.user_id
  `;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error fetching trainers:', err);
      return res.status(500).json({ message: 'Database fetch error' });
    }
    res.json(results);
  });
});
// DELETE trainer (also remove from users table)
app.delete('/api/trainers/:id', (req, res) => {
  const trainerId = req.params.id;

  // Get the related user_id first
  const findUser = 'SELECT user_id FROM trainers WHERE trainer_id = ?';
  db.query(findUser, [trainerId], (err, result) => {
    if (err) {
      console.error('Error finding trainer:', err);
      return res.status(500).json({ message: 'Database error finding trainer' });
    }
    if (result.length === 0) {
      return res.status(404).json({ message: 'Trainer not found' });
    }

    const userId = result[0].user_id;

    // Delete trainer entry
    const deleteTrainer = 'DELETE FROM trainers WHERE trainer_id = ?';
    db.query(deleteTrainer, [trainerId], (err2) => {
      if (err2) {
        console.error('Error deleting trainer:', err2);
        return res.status(500).json({ message: 'Error deleting trainer record' });
      }

      // Delete user entry (to remove from users table too)
      const deleteUser = 'DELETE FROM users WHERE user_id = ?';
      db.query(deleteUser, [userId], (err3) => {
        if (err3) {
          console.error('Error deleting user:', err3);
          return res.status(500).json({ message: 'Error deleting user record' });
        }

        res.json({ message: 'Trainer deleted successfully' });
      });
    });
  });
});

// ✅ Serve frontend LAST
app.use(express.static(path.join(__dirname, 'frontend')));

// --- Start server ---
const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
