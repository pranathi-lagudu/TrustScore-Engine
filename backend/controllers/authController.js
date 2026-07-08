const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { pool } = require('../config/db');

const signToken = (user) =>
  jwt.sign(
    { user_id: user.user_id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  const { username, email, password, adminKey } = req.body;
  const role = adminKey === process.env.ADMIN_REGISTRATION_KEY ? 'admin' : 'user';

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const [userResult] = await pool.query(`INSERT INTO users () VALUES ()`);
    const userId = userResult.insertId;

    await pool.query(
      `INSERT INTO user_auth (user_id, username, email, password_hash, role)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, username, email, passwordHash, role]
    );

    const token = signToken({ user_id: userId, username, role });

    return res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          user_id: userId,
          username,
          email,
          role,
          trust_score: 0.5,
          suspicion_score: 0,
          status: 'active',
        },
      },
    });
  } catch (error) {
    const message = error.code === 'ER_DUP_ENTRY' ? 'Username or email already exists' : 'Registration failed';
    return res.status(400).json({ success: false, message });
  }
};

const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  const { email, password } = req.body;

  try {
    const [rows] = await pool.query(
      `SELECT u.user_id, u.status, u.trust_score, u.suspicion_score, ua.username, ua.email, ua.password_hash, ua.role
       FROM users u
       JOIN user_auth ua ON ua.user_id = u.user_id
       WHERE ua.email = ?`,
      [email]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = signToken(user);
    await pool.query(
      `INSERT INTO activity_log (user_id, action_type, target_id) VALUES (?, 'login', ?)`,
      [user.user_id, user.user_id]
    );

    return res.json({
      success: true,
      data: {
        token,
        user: {
          user_id: user.user_id,
          username: user.username,
          email: user.email,
          role: user.role,
          trust_score: user.trust_score,
          suspicion_score: user.suspicion_score,
          status: user.status,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
};

const me = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.user_id, u.created_at, u.status, u.trust_score, u.suspicion_score, ua.username, ua.email, ua.role
       FROM users u
       JOIN user_auth ua ON ua.user_id = u.user_id
       WHERE u.user_id = ?`,
      [req.user.user_id]
    );

    return res.json({ success: true, data: rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch user' });
  }
};

module.exports = {
  register,
  login,
  me,
};
