const cron = require('node-cron');
const { runBehaviorJob } = require('../algorithms/behaviorMetrics');
const { runTrustJob } = require('../algorithms/trustScore');
const { runClusterDetectionJob } = require('../algorithms/clusterDetection');

const jobState = {
  behavior: { lastRun: null, running: false, status: 'idle' },
  trust: { lastRun: null, running: false, status: 'idle' },
  cluster: { lastRun: null, running: false, status: 'idle' },
};

const executeJob = async (jobName, handler) => {
  if (jobState[jobName].running) {
    return { skipped: true };
  }

  jobState[jobName].running = true;
  jobState[jobName].status = 'running';

  try {
    const result = await handler();
    jobState[jobName].running = false;
    jobState[jobName].status = 'success';
    jobState[jobName].lastRun = new Date().toISOString();
    return result;
  } catch (error) {
    jobState[jobName].running = false;
    jobState[jobName].status = 'error';
    throw error;
  }
};

const startScheduler = () => {
  cron.schedule('0 * * * *', async () => {
    try {
      await executeJob('behavior', runBehaviorJob);
    } catch (error) {
      console.error('Behavior job failed:', error.message);
    }
  });

  cron.schedule('0 */6 * * *', async () => {
    try {
      await executeJob('trust', runTrustJob);
    } catch (error) {
      console.error('Trust job failed:', error.message);
    }
  });

  cron.schedule('0 0 * * *', async () => {
    try {
      await executeJob('cluster', runClusterDetectionJob);
    } catch (error) {
      console.error('Cluster job failed:', error.message);
    }
  });
};

const triggerJob = async (jobName) => {
  const map = {
    behavior: runBehaviorJob,
    trust: runTrustJob,
    cluster: runClusterDetectionJob,
  };

  return executeJob(jobName, map[jobName]);
};

const getJobStatus = () => jobState;

module.exports = {
  startScheduler,
  triggerJob,
  getJobStatus,
};
