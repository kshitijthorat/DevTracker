import { CircleHelp } from 'lucide-react';

export default function EmptyState({
  icon: Icon = CircleHelp,
  message,
  primaryAction,
  className = ''
}) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center gap-3 px-6 py-10 text-center ${className}`}
    >
      <Icon className="h-8 w-8 text-slate-400" aria-hidden="true" />
      <p className="max-w-md text-sm text-slate-600">{message}</p>
      {primaryAction && (
        <button
          type="button"
          onClick={primaryAction.onClick}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          {primaryAction.label}
        </button>
      )}
    </div>
  );
}
