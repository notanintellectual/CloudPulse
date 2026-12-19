const STYLES = {
  UP: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  DEGRADED: 'bg-amber-100 text-amber-800 border-amber-200',
  DOWN: 'bg-red-100 text-red-800 border-red-200',
  PENDING: 'bg-slate-100 text-slate-600 border-slate-200',
  OPEN: 'bg-red-100 text-red-800 border-red-200',
  ACKNOWLEDGED: 'bg-amber-100 text-amber-800 border-amber-200',
  RESOLVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const DOTS = {
  UP: 'bg-emerald-500',
  DEGRADED: 'bg-amber-500',
  DOWN: 'bg-red-500',
  PENDING: 'bg-slate-400',
  OPEN: 'bg-red-500',
  ACKNOWLEDGED: 'bg-amber-500',
  RESOLVED: 'bg-emerald-500',
};

export default function StatusBadge({ status }) {
  const normalized = status || 'PENDING';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        STYLES[normalized] || STYLES.PENDING
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[normalized] || DOTS.PENDING}`} />
      {normalized}
    </span>
  );
}
