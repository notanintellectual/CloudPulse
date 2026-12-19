import {
  Activity,
  AlertTriangle,
  Clock,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Server,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/client.js';
import KpiCard from '../components/KpiCard.jsx';
import MonitorFormModal from '../components/MonitorFormModal.jsx';
import SimulatorBar from '../components/SimulatorBar.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import usePolling from '../hooks/usePolling.js';

function formatRelative(dateStr) {
  if (!dateStr) return 'Never';
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}

export default function DashboardPage() {
  const [monitors, setMonitors] = useState([]);
  const [summary, setSummary] = useState({
    totalMonitors: 0,
    activeIncidents: 0,
    overallUptimePercent: null,
    avgLatencyMs: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMonitor, setEditingMonitor] = useState(null);
  const [checkingId, setCheckingId] = useState(null);

  const fetchMonitors = useCallback(async () => {
    try {
      const res = await api.get('/monitors');
      setMonitors(res.data.data);
      if (res.data.meta?.summary) {
        setSummary(res.data.meta.summary);
      }
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load monitors'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchMonitors();
  }, [fetchMonitors]);

  usePolling(fetchMonitors, 15000, true);

  const handleSaveMonitor = async (payload) => {
    if (editingMonitor) {
      await api.patch(`/monitors/${editingMonitor._id}`, payload);
    } else {
      await api.post('/monitors', payload);
    }
    await fetchMonitors();
  };

  const handleAddSimulatorMonitor = async (targetUrl) => {
    try {
      await api.post('/monitors', {
        name: 'Failure Simulator Target',
        url: targetUrl || 'http://localhost:5000/api/simulator/target',
        method: 'GET',
        expectedStatus: 200,
        timeoutMs: 5000,
        degradedThresholdMs: 1500,
        failureThreshold: 2,
      });
      await fetchMonitors();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not add simulator monitor'));
    }
  };

  const handleCheckNow = async (id) => {
    setCheckingId(id);
    try {
      await api.post(`/monitors/${id}/check`);
      await fetchMonitors();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Manual check failed'));
    } finally {
      setCheckingId(null);
    }
  };

  const handleToggleActive = async (monitor) => {
    try {
      await api.patch(`/monitors/${monitor._id}`, { isActive: !monitor.isActive });
      await fetchMonitors();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update monitor state'));
    }
  };

  const handleDelete = async (monitor) => {
    if (!window.confirm(`Delete "${monitor.name}" and all its logs/incidents?`)) return;
    try {
      await api.delete(`/monitors/${monitor._id}`);
      await fetchMonitors();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete monitor'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Service Overview</h1>
          <p className="text-sm text-slate-500">Auto-refreshes every 15 seconds while this tab is active.</p>
        </div>
        <button
          onClick={() => {
            setEditingMonitor(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Monitor
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Monitors" value={summary.totalMonitors} icon={Server} />
        <KpiCard
          label="Active Incidents"
          value={summary.activeIncidents}
          icon={AlertTriangle}
          danger={summary.activeIncidents > 0}
          sublabel={summary.activeIncidents > 0 ? 'Attention required' : 'All systems nominal'}
        />
        <KpiCard
          label="24h Uptime"
          value={summary.overallUptimePercent !== null ? `${summary.overallUptimePercent}%` : '—'}
          icon={Activity}
        />
        <KpiCard
          label="Avg Latency (24h)"
          value={summary.avgLatencyMs !== null ? `${summary.avgLatencyMs} ms` : '—'}
          icon={Clock}
        />
      </div>

      <SimulatorBar onAddSimulatorMonitor={handleAddSimulatorMonitor} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Monitor</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">24h Uptime</th>
                <th className="px-4 py-3">Last Latency</th>
                <th className="px-4 py-3">Last Checked</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    Loading monitors...
                  </td>
                </tr>
              ) : monitors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    No monitors configured yet. Click <strong>Add Simulator Monitor</strong> above or <strong>Add Monitor</strong> to get started.
                  </td>
                </tr>
              ) : (
                monitors.map((monitor) => (
                  <tr key={monitor._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/monitors/${monitor._id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {monitor.name}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span className="max-w-xs truncate font-mono">{monitor.url}</span>
                        {!monitor.isActive && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                            Paused
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={monitor.status} />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-700">
                      {monitor.uptimePercent !== null && monitor.uptimePercent !== undefined
                        ? `${monitor.uptimePercent}%`
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {monitor.lastLatencyMs !== null ? `${monitor.lastLatencyMs} ms` : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-slate-500">
                      {formatRelative(monitor.lastCheckedAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleCheckNow(monitor._id)}
                          disabled={checkingId === monitor._id}
                          title="Check Now"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${checkingId === monitor._id ? 'animate-spin' : ''}`}
                          />
                          Check Now
                        </button>
                        <button
                          onClick={() => handleToggleActive(monitor)}
                          title={monitor.isActive ? 'Pause' : 'Resume'}
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          {monitor.isActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          onClick={() => {
                            setEditingMonitor(monitor);
                            setModalOpen(true);
                          }}
                          title="Edit"
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(monitor)}
                          title="Delete"
                          className="rounded-md border border-slate-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <MonitorFormModal
        open={modalOpen}
        initialMonitor={editingMonitor}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveMonitor}
      />
    </div>
  );
}
