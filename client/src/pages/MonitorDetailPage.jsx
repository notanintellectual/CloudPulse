import { Activity, AlertTriangle, ArrowLeft, Clock, Gauge, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/client.js';
import KpiCard from '../components/KpiCard.jsx';
import LatencyChart from '../components/LatencyChart.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import usePolling from '../hooks/usePolling.js';

export default function MonitorDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const fetchDetail = useCallback(async () => {
    try {
      const res = await api.get(`/monitors/${id}?limit=50`);
      setData(res.data.data);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load monitor details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchDetail();
  }, [fetchDetail]);

  usePolling(fetchDetail, 15000, true);

  const handleCheckNow = async () => {
    setChecking(true);
    try {
      await api.post(`/monitors/${id}/check`);
      await fetchDetail();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Probe failed'));
    } finally {
      setChecking(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading monitor telemetry...</div>;
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      </div>
    );
  }

  const { monitor, stats24h, stats7d, recentLogs, activeIncident } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{monitor.name}</h1>
            <StatusBadge status={monitor.status} />
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500">
            {monitor.method} {monitor.url} · Expect HTTP {monitor.expectedStatus} · Timeout {monitor.timeoutMs}ms · Fail threshold {monitor.failureThreshold}
          </p>
        </div>

        <button
          onClick={handleCheckNow}
          disabled={checking}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Probing...' : 'Check Now'}
        </button>
      </div>

      {activeIncident && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            <span>
              <strong>Active {activeIncident.status} Incident:</strong> {activeIncident.triggerError}
            </span>
          </div>
          <Link to="/incidents" className="text-xs font-semibold text-red-700 underline hover:text-red-900">
            Triage in Incidents →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="24h Uptime"
          value={stats24h.uptimePercent !== null ? `${stats24h.uptimePercent}%` : '—'}
          sublabel={`${stats24h.totalChecks} checks`}
          icon={Activity}
        />
        <KpiCard
          label="7d Uptime"
          value={stats7d.uptimePercent !== null ? `${stats7d.uptimePercent}%` : '—'}
          sublabel={`${stats7d.totalChecks} checks`}
          icon={Activity}
        />
        <KpiCard
          label="Avg Latency (24h)"
          value={stats24h.avgLatencyMs !== null ? `${stats24h.avgLatencyMs} ms` : '—'}
          icon={Clock}
        />
        <KpiCard
          label="Max Latency (24h)"
          value={stats24h.maxLatencyMs !== null ? `${stats24h.maxLatencyMs} ms` : '—'}
          icon={Gauge}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Response Latency (Last 50 Checks)</h2>
          <span className="text-xs text-slate-500">Red dots indicate failed probes</span>
        </div>
        <LatencyChart logs={recentLogs} degradedThresholdMs={monitor.degradedThresholdMs} />
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-base font-semibold text-slate-900">Recent Check Logs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Status Code</th>
                <th className="px-4 py-2.5">Latency</th>
                <th className="px-4 py-2.5">Result</th>
                <th className="px-5 py-2.5">Error Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    No checks logged yet.
                  </td>
                </tr>
              ) : (
                recentLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-2.5 text-xs text-slate-600">
                      {new Date(log.checkedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-800">
                      {log.statusCode ?? 'TIMEOUT/ERR'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{log.latencyMs} ms</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          log.isSuccess ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {log.isSuccess ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-xs text-slate-500">{log.errorMessage || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
