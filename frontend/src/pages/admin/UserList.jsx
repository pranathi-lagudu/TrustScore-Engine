import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import TrustBadge from '../../components/TrustBadge';

const UserList = () => {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('created_at');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const response = await api.get('/admin/users', { params: { search, sort, order, page } });
      setPayload(response.data.data);
      setLoading(false);
    };

    load().catch(() => setLoading(false));
  }, [order, page, search, sort]);

  const users = useMemo(() => payload?.items || [], [payload]);

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  return (
    <div className="glass-card p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <input
          value={search}
          onChange={(event) => {
            setPage(1);
            setSearch(event.target.value);
          }}
          placeholder="Search username"
          className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 outline-none"
        />
        <div className="flex gap-3">
          <select value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2">
            <option value="created_at">Joined</option>
            <option value="username">Username</option>
            <option value="trust_score">Trust</option>
            <option value="suspicion_score">Suspicion</option>
            <option value="burst_activity_score">Burst</option>
          </select>
          <button onClick={() => setOrder(order === 'asc' ? 'desc' : 'asc')} className="rounded-xl border border-slate-800 px-4 py-2">
            {order.toUpperCase()}
          </button>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400">
            <tr>
              <th className="pb-3">Username</th>
              <th className="pb-3">Trust Score</th>
              <th className="pb-3">Suspicion</th>
              <th className="pb-3">Status</th>
              <th className="pb-3">Burst Score</th>
              <th className="pb-3">Joined</th>
              <th className="pb-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((item) => (
              <tr key={item.user_id} className="border-t border-slate-800">
                <td className="py-4">@{item.username}</td>
                <td className="py-4"><TrustBadge trustScore={item.trust_score} /></td>
                <td className="py-4 text-orange-300">{Number(item.suspicion_score).toFixed(2)}</td>
                <td className="py-4"><span className="rounded-full border border-slate-700 px-3 py-1 text-xs">{item.status}</span></td>
                <td className="py-4">{Number(item.burst_activity_score || 0).toFixed(2)}</td>
                <td className="py-4">{new Date(item.created_at).toLocaleDateString()}</td>
                <td className="py-4">
                  <Link to={`/admin/users/${item.user_id}`} className="rounded-xl bg-indigo-600 px-3 py-2 text-white">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Page {payload?.pagination?.page} of {payload?.pagination?.pages || 1}
        </p>
        <div className="flex gap-3">
          <button disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-slate-800 px-4 py-2 disabled:opacity-50">
            Previous
          </button>
          <button
            disabled={page >= (payload?.pagination?.pages || 1)}
            onClick={() => setPage((value) => value + 1)}
            className="rounded-xl border border-slate-800 px-4 py-2 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserList;
