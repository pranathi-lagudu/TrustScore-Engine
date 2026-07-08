import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const ScoreCard = ({ title, value, subtitle, colorClass = 'text-white', icon: Icon }) => {
  const target = Number(value || 0);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let frameId;
    let start;

    const step = (timestamp) => {
      if (!start) start = timestamp;
      const progress = Math.min(1, (timestamp - start) / 800);
      setDisplayValue(target * progress);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card interactive p-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className={`mt-2 text-3xl font-semibold ${colorClass}`}>{displayValue.toFixed(2)}</p>
          {subtitle ? <p className="mt-2 text-sm text-slate-500">{subtitle}</p> : null}
        </div>
        {Icon ? <Icon className={`text-2xl ${colorClass}`} /> : null}
      </div>
    </motion.div>
  );
};

export default ScoreCard;
