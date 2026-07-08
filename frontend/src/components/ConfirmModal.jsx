import { AnimatePresence, motion } from 'framer-motion';

const ConfirmModal = ({ open, title, message, onCancel, onConfirm, confirmLabel = 'Confirm' }) => (
  <AnimatePresence>
    {open ? (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="glass-card w-full max-w-md p-6"
        >
          <h3 className="text-xl font-semibold">{title}</h3>
          <p className="mt-3 text-sm text-slate-400">{message}</p>
          <div className="mt-6 flex justify-end gap-3">
            <button onClick={onCancel} className="rounded-xl border border-slate-700 px-4 py-2 text-sm">
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-400"
            >
              {confirmLabel}
            </button>
          </div>
        </motion.div>
      </motion.div>
    ) : null}
  </AnimatePresence>
);

export default ConfirmModal;
