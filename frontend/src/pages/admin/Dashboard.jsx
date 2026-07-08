import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FiAlertTriangle, FiShield, FiUsers } from 'react-icons/fi';
import { LuNetwork } from 'react-icons/lu';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import ScoreCard from '../../components/ScoreCard';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import JobRunner from './JobRunner';

const Dashboard = () => {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    const response = await api.get('/admin/dashboard');
    setDashboard(response.data.data);
  };

  useEffect(() => {
    loadDashboard()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-6"><LoadingSkeleton rows={3} /></div>;
  }

  const distribution = dashboard?.distribution || {};
  const chartData = [
    { band: '0-0.2', count: Number(distribution.band_0_02 || 0), fill: '#ef4444' },
    { band: '0.2-0.4', count: Number(distribution.band_02_04 || 0), fill: '#f97316' },
    { band: '0.4-0.6', count: Number(distribution.band_04_06 || 0), fill: '#facc15' },
    { band: '0.6-0.8', count: Number(distribution.band_06_08 || 0), fill: '#84cc16' },
    { band: '0.8-1.0', count: Number(distribution.band_08_10 || 0), fill: '#22c55e' },
  ];

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
        <p className="text-sm text-slate-400">Welcome back</p>
        <h1 className="mt-2 text-3xl font-semibold">Admin console for @{user?.username}</h1>
      </motion.div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ScoreCard title="Total Users" value={dashboard?.totals?.total_users} icon={FiUsers} colorClass="text-indigo-300" />
        <ScoreCard title="Avg Trust Score" value={dashboard?.totals?.avg_trust_score} icon={FiShield} colorClass="text-green-400" />
        <ScoreCard title="Suspicious Users" value={dashboard?.totals?.total_suspicious_users} icon={FiAlertTriangle} colorClass="text-orange-400" />
        <ScoreCard title="Active Clusters" value={dashboard?.totals?.total_clusters} icon={LuNetwork} colorClass="text-red-400" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="glass-card p-6">
          <h2 className="text-xl font-semibold">Trust Score Distribution</h2>
          <div className="mt-6 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="band" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-xl font-semibold">Recent Activity</h2>
          <div className="mt-5 space-y-3">
            {dashboard?.recentActivity?.map((item) => (
              <div key={item.activity_id} className="rounded-2xl border border-slate-800 p-4">
                <p className="font-medium">@{item.username || 'system'}</p>
                <p className="mt-1 text-sm text-slate-400">{item.action_type} on #{item.target_id}</p>
                <p className="mt-2 text-xs text-slate-500">{new Date(item.timestamp).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <h2 className="text-xl font-semibold">Manual Job Runner</h2>
        <div className="mt-6">
          <JobRunner jobState={dashboard?.jobs} onRefresh={loadDashboard} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
