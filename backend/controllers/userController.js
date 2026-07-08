const { pool } = require('../config/db');

const getOwnBehavior = async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM user_behavior WHERE user_id = ?`, [req.user.user_id]);
    return res.json({ success: true, data: rows[0] || null });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch behavior metrics' });
  }
};

const getOwnHistory = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT history_id, old_score, new_score, updated_at
       FROM trust_history
       WHERE user_id = ?
       ORDER BY updated_at ASC`,
      [req.user.user_id]
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch trust history' });
  }
};

const getOwnPosts = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT
         p.post_id,
         p.created_at,
         p.visibility_score,
         p.content_hash,
         t.topic_name,
         pvs.upvotes,
         pvs.downvotes,
         pvs.reports,
         pvs.trust_weighted_score
       FROM posts p
       LEFT JOIN topics t ON t.topic_id = p.topic_id
       LEFT JOIN post_vote_summary pvs ON pvs.post_id = p.post_id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`,
      [req.user.user_id]
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch posts' });
  }
};

module.exports = {
  getOwnBehavior,
  getOwnHistory,
  getOwnPosts,
};
