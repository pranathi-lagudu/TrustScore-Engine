import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { differenceInDays, format } from 'date-fns';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import TrustBadge from '../components/TrustBadge';
import ScoreCard from '../components/ScoreCard';
import LoadingSkeleton from '../components/LoadingSkeleton';

const Profile = () => {
  const { user, refreshUser } = useAuth();
  const [behavior, setBehavior] = useState(null);
  const [history, setHistory] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        await refreshUser();
        const [behaviorResponse, historyResponse, postsResponse] = await Promise.all([
          api.get('/users/me/behavior'),
          api.get('/users/me/history'),
          api.get('/users/me/posts'),
        ]);
        setBehavior(behaviorResponse.data.data);
        setHistory(historyResponse.data.data);
        setPosts(postsResponse.data.data);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [refreshUser]);

  const historyData = useMemo(
    () =>
      history.map((item) => ({
        date: format(new Date(item.updated_at), 'MMM d'),
        score: Number(item.new_score),
      })),
    [history]
  );

  if (loading) {
    return <div className="mx-auto max-w-6xl p-6"><LoadingSkeleton rows={4} /></div>;
  }

  const ageDays = user?.created_at ? differenceInDays(new Date(), new Date(user.created_at)) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="glass-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-400">Profile</p>
              <h1 className="mt-2 text-3xl font-semibold">@{user?.username}</h1>
              <p className="mt-2 text-sm text-slate-400">Member for {ageDays} days</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <TrustBadge trustScore={user?.trust_score} large />
              <span className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">{user?.status}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <ScoreCard title="Trust Score" value={user?.trust_score} colorClass="text-green-400" />
          <ScoreCard title="Suspicion Score" value={user?.suspicion_score} colorClass="text-orange-400" />
          <ScoreCard title="Posts / Day" value={behavior?.posts_per_day} />
          <ScoreCard title="Burst Activity" value={behavior?.burst_activity_score} />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="glass-card p-6">
            <h2 className="text-xl font-semibold">Trust Score History</h2>
            <div className="mt-6 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historyData}>
                  <XAxis dataKey="date" stroke="#94a3b8" />
                  <YAxis domain={[0, 1]} stroke="#94a3b8" />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#22c55e" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="text-xl font-semibold">Behavior Metrics</h2>
            <div className="mt-5 space-y-4 text-sm">
              <div className="rounded-2xl border border-slate-800 p-4">
                <p className="text-slate-400">Interaction Entropy</p>
                <p className="mt-2 text-2xl font-semibold">{Number(behavior?.interaction_entropy || 0).toFixed(2)}</p>
                <p className="mt-1 text-slate-500">Higher = more human-like</p>
              </div>
              <div className="rounded-2xl border border-slate-800 p-4">
                <p className="text-slate-400">Average Post Interval</p>
                <p className="mt-2 text-2xl font-semibold">{Number((behavior?.avg_post_interval || 0) / 3600).toFixed(1)} hours</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 glass-card p-6">
          <h2 className="text-xl font-semibold">My Posts</h2>
          <div className="mt-4 space-y-3">
            {posts.length ? (
              posts.map((post) => (
                <div key={post.post_id} className="rounded-2xl border border-slate-800 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">Post #{post.post_id}</p>
                      <p className="text-sm text-slate-400">{post.topic_name || 'General'} • {format(new Date(post.created_at), 'PPpp')}</p>
                    </div>
                    <p className="text-sm text-indigo-300">Visibility {Number(post.visibility_score || 0).toFixed(2)}</p>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full bg-gradient-to-r from-indigo-500 to-green-400" style={{ width: `${Math.min(100, Number(post.visibility_score || 0) * 100)}%` }} />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">You have not posted yet.</p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Profile;
