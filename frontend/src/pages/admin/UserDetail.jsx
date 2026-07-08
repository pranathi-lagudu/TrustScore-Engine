import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import TrustBadge from '../../components/TrustBadge';
import ScoreCard from '../../components/ScoreCard';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const UserDetail = () => {
  const { id } = useParams();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [overrideTrust, setOverrideTrust] = useState('');
  const [overrideSuspicion, setOverrideSuspicion] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadUser = async () => {
    const response = await api.get(`/admin/users/${id}`);
    setPayload(response.data.data);
  };

  useEffect(() => {
    loadUser()
      .catch(() => toast.error('Unable to load user'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  const { user, posts, history, suspicious } = payload;

  const updateStatus = async (status) => {
    await api.put(`/admin/users/${id}/status`, { status });
    toast.success(`Status updated to ${status}`);
    await loadUser();
  };

  const updateTrust = async () => {
    await api.put(`/admin/users/${id}/trust`, { trust_score: Number(overrideTrust) });
    toast.success('Trust score updated');
    await loadUser();
  };

  const updateSuspicion = async () => {
    await api.put(`/admin/users/${id}/suspicion`, { suspicion_score: Number(overrideSuspicion) });
    toast.success('Suspicion score updated');
    await loadUser();
  };

  const removeSuspicious = async () => {
    await api.delete(`/admin/suspicious/${id}`);
    toast.success('Removed from suspicious list');
    setConfirmOpen(false);
    await loadUser();
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/users" className="inline-flex rounded-xl border border-slate-800 px-4 py-2 text-sm text-slate-300">
        Back to users
      </Link>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <div className="glass-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-semibold">@{user.username}</h1>
                <p className="mt-2 text-sm text-slate-400">Joined {new Date(user.created_at).toLocaleDateString()}</p>
              </div>
              <div className="flex gap-3">
                <span className="rounded-full border border-slate-700 px-3 py-1 text-sm">{user.status}</span>
                <TrustBadge trustScore={user.trust_score} large />
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ScoreCard title="Trust Score" value={user.trust_score} colorClass="text-green-400" />
            <ScoreCard title="Suspicion Score" value={user.suspicion_score} colorClass="text-orange-400" />
            <ScoreCard title="Burst Activity" value={user.burst_activity_score} />
            <ScoreCard title="Interaction Entropy" value={user.interaction_entropy} />
          </div>

          <div className="glass-card p-6">
            <h2 className="text-xl font-semibold">Behavior Details</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 p-4">
                <p className="text-sm text-slate-400">Posts / Day</p>
                <p className="mt-2 text-2xl font-semibold">{Number(user.posts_per_day || 0).toFixed(2)}</p>
              </div>
              <div className="rounded-2xl border border-slate-800 p-4">
                <p className="text-sm text-slate-400">Average Post Interval</p>
                <p className="mt-2 text-2xl font-semibold">{Number((user.avg_post_interval || 0) / 3600).toFixed(2)}h</p>
              </div>
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="text-xl font-semibold">Trust History</h2>
            <div className="mt-6 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history.map((item) => ({ date: new Date(item.updated_at).toLocaleDateString(), score: Number(item.new_score) }))}>
                  <XAxis dataKey="date" stroke="#94a3b8" />
                  <YAxis domain={[0, 1]} stroke="#94a3b8" />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#22c55e" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="text-xl font-semibold">User Posts</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-left text-slate-400">
                  <tr>
                    <th className="pb-3">Post ID</th>
                    <th className="pb-3">Visibility</th>
                    <th className="pb-3">Vote Summary</th>
                    <th className="pb-3">Created At</th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((post) => (
                    <tr key={post.post_id} className="border-t border-slate-800">
                      <td className="py-4">#{post.post_id}</td>
                      <td className="py-4">{Number(post.visibility_score).toFixed(2)}</td>
                      <td className="py-4">
                        {post.upvotes}/{post.downvotes}/{post.reports}
                      </td>
                      <td className="py-4">{new Date(post.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="glass-card h-fit p-6">
          <h2 className="text-xl font-semibold">Admin Action Panel</h2>
          <div className="mt-5 space-y-6">
            <div>
              <p className="text-sm text-slate-400">Status Controls</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['active', 'suspended', 'banned'].map((status) => (
                  <button
                    key={status}
                    onClick={() => updateStatus(status)}
                    className={`rounded-xl px-4 py-2 text-sm ${user.status === status ? 'bg-indigo-600 text-white' : 'border border-slate-800 text-slate-300'}`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm text-slate-400">Override Trust Score</p>
              <div className="mt-3 flex gap-2">
                <input type="number" min="0" max="1" step="0.01" value={overrideTrust} onChange={(event) => setOverrideTrust(event.target.value)} className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2" />
                <button onClick={updateTrust} className="rounded-xl bg-indigo-600 px-4 py-2 text-white">Save</button>
              </div>
            </div>

            <div>
              <p className="text-sm text-slate-400">Override Suspicion Score</p>
              <div className="mt-3 flex gap-2">
                <input type="number" min="0" max="1" step="0.01" value={overrideSuspicion} onChange={(event) => setOverrideSuspicion(event.target.value)} className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-2" />
                <button onClick={updateSuspicion} className="rounded-xl bg-indigo-600 px-4 py-2 text-white">Save</button>
              </div>
            </div>

            <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4">
              <p className="font-medium text-red-300">Danger Zone</p>
              <p className="mt-2 text-sm text-slate-400">
                {suspicious ? 'This user is currently flagged.' : 'This user is not on the suspicious list.'}
              </p>
              <button onClick={() => setConfirmOpen(true)} className="mt-4 rounded-xl border border-red-500/40 px-4 py-2 text-sm text-red-300">
                Remove from Suspicious List
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Remove user from suspicious list?"
        message="This clears the manual or automatic suspicious record for this user."
        onCancel={() => setConfirmOpen(false)}
        onConfirm={removeSuspicious}
        confirmLabel="Remove"
      />
    </div>
  );
};

export default UserDetail;
