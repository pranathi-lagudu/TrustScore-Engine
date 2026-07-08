const crypto = require('crypto');
const { validationResult } = require('express-validator');
const { pool } = require('../config/db');

const postSelect = `
  SELECT
    p.post_id,
    p.user_id,
    p.topic_id,
    p.content_hash,
    p.created_at,
    p.visibility_score,
    u.trust_score,
    u.status,
    ua.username,
    t.topic_name,
    pvs.upvotes,
    pvs.downvotes,
    pvs.reports,
    pvs.trust_weighted_score
  FROM posts p
  JOIN users u ON u.user_id = p.user_id
  JOIN user_auth ua ON ua.user_id = p.user_id
  LEFT JOIN topics t ON t.topic_id = p.topic_id
  LEFT JOIN post_vote_summary pvs ON pvs.post_id = p.post_id
`;

const getAllPosts = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `${postSelect}
       WHERE u.status = 'active' AND p.visibility_score >= 0.05
       ORDER BY p.visibility_score DESC, p.created_at DESC`
    );
    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch posts' });
  }
};

const getPostById = async (req, res) => {
  try {
    const [rows] = await pool.query(`${postSelect} WHERE p.post_id = ?`, [req.params.id]);
    if (!rows[0]) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch post' });
  }
};

const createPost = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  const { topic_id, content } = req.body;

  try {
    const hash = crypto.createHash('sha256').update(content).digest('hex');
    const [result] = await pool.query(
      `INSERT INTO posts (user_id, topic_id, content_hash)
       VALUES (?, ?, ?)`,
      [req.user.user_id, topic_id || null, hash]
    );

    await pool.query(
      `INSERT INTO activity_log (user_id, action_type, target_id)
       VALUES (?, 'post_create', ?)`,
      [req.user.user_id, result.insertId]
    );

    const [rows] = await pool.query(`${postSelect} WHERE p.post_id = ?`, [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to create post' });
  }
};

const getPostsByTopic = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `${postSelect}
       WHERE p.topic_id = ?
         AND u.status = 'active'
         AND p.visibility_score >= 0.05
       ORDER BY p.visibility_score DESC, p.created_at DESC`,
      [req.params.id]
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch topic posts' });
  }
};

module.exports = {
  getAllPosts,
  getPostById,
  createPost,
  getPostsByTopic,
};
