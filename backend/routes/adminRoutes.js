const express = require('express');
const auth = require('../middleware/auth');
const adminOnly = require('../middleware/adminOnly');
const {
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
} = require('../controllers/adminController');

const router = express.Router();

router.use(auth, adminOnly);

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.get('/users/:id', getUserById);
router.put('/users/:id/status', updateUserStatus);
router.put('/users/:id/trust', updateTrustScore);
router.put('/users/:id/suspicion', updateSuspicionScore);
router.get('/suspicious', getSuspiciousUsers);
router.delete('/suspicious/:id', clearSuspiciousUser);
router.get('/clusters', getClusters);
router.delete('/clusters/:id', deleteCluster);
router.get('/logs', getLogs);
router.post('/jobs/run', runJob);

module.exports = router;
