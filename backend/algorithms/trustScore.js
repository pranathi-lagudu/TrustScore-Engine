const { pool, roundToFour, clamp01 } = require('../config/db');
const { updateSuspicionForUser } = require('./suspicionScore');

const computeAgeSignal = async (userId) => {
  const [[user]] = await pool.query(`SELECT created_at FROM users WHERE user_id = ?`, [userId]);
  if (!user) {
    return 0;
  }

  const createdAt = new Date(user.created_at).getTime();
  const now = Date.now();
  const daysOld = Math.max(0, (now - createdAt) / (1000 * 60 * 60 * 24));
  return roundToFour(clamp01(Math.log(daysOld + 1) / Math.log(366)));
};

const computeVoteSignal = async (userId) => {
  const [[row]] = await pool.query(
    `SELECT AVG(pvs.trust_weighted_score) AS avg_score, COUNT(p.post_id) AS total_posts
     FROM posts p
     LEFT JOIN post_vote_summary pvs ON pvs.post_id = p.post_id
     WHERE p.user_id = ?`,
    [userId]
  );

  if (!Number(row.total_posts)) {
    return 0.5;
  }

  return roundToFour(clamp01(Number(row.avg_score || 0) / 10));
};

const computeGraphSignal = async (userId) => {
  const [[row]] = await pool.query(
    `SELECT AVG(trust_weight) AS avg_weight, COUNT(*) AS total_edges
     FROM trust_graph
     WHERE target_user = ?`,
    [userId]
  );

  if (!Number(row.total_edges)) {
    return 0.5;
  }

  return roundToFour(clamp01(Number(row.avg_weight || 0)));
};

const updateVisibilityForUserPosts = async (userId) => {
  const [posts] = await pool.query(
    `SELECT p.post_id, p.created_at, pvs.trust_weighted_score, u.trust_score
     FROM posts p
     JOIN users u ON u.user_id = p.user_id
     JOIN post_vote_summary pvs ON pvs.post_id = p.post_id
     WHERE p.user_id = ?`,
    [userId]
  );

  for (const post of posts) {
    const hoursSince = Math.max(
      0,
      (Date.now() - new Date(post.created_at).getTime()) / (1000 * 60 * 60)
    );
    const recencyBoost = 1 / (1 + hoursSince);
    const visibilityScore = roundToFour(
      clamp01(Number(post.trust_weighted_score || 0) * Number(post.trust_score || 0) * recencyBoost)
    );

    await pool.query(`UPDATE posts SET visibility_score = ? WHERE post_id = ?`, [
      visibilityScore,
      post.post_id,
    ]);
  }
};

const computeTrustScore = async (userId, currentSuspicionScore) => {
  const suspicionScore =
    currentSuspicionScore !== undefined ? Number(currentSuspicionScore) : await updateSuspicionForUser(userId);
  const voteSignal = await computeVoteSignal(userId);
  const graphSignal = await computeGraphSignal(userId);
  const ageSignal = await computeAgeSignal(userId);
  const behaviorSignal = 1 - suspicionScore;

  const trustScore = clamp01(
    (0.30 * voteSignal)
      + (0.25 * graphSignal)
      + (0.20 * behaviorSignal)
      + (0.15 * ageSignal)
      + (0.10 * (1 - suspicionScore))
  );

  return roundToFour(trustScore);
};

const updateTrustForUser = async (userId) => {
  const suspicionScore = await updateSuspicionForUser(userId);
  const trustScore = await computeTrustScore(userId, suspicionScore);
  await pool.query(`UPDATE users SET trust_score = ? WHERE user_id = ?`, [trustScore, userId]);
  await updateVisibilityForUserPosts(userId);
  return { user_id: userId, trust_score: trustScore, suspicion_score: suspicionScore };
};

const runTrustJob = async () => {
  const [users] = await pool.query(`SELECT user_id FROM users`);
  const results = [];

  for (const user of users) {
    results.push(await updateTrustForUser(user.user_id));
  }

  return results;
};

module.exports = {
  computeAgeSignal,
  computeVoteSignal,
  computeGraphSignal,
  computeTrustScore,
  updateVisibilityForUserPosts,
  updateTrustForUser,
  runTrustJob,
};
