import { useState } from 'react';
import { FiActivity, FiCpu, FiGitBranch } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const jobs = [
  { key: 'behavior', title: 'Run Behavior Analysis', description: 'Refresh posting cadence and entropy metrics.', icon: FiActivity },
  { key: 'trust', title: 'Run Trust Score Update', description: 'Recompute suspicion and trust for every user.', icon: FiCpu },
  { key: 'cluster', title: 'Run Cluster Detection', description: 'Detect suspicious vote rings across the graph.', icon: FiGitBranch },
];

const JobRunner = ({ jobState = {}, onRefresh }) => {
  const [loading, setLoading] = useState('');

  const runJob = async (job) => {
    setLoading(job);
    try {
      await api.post('/admin/jobs/run', { job });
      toast.success('Job completed');
      onRefresh?.();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Job failed');
    } finally {
      setLoading('');
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {jobs.map((job) => {
        const Icon = job.icon;
        const state = jobState[job.key] || {};
        return (
          <div key={job.key} className="glass-card p-5">
            <div className="flex items-center justify-between">
              <Icon className="text-2xl text-indigo-300" />
              <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300">{state.status || 'idle'}</span>
            </div>
            <h3 className="mt-4 text-lg font-semibold">{job.title}</h3>
            <p className="mt-2 text-sm text-slate-400">{job.description}</p>
            <p className="mt-4 text-xs text-slate-500">Last run: {state.lastRun ? new Date(state.lastRun).toLocaleString() : 'Never'}</p>
            <button
              onClick={() => runJob(job.key)}
              disabled={loading === job.key}
              className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading === job.key ? 'Running...' : 'Run Now'}
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default JobRunner;
