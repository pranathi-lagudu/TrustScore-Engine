import { useEffect, useState } from 'react';
import api from '../../api/axios';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const ActivityLogs = () => {
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const response = await api.get('/admin/logs', { params: { page, type, start, end } });
      setPayload(response.data.data);
      setLoading(false);
    };
    load().catch(() => setLoading(false));
  }, [end, page, start, type]);

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  const badgeClass = {
    login: 'bg-blue-500/15 text-blue-300',
    post_create: 'bg-indigo-500/15 text-indigo-300',
    upvote: 'bg-green-500/15 text-green-300',
    downvote: 'bg-red-500/15 text-red-300',
    report: 'bg-orange-500/15 text-orange-300',
    view: 'bg-slate-700 text-slate-300',
  };

  return (
    <div className="glass-card p-6">
      <div className="flex flex-col gap-4 lg:flex-row">
        <select value={type} onChange={(event) => setType(event.target.value)} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2">
          <option value="">All actions</option>
          <option value="login">login</option>
          <option value="post_create">post_create</option>
          <option value="upvote">upvote</option>
          <option value="downvote">downvote</option>
          <option value="report">report</option>
          <option value="view">view</option>
        </select>
        <input type="date" value={start} onChange={(event) => setStart(event.target.value)} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2" />
        <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2" />
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400">
            <tr>
              <th className="pb-3">#</th>
              <th className="pb-3">Username</th>
              <th className="pb-3">Action</th>
              <th className="pb-3">Target ID</th>
              <th className="pb-3">Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {payload?.items?.map((row) => (
              <tr key={row.activity_id} className="border-t border-slate-800">
                <td className="py-4">{row.activity_id}</td>
                <td className="py-4">@{row.username || 'system'}</td>
                <td className="py-4">
                  <span className={`rounded-full px-3 py-1 text-xs ${badgeClass[row.action_type] || badgeClass.view}`}>{row.action_type}</span>
                </td>
                <td className="py-4">{row.target_id}</td>
                <td className="py-4">{new Date(row.timestamp).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex justify-between">
        <button disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-xl border border-slate-800 px-4 py-2 disabled:opacity-50">
          Previous
        </button>
        <button disabled={page >= (payload?.pagination?.pages || 1)} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-slate-800 px-4 py-2 disabled:opacity-50">
          Next
        </button>
      </div>
    </div>
  );
};

export default ActivityLogs;
