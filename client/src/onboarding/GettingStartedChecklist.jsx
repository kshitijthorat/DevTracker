import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import api, { parseApiError } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import checklists from './checklists';

function readProgress(storageKey) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) || '[]');
    return {
      completed: Array.isArray(saved) ? saved : [],
      error: ''
    };
  } catch {
    return {
      completed: [],
      error: 'Saved checklist progress could not be read from this browser.'
    };
  }
}

export default function GettingStartedChecklist({ role, data, loading = false }) {
  const { user, updateUser } = useAuth();
  const items = checklists[role] || [];
  const storageKey = `devtrack-checklist:${user?._id || 'anonymous'}:${role}`;
  const [progress, setProgress] = useState(() => readProgress(storageKey));
  const [isDismissing, setIsDismissing] = useState(false);
  const [error, setError] = useState('');

  if (
    loading ||
    !items.length ||
    user?.onboarding?.checklistDismissed ||
    progress.completed.length >= items.length &&
      items.every((item) => item.detect?.(data) || progress.completed.includes(item.id))
  ) {
    return null;
  }

  const completedIds = new Set(
    items
      .filter((item) => item.detect?.(data) || progress.completed.includes(item.id))
      .map((item) => item.id)
  );
  const completedCount = completedIds.size;

  function toggleItem(itemId) {
    const nextCompleted = progress.completed.includes(itemId)
      ? progress.completed.filter((id) => id !== itemId)
      : [...progress.completed, itemId];
    setProgress({ completed: nextCompleted, error: '' });
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextCompleted));
    } catch {
      setProgress({
        completed: nextCompleted,
        error: 'Checklist progress could not be saved in this browser.'
      });
    }
  }

  async function dismissChecklist() {
    if (isDismissing) return;
    setError('');
    setIsDismissing(true);
    try {
      const response = await api.patch('/users/me/onboarding', {
        checklistDismissed: true
      });
      updateUser(response.data.user);
    } catch (requestError) {
      setError(parseApiError(requestError, 'Could not dismiss the checklist.').message);
    } finally {
      setIsDismissing(false);
    }
  }

  return (
    <section
      aria-labelledby="getting-started-title"
      className="mb-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="getting-started-title" className="text-base font-semibold text-slate-900">
            Getting started
          </h2>
          <p className="mt-1 text-xs text-slate-600" aria-live="polite">
            {completedCount} of {items.length} complete
          </p>
        </div>
        <button
          type="button"
          onClick={dismissChecklist}
          disabled={isDismissing}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Dismiss
        </button>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-white"
        role="progressbar"
        aria-label="Getting started checklist progress"
        aria-valuemin={0}
        aria-valuemax={items.length}
        aria-valuenow={completedCount}
      >
        <div
          className="h-full rounded-full bg-indigo-600 transition-[width] motion-reduce:transition-none"
          style={{ width: `${(completedCount / items.length) * 100}%` }}
        />
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const isComplete = completedIds.has(item.id);
          const isDetected = Boolean(item.detect?.(data));
          return (
            <li key={item.id}>
              <label className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-700 hover:bg-white/70">
                <input
                  type="checkbox"
                  checked={isComplete}
                  disabled={isDetected}
                  onChange={() => toggleItem(item.id)}
                  aria-label={`Mark complete: ${item.label}`}
                  className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-70"
                />
                <span className={isComplete ? 'text-slate-500' : ''}>{item.label}</span>
                {isDetected && (
                  <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                )}
              </label>
            </li>
          );
        })}
      </ul>
      {(error || progress.error) && (
        <p role="alert" className="mt-2 text-xs text-rose-700">
          {error || progress.error}
        </p>
      )}
    </section>
  );
}
