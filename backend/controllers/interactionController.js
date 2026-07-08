const { validationResult } = require('express-validator');
const { pool, roundToFour } = require('../config/db');

const baseWeights = {
  upvote: 1.0,
  downvote: -1.0,
  report: -2.0,
  view: 0.1,
};

const recordInteraction = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }

  const { target_post_id, interaction_type } = req.body;

  try {
    const [[post]] = await pool.query(
      `SELECT p.post_id, p.user_id, u.status
       FROM posts p
       JOIN users u ON u.user_id = p.user_id
       WHERE p.post_id = ?`,
      [target_post_id]
    );

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.user_id === req.user.user_id) {
      return res.status(400).json({ success: false, message: 'You cannot interact with your own post' });
    }

    if (['upvote', 'downvote', 'report'].includes(interaction_type)) {
      const [[duplicate]] = await pool.query(
        `SELECT COUNT(*) AS total
         FROM interactions
         WHERE actor_user_id = ?
           AND target_post_id = ?
           AND interaction_type = ?`,
        [req.user.user_id, target_post_id, interaction_type]
      );

      if (Number(duplicate.total) > 0) {
        return res.status(400).json({ success: false, message: 'Already interacted' });
      }
    }

    const [[actor]] = await pool.query(`SELECT trust_score FROM users WHERE user_id = ?`, [req.user.user_id]);
    const interactionWeight = roundToFour(baseWeights[interaction_type] * Number(actor.trust_score || 0));

    await pool.query(
      `INSERT INTO interactions (actor_user_id, target_post_id, interaction_type, interaction_weight)
       VALUES (?, ?, ?, ?)`,
      [req.user.user_id, target_post_id, interaction_type, interactionWeight]
    );

    await pool.query(
      `INSERT INTO activity_log (user_id, action_type, target_id)
       VALUES (?, ?, ?)`,
      [req.user.user_id, interaction_type, target_post_id]
    );

    const [[summary]] = await pool.query(
      `SELECT upvotes, downvotes, reports, trust_weighted_score
       FROM post_vote_summary
       WHERE post_id = ?`,
      [target_post_id]
    );

    return res.status(201).json({
      success: true,
      data: {
        interaction_weight: interactionWeight,
        summary,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to record interaction' });
  }
};

module.exports = {
  recordInteraction,
};
