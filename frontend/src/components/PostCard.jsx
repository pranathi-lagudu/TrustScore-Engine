import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { FiAlertTriangle, FiArrowDown, FiArrowUp, FiHash } from 'react-icons/fi';
import TrustBadge from './TrustBadge';

const PostCard = ({ post, onInteract, disabled }) => {
  const visibilityPercent = Math.min(100, Math.max(0, Number(post.visibility_score || 0) * 100));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      className="glass-card interactive overflow-hidden"
    >
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <p className="font-semibold text-white">@{post.username}</p>
              <TrustBadge trustScore={post.trust_score} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="rounded-full bg-slate-800 px-2 py-1">{post.topic_name || 'General'}</span>
              <span className="inline-flex items-center gap-1">
                <FiHash />
                Post #{post.post_id}
              </span>
              <span>{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Weighted Score</p>
            <p className="mt-1 text-lg font-semibold text-indigo-300">{Number(post.trust_weighted_score || 0).toFixed(2)}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            disabled={disabled}
            onClick={() => onInteract(post.post_id, 'upvote')}
            className="inline-flex items-center gap-2 rounded-xl bg-green-500/15 px-4 py-2 text-sm text-green-400 transition hover:bg-green-500/25 disabled:opacity-50"
          >
            <FiArrowUp />
            Upvote {post.upvotes}
          </button>
          <button
            disabled={disabled}
            onClick={() => onInteract(post.post_id, 'downvote')}
            className="inline-flex items-center gap-2 rounded-xl bg-red-500/15 px-4 py-2 text-sm text-red-400 transition hover:bg-red-500/25 disabled:opacity-50"
          >
            <FiArrowDown />
            Downvote {post.downvotes}
          </button>
          <button
            disabled={disabled}
            onClick={() => onInteract(post.post_id, 'report')}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500/15 px-4 py-2 text-sm text-orange-400 transition hover:bg-orange-500/25 disabled:opacity-50"
          >
            <FiAlertTriangle />
            Report {post.reports}
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full bg-slate-800">
        <div className="h-full rounded-r-full bg-gradient-to-r from-indigo-500 via-sky-400 to-green-400" style={{ width: `${visibilityPercent}%` }} />
      </div>
    </motion.div>
  );
};

export default PostCard;
