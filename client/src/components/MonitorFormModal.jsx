import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '../api/client.js';

const DEFAULT_FORM = {
  name: '',
  url: '',
  method: 'GET',
  expectedStatus: 200,
  timeoutMs: 5000,
  degradedThresholdMs: 1500,
  failureThreshold: 2,
};

export default function MonitorFormModal({ open, initialMonitor, onClose, onSave }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (open) {
      setError('');
      setFieldErrors({});
      setForm(
        initialMonitor
          ? {
              name: initialMonitor.name,
              url: initialMonitor.url,
              method: initialMonitor.method,
              expectedStatus: initialMonitor.expectedStatus,
              timeoutMs: initialMonitor.timeoutMs,
              degradedThresholdMs: initialMonitor.degradedThresholdMs,
              failureThreshold: initialMonitor.failureThreshold,
            }
          : DEFAULT_FORM
      );
    }
  }, [open, initialMonitor]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFieldErrors({});

    try {
      await onSave({
        ...form,
        expectedStatus: Number(form.expectedStatus),
        timeoutMs: Number(form.timeoutMs),
        degradedThresholdMs: Number(form.degradedThresholdMs),
        failureThreshold: Number(form.failureThreshold),
      });
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save monitor'));
      const details = err?.response?.data?.error?.details;
      if (Array.isArray(details)) {
        const mapped = {};
        for (const item of details) mapped[item.field] = item.message;
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-semibold text-slate-900">
            {initialMonitor ? 'Edit Monitor' : 'Add Monitor'}
          </h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Monitor Name</label>
            <input
              name="name"
              required
              value={form.name}
              onChange={handleChange}
              placeholder="Payments API"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Endpoint URL</label>
            <input
              name="url"
              required
              value={form.url}
              onChange={handleChange}
              placeholder="https://api.example.com/health"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            {fieldErrors.url && <p className="mt-1 text-xs text-red-600">{fieldErrors.url}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">HTTP Method</label>
              <select
                name="method"
                value={form.method}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="GET">GET</option>
                <option value="HEAD">HEAD</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Expected Status</label>
              <input
                type="number"
                name="expectedStatus"
                min={100}
                max={599}
                value={form.expectedStatus}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Timeout (ms)</label>
              <input
                type="number"
                name="timeoutMs"
                min={1000}
                max={15000}
                value={form.timeoutMs}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Degraded (ms)</label>
              <input
                type="number"
                name="degradedThresholdMs"
                min={200}
                max={10000}
                value={form.degradedThresholdMs}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Fail Threshold</label>
              <input
                type="number"
                name="failureThreshold"
                min={1}
                max={5}
                value={form.failureThreshold}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : initialMonitor ? 'Update Monitor' : 'Create Monitor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
