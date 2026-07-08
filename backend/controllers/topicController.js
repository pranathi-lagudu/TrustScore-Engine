const { validationResult } = require('express-validator');
const { pool } = require('../config/db');

const getTopics = async (_req, res) => {
  try {
    const [rows] = await pool.query(`SELECT topic_id, topic_name, description FROM topics ORDER BY topic_name ASC`);
    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch topics' });
  }
};

const createTopic = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  try {
    const { topic_name, description } = req.body;
    const [result] = await pool.query(
      `INSERT INTO topics (topic_name, description) VALUES (?, ?)`,
      [topic_name, description || null]
    );

    return res.status(201).json({
      success: true,
      data: { topic_id: result.insertId, topic_name, description: description || null },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to create topic' });
  }
};

module.exports = {
  getTopics,
  createTopic,
};
