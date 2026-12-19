import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function CustomDot({ cx, cy, payload }) {
  if (cx == null || cy == null) return null;
  if (!payload.isSuccess) {
    return <circle cx={cx} cy={cy} r={5} fill="#dc2626" stroke="#fff" strokeWidth={1.5} />;
  }
  return <circle cx={cx} cy={cy} r={3} fill="#4f46e5" />;
}

export default function LatencyChart({ logs, degradedThresholdMs }) {
  const data = [...logs]
    .reverse()
    .map((log) => ({
      time: new Date(log.checkedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      latencyMs: log.latencyMs,
      isSuccess: log.isSuccess,
      statusCode: log.statusCode,
      errorMessage: log.errorMessage,
    }));

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
        No check logs recorded yet. Click "Check Now" to record your first probe.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} minTickGap={24} />
          <YAxis unit="ms" tick={{ fontSize: 11, fill: '#64748b' }} width={64} />
          <Tooltip
            contentStyle={{ borderRadius: 8, borderColor: '#e2e8f0', fontSize: 12 }}
            formatter={(val, _name, item) => [
              `${val} ms (${item.payload.isSuccess ? `HTTP ${item.payload.statusCode}` : item.payload.errorMessage || 'Failed'})`,
              'Latency',
            ]}
          />
          {degradedThresholdMs && (
            <ReferenceLine
              y={degradedThresholdMs}
              stroke="#d97706"
              strokeDasharray="6 4"
              label={{
                value: `Degraded (${degradedThresholdMs}ms)`,
                position: 'insideTopRight',
                fill: '#b45309',
                fontSize: 11,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="latencyMs"
            stroke="#4f46e5"
            strokeWidth={2}
            dot={<CustomDot />}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
