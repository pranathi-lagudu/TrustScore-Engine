const { pool, roundToFour, clamp01 } = require('../config/db');

const formatHourKey = (date) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  const hour = `${date.getHours()}`.padStart(2, '0');
  return `${year}-${month}-${day} ${hour}:00:00`;
};

const computePostsPerDay = async (userId) => {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM posts
     WHERE user_id = ?
       AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`,
    [userId]
  );

  return roundToFour(rows[0].total / 30);
};

const computeAvgPostInterval = async (userId) => {
  const [posts] = await pool.query(
    `SELECT created_at
     FROM posts
     WHERE user_id = ?
     ORDER BY created_at ASC`,
    [userId]
  );

  if (posts.length <= 1) {
    return 0;
  }

  let gapSum = 0;
  for (let index = 1; index < posts.length; index += 1) {
    const previous = new Date(posts[index - 1].created_at).getTime();
    const current = new Date(posts[index].created_at).getTime();
    gapSum += (current - previous) / 1000;
  }

  return roundToFour(gapSum / (posts.length - 1));
};

const computeBurstActivityScore = async (userId) => {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d %H:00:00') AS hour_bucket, COUNT(*) AS total
     FROM posts
     WHERE user_id = ?
       AND created_at >= DATE_SUB(NOW(), INTERVAL 168 HOUR)
     GROUP BY hour_bucket`,
    [userId]
  );

  const now = new Date();
  const buckets = new Array(168).fill(0);
  const bucketMap = new Map(rows.map((row) => [row.hour_bucket, row.total]));

  for (let index = 0; index < 168; index += 1) {
    const hour = new Date(now.getTime() - (167 - index) * 60 * 60 * 1000);
    hour.setMinutes(0, 0, 0);
    buckets[index] = Number(bucketMap.get(formatHourKey(hour)) || 0);
  }

  const mean = buckets.reduce((sum, value) => sum + value, 0) / 168;
  if (mean === 0) {
    return 0;
  }

  const variance = buckets.reduce((sum, value) => sum + (value - mean) ** 2, 0) / 168;
  const stdDev = Math.sqrt(variance);
  return roundToFour(clamp01((stdDev / mean) / 3));
};

const computeInteractionEntropy = async (userId) => {
  const [rows] = await pool.query(
    `SELECT p.user_id AS target_user_id, COUNT(*) AS total
     FROM interactions i
     JOIN posts p ON p.post_id = i.target_post_id
     WHERE i.actor_user_id = ?
       AND p.user_id <> ?
     GROUP BY p.user_id`,
    [userId, userId]
  );

  const total = rows.reduce((sum, row) => sum + Number(row.total), 0);
  if (total === 0) {
    return 0;
  }

  let entropy = 0;
  for (const row of rows) {
    const probability = Number(row.total) / total;
    entropy -= probability * Math.log2(probability);
  }

  const normalized = entropy / Math.log2(total + 1);
  return roundToFour(clamp01(normalized));
};

const refreshBehaviorForUser = async (userId) => {
  const postsPerDay = await computePostsPerDay(userId);
  const avgPostInterval = await computeAvgPostInterval(userId);
  const burstActivityScore = await computeBurstActivityScore(userId);
  const interactionEntropy = await computeInteractionEntropy(userId);

  await pool.query(
    `UPDATE user_behavior
     SET posts_per_day = ?, avg_post_interval = ?, burst_activity_score = ?, interaction_entropy = ?
     WHERE user_id = ?`,
    [postsPerDay, avgPostInterval, burstActivityScore, interactionEntropy, userId]
  );

  return {
    user_id: userId,
    posts_per_day: postsPerDay,
    avg_post_interval: avgPostInterval,
    burst_activity_score: burstActivityScore,
    interaction_entropy: interactionEntropy,
  };
};

const runBehaviorJob = async () => {
  const [users] = await pool.query(`SELECT user_id FROM users`);
  const results = [];

  for (const user of users) {
    results.push(await refreshBehaviorForUser(user.user_id));
  }

  return results;
};

module.exports = {
  computePostsPerDay,
  computeAvgPostInterval,
  computeBurstActivityScore,
  computeInteractionEntropy,
  refreshBehaviorForUser,
  runBehaviorJob,
};
