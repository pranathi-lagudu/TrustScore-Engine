const { pool, roundToFour, clamp01 } = require('../config/db');

const computeSuspicionScore = async (userId) => {
  const [[behavior]] = await pool.query(
    `SELECT posts_per_day, avg_post_interval, burst_activity_score, interaction_entropy
     FROM user_behavior
     WHERE user_id = ?`,
    [userId]
  );

  const [[summary]] = await pool.query(
    `SELECT COALESCE(SUM(pvs.reports), 0) AS total_reports, COUNT(p.post_id) AS total_posts
     FROM users u
     LEFT JOIN posts p ON p.user_id = u.user_id
     LEFT JOIN post_vote_summary pvs ON pvs.post_id = p.post_id
     WHERE u.user_id = ?`,
    [userId]
  );

  const [[clusterRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM cluster_members
     WHERE user_id = ?`,
    [userId]
  );

  const reportRatio = Number(summary.total_reports) / Math.max(Number(summary.total_posts), 1);
  const clusterFlag = Number(clusterRow.total) > 0 ? 1 : 0;
  const inverseEntropy = 1 - Number(behavior?.interaction_entropy || 0);

  const suspicionScore = clamp01(
    (0.35 * Number(behavior?.burst_activity_score || 0))
      + (0.30 * inverseEntropy)
      + (0.25 * Math.min(reportRatio, 1))
      + (0.10 * clusterFlag)
  );

  return roundToFour(suspicionScore);
};

const updateSuspicionForUser = async (userId) => {
  const suspicionScore = await computeSuspicionScore(userId);
  await pool.query(`UPDATE users SET suspicion_score = ? WHERE user_id = ?`, [suspicionScore, userId]);
  return suspicionScore;
};

module.exports = {
  computeSuspicionScore,
  updateSuspicionForUser,
};
