const LoadingSkeleton = ({ rows = 3 }) => (
  <div className="space-y-4">
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} className="glass-card animate-pulse p-5">
        <div className="h-4 w-1/3 rounded bg-slate-800" />
        <div className="mt-4 h-3 w-2/3 rounded bg-slate-800" />
        <div className="mt-6 h-10 rounded bg-slate-800" />
      </div>
    ))}
  </div>
);

export default LoadingSkeleton;
