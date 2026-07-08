const getTrustMeta = (trustScore = 0) => {
  if (trustScore > 0.7) {
    return {
      label: 'Trusted',
      className: 'bg-green-500/15 text-green-400 ring-1 ring-green-500/30',
    };
  }
  if (trustScore >= 0.4) {
    return {
      label: 'Neutral',
      className: 'bg-yellow-400/15 text-yellow-300 ring-1 ring-yellow-400/30',
    };
  }
  return {
    label: 'Suspicious',
    className: 'bg-red-500/15 text-red-400 ring-1 ring-red-500/30',
  };
};

const TrustBadge = ({ trustScore, large = false }) => {
  const meta = getTrustMeta(Number(trustScore || 0));
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-3 py-1 font-medium',
        large ? 'text-sm' : 'text-xs',
        meta.className,
      ].join(' ')}
    >
      {meta.label} {Number(trustScore || 0).toFixed(2)}
    </span>
  );
};

export default TrustBadge;
