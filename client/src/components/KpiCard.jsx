export default function KpiCard({ label, value, sublabel, icon: Icon, danger = false }) {
  return (
    <div
      className={`rounded-xl border p-5 shadow-xs ${
        danger ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium uppercase tracking-wide ${danger ? 'text-red-700' : 'text-slate-500'}`}>
          {label}
        </span>
        {Icon && <Icon className={`h-4 w-4 ${danger ? 'text-red-600' : 'text-slate-400'}`} />}
      </div>
      <div className={`mt-2 text-2xl font-bold ${danger ? 'text-red-700' : 'text-slate-900'}`}>
        {value}
      </div>
      {sublabel && <div className="mt-1 text-xs text-slate-500">{sublabel}</div>}
    </div>
  );
}
