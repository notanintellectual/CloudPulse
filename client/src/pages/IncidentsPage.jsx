import { CheckCircle2, Eye } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import usePolling from '../hooks/usePolling.js';

const TABS = ['ALL', 'OPEN', 'ACKNOWLEDGED', 'RESOLVED'];

function formatDuration(seconds) {
  if (seconds == null) return '—';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export default function IncidentsPage() {
  const [filter, setFilter] = useState('ALL');
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});
  const [now, setNow] = useState(Date.now());
  const [updatingId, setUpdatingId] = useState(null);

  const fetchIncidents = useCallback(async () => {
    try {
      const qs = filter === 'ALL' ? '' : `?status=${filter}`;
      const res = await api.get(`/incidents${qs}`);
      setIncidents(res.data.data);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load incidents'));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    void fetchIncidents();
  }, [fetchIncidents]);

  usePolling(fetchIncidents, 15000, true);

  // Live duration ticker for open/acknowledged incidents
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const updateIncident = async (incidentId, payload) => {
    setUpdatingId(incidentId);
    try {
      await api.patch(`/incidents/${incidentId}`, payload);
      await fetchIncidents();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update incident'));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Incident Triage</h1>
        <p className="text-sm text-slate-500">
          Track outages from breach to recovery with post-mortem notes.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === tab
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading incidents...</div>
      ) : incidents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
          No incidents found for the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {incidents.map((incident) => {
            const isResolved = incident.status === 'RESOLVED';
            const liveSeconds = isResolved
              ? incident.durationSeconds
              : Math.max(0, Math.round((now - new Date(incident.startedAt).getTime()) / 1000));
            const draftNote = notes[incident._id] ?? incident.resolutionNote ?? '';

            return (
              <div key={incident._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <StatusBadge status={incident.status} />
                      {incident.monitorId ? (
                        <Link
                          to={`/monitors/${incident.monitorId._id}`}
                          className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {incident.monitorId.name}
                        </Link>
                      ) : (
                        <span className="text-base font-semibold text-slate-700">Deleted Monitor</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-red-700">{incident.triggerError}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Started {new Date(incident.startedAt).toLocaleString()}
                      {incident.acknowledgedAt &&
                        ` · Acknowledged ${new Date(incident.acknowledgedAt).toLocaleString()}`}
                      {incident.resolvedAt &&
                        ` · Resolved ${new Date(incident.resolvedAt).toLocaleString()}`}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wide text-slate-500">Duration</div>
                    <div className={`font-mono text-lg font-bold ${isResolved ? 'text-slate-800' : 'text-red-600'}`}>
                      {formatDuration(liveSeconds)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
                  <div className="min-w-[240px] flex-1">
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Post-Mortem / Resolution Note
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={draftNote}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [incident._id]: e.target.value }))
                      }
                      placeholder="Root cause and mitigation notes..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {incident.status === 'OPEN' && (
                      <button
                        disabled={updatingId === incident._id}
                        onClick={() =>
                          updateIncident(incident._id, {
                            status: 'ACKNOWLEDGED',
                            resolutionNote: draftNote,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Acknowledge
                      </button>
                    )}

                    {!isResolved ? (
                      <button
                        disabled={updatingId === incident._id}
                        onClick={() =>
                          updateIncident(incident._id, {
                            status: 'RESOLVED',
                            resolutionNote: draftNote,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolve
                      </button>
                    ) : (
                      <button
                        disabled={updatingId === incident._id}
                        onClick={() =>
                          updateIncident(incident._id, { resolutionNote: draftNote })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        Save Note
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
