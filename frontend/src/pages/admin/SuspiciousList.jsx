import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import ConfirmModal from '../../components/ConfirmModal';

const SuspiciousList = () => {
  const [rows, setRows] = useState([]);
  const [pendingId, setPendingId] = useState(null);

  const load = async () => {
    const response = await api.get('/admin/suspicious');
    setRows(response.data.data);
  };

  useEffect(() => {
    load().catch(() => toast.error('Unable to load suspicious users'));
  }, []);

  const clearUser = async () => {
    await api.delete(`/admin/suspicious/${pendingId}`);
    toast.success('User cleared');
    setPendingId(null);
    await load();
  };

  const severityClass = (severity) => {
    if (severity >= 4) return 'bg-red-500';
    if (severity >= 3) return 'bg-orange-500';
    return 'bg-yellow-400';
  };

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Suspicious Users</h1>
        <span className="rounded-full border border-slate-700 px-3 py-1 text-sm text-slate-300">{rows.length} flagged</span>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-left text-slate-400">
            <tr>
              <th className="pb-3">Username</th>
              <th className="pb-3">Reason</th>
              <th className="pb-3">Severity</th>
              <th className="pb-3">Detected At</th>
              <th className="pb-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.user_id} className="border-t border-slate-800">
                <td className="py-4">@{row.username}</td>
                <td className="py-4 text-slate-300">{row.reason}</td>
                <td className="py-4">
                  <span className="inline-flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${severityClass(row.severity)}`} />
                    {row.severity}
                  </span>
                </td>
                <td className="py-4">{new Date(row.detection_time).toLocaleString()}</td>
                <td className="py-4">
                  <button onClick={() => setPendingId(row.user_id)} className="rounded-xl border border-red-500/40 px-3 py-2 text-red-300">
                    Clear
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(pendingId)}
        title="Clear suspicious user?"
        message="This removes the user from the suspicious list until the engine flags them again."
        onCancel={() => setPendingId(null)}
        onConfirm={clearUser}
        confirmLabel="Clear"
      />
    </div>
  );
};

export default SuspiciousList;
