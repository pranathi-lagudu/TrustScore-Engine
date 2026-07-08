import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import ConfirmModal from '../../components/ConfirmModal';

const ClusterList = () => {
  const [clusters, setClusters] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [pendingId, setPendingId] = useState(null);

  const load = async () => {
    const response = await api.get('/admin/clusters');
    setClusters(response.data.data);
  };

  useEffect(() => {
    load().catch(() => toast.error('Unable to load clusters'));
  }, []);

  const deleteCluster = async () => {
    await api.delete(`/admin/clusters/${pendingId}`);
    toast.success('Cluster deleted');
    setPendingId(null);
    await load();
  };

  return (
    <div className="space-y-4">
      {clusters.map((cluster) => (
        <motion.div key={cluster.cluster_id} layout className="glass-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Cluster #{cluster.cluster_id}</h2>
              <p className="mt-1 text-sm text-slate-400">{cluster.cluster_type} • {cluster.member_count} members • {new Date(cluster.detected_at).toLocaleString()}</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setExpanded(expanded === cluster.cluster_id ? null : cluster.cluster_id)} className="rounded-xl border border-slate-800 px-4 py-2">
                {expanded === cluster.cluster_id ? 'Collapse' : 'Expand'}
              </button>
              <button onClick={() => setPendingId(cluster.cluster_id)} className="rounded-xl border border-red-500/40 px-4 py-2 text-red-300">
                Delete
              </button>
            </div>
          </div>

          <AnimatePresence>
            {expanded === cluster.cluster_id ? (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="mt-5 overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="text-left text-slate-400">
                      <tr>
                        <th className="pb-3">Username</th>
                        <th className="pb-3">Suspicion Score</th>
                        <th className="pb-3">Trust Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cluster.members.map((member) => (
                        <tr key={member.user_id} className="border-t border-slate-800">
                          <td className="py-4">@{member.username}</td>
                          <td className="py-4">{member.suspicion_score}</td>
                          <td className="py-4">{Number(member.trust_score).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>
      ))}

      <ConfirmModal
        open={Boolean(pendingId)}
        title="Delete cluster?"
        message="This removes the cluster and all of its member links."
        onCancel={() => setPendingId(null)}
        onConfirm={deleteCluster}
        confirmLabel="Delete"
      />
    </div>
  );
};

export default ClusterList;
