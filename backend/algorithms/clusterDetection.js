const { pool } = require('../config/db');
const { updateSuspicionForUser } = require('./suspicionScore');

const buildAdjacency = (pairs) => {
  const adjacency = new Map();

  for (const pair of pairs) {
    if (!adjacency.has(pair.source_user)) adjacency.set(pair.source_user, new Set());
    if (!adjacency.has(pair.target_user)) adjacency.set(pair.target_user, new Set());
    adjacency.get(pair.source_user).add(pair.target_user);
    adjacency.get(pair.target_user).add(pair.source_user);
  }

  return adjacency;
};

const getClusters = (adjacency) => {
  const visited = new Set();
  const clusters = [];

  for (const node of adjacency.keys()) {
    if (visited.has(node)) continue;

    const stack = [node];
    const component = [];
    visited.add(node);

    while (stack.length) {
      const current = stack.pop();
      component.push(current);

      for (const neighbor of adjacency.get(current) || []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          stack.push(neighbor);
        }
      }
    }

    if (component.length >= 3) {
      clusters.push(component);
    }
  }

  return clusters;
};

const runClusterDetectionJob = async () => {
  const [pairs] = await pool.query(
    `SELECT tg.source_user, tg.target_user
     FROM trust_graph tg
     JOIN users su ON su.user_id = tg.source_user
     JOIN users tu ON tu.user_id = tg.target_user
     WHERE su.suspicion_score > 0.6
       AND tu.suspicion_score > 0.6
       AND tg.interaction_count > 10
       AND ABS(TIMESTAMPDIFF(DAY, su.created_at, tu.created_at)) <= 7`
  );

  const adjacency = buildAdjacency(pairs);
  const clusters = getClusters(adjacency);

  await pool.query(`DELETE FROM cluster_members`);
  await pool.query(`DELETE FROM suspicious_clusters`);

  const affectedUsers = new Set();

  for (const members of clusters) {
    const [result] = await pool.query(
      `INSERT INTO suspicious_clusters (cluster_type, detected_at)
       VALUES ('vote_ring', NOW())`
    );

    for (const userId of members) {
      const [[user]] = await pool.query(`SELECT suspicion_score FROM users WHERE user_id = ?`, [userId]);
      await pool.query(
        `INSERT INTO cluster_members (cluster_id, user_id, suspicion_score)
         VALUES (?, ?, ?)`,
        [result.insertId, userId, Math.round(Number(user?.suspicion_score || 0) * 100)]
      );
      affectedUsers.add(userId);
    }
  }

  for (const userId of affectedUsers) {
    await updateSuspicionForUser(userId);
  }

  return { clusterCount: clusters.length, memberCount: affectedUsers.size };
};

module.exports = {
  runClusterDetectionJob,
};
