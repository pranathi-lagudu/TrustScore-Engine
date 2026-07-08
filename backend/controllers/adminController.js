const { validationResult } = require('express-validator');
const { pool, roundToFour } = require('../config/db');
const { triggerJob, getJobStatus } = require('../jobs/scheduler');

const getDashboard = async (_req, res) => {
  try {
    const [[totals]] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM users) AS total_users,
         (SELECT ROUND(AVG(trust_score), 4) FROM users) AS avg_trust_score,
         (SELECT COUNT(*) FROM posts) AS total_posts,
         (SELECT COUNT(*) FROM suspicious_users) AS total_suspicious_users,
         (SELECT COUNT(*) FROM suspicious_clusters) AS total_clusters`
    );

    const [distribution] = await pool.query(
      `SELECT
         SUM(CASE WHEN trust_score >= 0 AND trust_score < 0.2 THEN 1 ELSE 0 END) AS band_0_02,
         SUM(CASE WHEN trust_score >= 0.2 AND trust_score < 0.4 THEN 1 ELSE 0 END) AS band_02_04,
         SUM(CASE WHEN trust_score >= 0.4 AND trust_score < 0.6 THEN 1 ELSE 0 END) AS band_04_06,
         SUM(CASE WHEN trust_score >= 0.6 AND trust_score < 0.8 THEN 1 ELSE 0 END) AS band_06_08,
         SUM(CASE WHEN trust_score >= 0.8 AND trust_score <= 1 THEN 1 ELSE 0 END) AS band_08_10
       FROM users`
    );

    const [recentActivity] = await pool.query(
      `SELECT al.activity_id, al.action_type, al.target_id, al.timestamp, ua.username
       FROM activity_log al
       LEFT JOIN user_auth ua ON ua.user_id = al.user_id
       ORDER BY al.timestamp DESC
       LIMIT 10`
    );

    return res.json({
      success: true,
      data: {
        totals,
        distribution: distribution[0],
        recentActivity,
        jobs: getJobStatus(),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to load dashboard' });
  }
};

const getUsers = async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.max(1, Math.min(100, Number(req.query.limit || 10)));
  const offset = (page - 1) * limit;
  const search = `%${req.query.search || ''}%`;
  const sortMap = {
    username: 'ua.username',
    trust_score: 'u.trust_score',
    suspicion_score: 'u.suspicion_score',
    status: 'u.status',
    created_at: 'u.created_at',
    burst_activity_score: 'ub.burst_activity_score',
  };
  const sort = sortMap[req.query.sort] || 'u.created_at';
  const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

  try {
    const [rows] = await pool.query(
      `SELECT
         u.user_id,
         ua.username,
         u.trust_score,
         u.suspicion_score,
         u.status,
         u.created_at,
         ub.burst_activity_score,
         ub.interaction_entropy
       FROM users u
       JOIN user_auth ua ON ua.user_id = u.user_id
       LEFT JOIN user_behavior ub ON ub.user_id = u.user_id
       WHERE ua.username LIKE ?
       ORDER BY ${sort} ${order}
       LIMIT ? OFFSET ?`,
      [search, limit, offset]
    );

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM users u
       JOIN user_auth ua ON ua.user_id = u.user_id
       WHERE ua.username LIKE ?`,
      [search]
    );

    return res.json({
      success: true,
      data: {
        items: rows,
        pagination: { page, limit, total: countRow.total, pages: Math.ceil(countRow.total / limit) },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch users' });
  }
};

const getUserById = async (req, res) => {
  try {
    const [[user]] = await pool.query(
      `SELECT u.*, ua.username, ua.email, ua.role, ub.posts_per_day, ub.avg_post_interval, ub.burst_activity_score, ub.interaction_entropy
       FROM users u
       JOIN user_auth ua ON ua.user_id = u.user_id
       LEFT JOIN user_behavior ub ON ub.user_id = u.user_id
       WHERE u.user_id = ?`,
      [req.params.id]
    );

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const [history] = await pool.query(
      `SELECT history_id, old_score, new_score, updated_at
       FROM trust_history
       WHERE user_id = ?
       ORDER BY updated_at ASC`,
      [req.params.id]
    );

    const [posts] = await pool.query(
      `SELECT p.post_id, p.created_at, p.visibility_score, pvs.upvotes, pvs.downvotes, pvs.reports, pvs.trust_weighted_score
       FROM posts p
       LEFT JOIN post_vote_summary pvs ON pvs.post_id = p.post_id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`,
      [req.params.id]
    );

    const [[suspicious]] = await pool.query(`SELECT * FROM suspicious_users WHERE user_id = ?`, [req.params.id]);
    const [clusters] = await pool.query(
      `SELECT sc.cluster_id, sc.cluster_type, sc.detected_at, cm.suspicion_score
       FROM cluster_members cm
       JOIN suspicious_clusters sc ON sc.cluster_id = cm.cluster_id
       WHERE cm.user_id = ?`,
      [req.params.id]
    );

    return res.json({
      success: true,
      data: { user, history, posts, suspicious: suspicious || null, clusters },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch user details' });
  }
};

const updateUserStatus = async (req, res) => {
  const { status } = req.body;
  if (!['active', 'suspended', 'banned'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value' });
  }

  try {
    await pool.query(`UPDATE users SET status = ? WHERE user_id = ?`, [status, req.params.id]);
    return res.json({ success: true, data: { user_id: Number(req.params.id), status } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to update status' });
  }
};

const updateTrustScore = async (req, res) => {
  const score = Number(req.body.trust_score);
  if (Number.isNaN(score) || score < 0 || score > 1) {
    return res.status(400).json({ success: false, message: 'trust_score must be between 0 and 1' });
  }

  try {
    await pool.query(`UPDATE users SET trust_score = ? WHERE user_id = ?`, [roundToFour(score), req.params.id]);
    return res.json({ success: true, data: { user_id: Number(req.params.id), trust_score: roundToFour(score) } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to update trust score' });
  }
};

const updateSuspicionScore = async (req, res) => {
  const score = Number(req.body.suspicion_score);
  if (Number.isNaN(score) || score < 0 || score > 1) {
    return res.status(400).json({ success: false, message: 'suspicion_score must be between 0 and 1' });
  }

  try {
    await pool.query(`UPDATE users SET suspicion_score = ? WHERE user_id = ?`, [roundToFour(score), req.params.id]);
    return res.json({
      success: true,
      data: { user_id: Number(req.params.id), suspicion_score: roundToFour(score) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to update suspicion score' });
  }
};

const getSuspiciousUsers = async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT su.user_id, ua.username, su.reason, su.severity, su.detection_time
       FROM suspicious_users su
       JOIN user_auth ua ON ua.user_id = su.user_id
       ORDER BY su.severity DESC, su.detection_time DESC`
    );

    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch suspicious users' });
  }
};

const clearSuspiciousUser = async (req, res) => {
  try {
    await pool.query(`DELETE FROM suspicious_users WHERE user_id = ?`, [req.params.id]);
    return res.json({ success: true, data: { user_id: Number(req.params.id) } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to clear suspicious user' });
  }
};

const getClusters = async (_req, res) => {
  try {
    const [clusters] = await pool.query(
      `SELECT sc.cluster_id, sc.cluster_type, sc.detected_at, COUNT(cm.user_id) AS member_count
       FROM suspicious_clusters sc
       LEFT JOIN cluster_members cm ON cm.cluster_id = sc.cluster_id
       GROUP BY sc.cluster_id
       ORDER BY sc.detected_at DESC`
    );

    for (const cluster of clusters) {
      const [members] = await pool.query(
        `SELECT cm.user_id, cm.suspicion_score, ua.username, u.trust_score
         FROM cluster_members cm
         JOIN user_auth ua ON ua.user_id = cm.user_id
         JOIN users u ON u.user_id = cm.user_id
         WHERE cm.cluster_id = ?`,
        [cluster.cluster_id]
      );
      cluster.members = members;
    }

    return res.json({ success: true, data: clusters });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch clusters' });
  }
};

const deleteCluster = async (req, res) => {
  try {
    await pool.query(`DELETE FROM suspicious_clusters WHERE cluster_id = ?`, [req.params.id]);
    return res.json({ success: true, data: { cluster_id: Number(req.params.id) } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to delete cluster' });
  }
};

const getLogs = async (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.max(1, Math.min(100, Number(req.query.limit || 20)));
  const offset = (page - 1) * limit;
  const type = req.query.type || '';
  const start = req.query.start || null;
  const end = req.query.end || null;

  try {
    const params = [];
    const filters = [];

    if (type) {
      filters.push(`al.action_type = ?`);
      params.push(type);
    }
    if (start) {
      filters.push(`al.timestamp >= ?`);
      params.push(start);
    }
    if (end) {
      filters.push(`al.timestamp <= ?`);
      params.push(end);
    }

    const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const queryParams = [...params, limit, offset];

    const [rows] = await pool.query(
      `SELECT al.activity_id, al.action_type, al.target_id, al.timestamp, ua.username
       FROM activity_log al
       LEFT JOIN user_auth ua ON ua.user_id = al.user_id
       ${whereClause}
       ORDER BY al.timestamp DESC
       LIMIT ? OFFSET ?`,
      queryParams
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM activity_log al
       ${whereClause}`,
      params
    );

    return res.json({
      success: true,
      data: {
        items: rows,
        pagination: { page, limit, total: countRows[0].total, pages: Math.ceil(countRows[0].total / limit) },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to fetch activity logs' });
  }
};

const runJob = async (req, res) => {
  const { job } = req.body;
  if (!['behavior', 'trust', 'cluster'].includes(job)) {
    return res.status(400).json({ success: false, message: 'Invalid job type' });
  }

  try {
    const result = await triggerJob(job);
    return res.json({ success: true, data: { message: 'Job completed', result, jobs: getJobStatus() } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Job execution failed' });
  }
};

module.exports = {
  getDashboard,
  getUsers,
  getUserById,
  updateUserStatus,
  updateTrustScore,
  updateSuspicionScore,
  getSuspiciousUsers,
  clearSuspiciousUser,
  getClusters,
  deleteCluster,
  getLogs,
  runJob,
};
