import { Check, ChevronDown, ChevronUp, Copy, FlaskConical, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../api/client.js';

const MODES = [
  { id: 'healthy', label: 'Healthy 200', activeClass: 'bg-emerald-600 text-white border-emerald-600' },
  { id: 'slow', label: 'Slow 2000ms', activeClass: 'bg-amber-500 text-white border-amber-500' },
  { id: 'down', label: 'Down 500', activeClass: 'bg-red-600 text-white border-red-600' },
];

export default function SimulatorBar({ onAddSimulatorMonitor }) {
  const [expanded, setExpanded] = useState(true);
  const [sim, setSim] = useState({ mode: 'healthy', delayMs: 2000, targetUrl: '' });
  const [copied, setCopied] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    api
      .get('/simulator/mode')
      .then((res) => setSim(res.data.data))
      .catch(() => {});
  }, []);

  const switchMode = async (mode) => {
    setUpdating(true);
    try {
      const res = await api.post('/simulator/mode', { mode });
      setSim(res.data.data);
    } finally {
      setUpdating(false);
    }
  };

  const handleCopy = async () => {
    if (!sim.targetUrl) return;
    await navigator.clipboard.writeText(sim.targetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-900"
        >
          <FlaskConical className="h-4 w-4 text-indigo-600" />
          Built-In Failure Simulator
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              disabled={updating}
              onClick={() => switchMode(m.id)}
              className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                sim.mode === m.id
                  ? m.activeClass
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {expanded && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-indigo-200/60 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-900">
            <span className="font-medium">Target URL:</span>
            <code className="rounded bg-white px-2 py-1 font-mono text-indigo-700 border border-indigo-200">
              {sim.targetUrl || 'http://localhost:5000/api/simulator/target'}
            </code>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <button
            onClick={() => onAddSimulatorMonitor(sim.targetUrl)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Simulator Monitor
          </button>
        </div>
      )}
    </div>
  );
}
