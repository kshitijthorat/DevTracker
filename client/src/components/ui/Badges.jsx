import InfoTip from '../../onboarding/InfoTip';

const ROLE_STYLES = {
  admin: 'bg-purple-100 text-purple-800 border-purple-200',
  manager: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  developer: 'bg-sky-100 text-sky-800 border-sky-200',
  client: 'bg-amber-100 text-amber-800 border-amber-200'
};

const STATUS_STYLES = {
  // Project statuses
  planning: 'bg-slate-100 text-slate-700 border-slate-200',
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  on_hold: 'bg-amber-100 text-amber-800 border-amber-200',
  completed: 'bg-blue-100 text-blue-800 border-blue-200',
  cancelled: 'bg-rose-100 text-rose-800 border-rose-200',
  // Task statuses
  todo: 'bg-slate-100 text-slate-700 border-slate-200',
  in_progress: 'bg-blue-100 text-blue-800 border-blue-200',
  in_review: 'bg-violet-100 text-violet-800 border-violet-200',
  done: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  // Bug statuses
  open: 'bg-rose-100 text-rose-800 border-rose-200',
  resolved: 'bg-teal-100 text-teal-800 border-teal-200',
  closed: 'bg-slate-200 text-slate-700 border-slate-300',
  reopened: 'bg-orange-100 text-orange-800 border-orange-200',
  // Review statuses
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  changes_requested: 'bg-orange-100 text-orange-800 border-orange-200',
  approved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  // Release statuses
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  ready_for_review: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  released: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  blocked: 'bg-rose-100 text-rose-800 border-rose-200'
};

const PRIORITY_STYLES = {
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-sky-100 text-sky-800 border-sky-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  critical: 'bg-rose-100 text-rose-800 border-rose-200'
};

function formatLabel(value) {
  if (!value) return 'Unknown';
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function Pill({ value, styleMap, label, className = '' }) {
  const key = String(value || '').toLowerCase();
  const colors = styleMap[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${colors} ${className}`}
    >
      {label || formatLabel(value)}
    </span>
  );
}
export function RoleBadge({ role, className = '' }) {
  return <Pill value={role} styleMap={ROLE_STYLES} className={className} />;
}

export function StatusBadge({ status, className = '' }) {
  return <Pill value={status} styleMap={STATUS_STYLES} className={className} />;
}

export function PriorityBadge({ priority, severity, className = '' }) {
  const value = priority ?? severity;
  return <Pill value={value} styleMap={PRIORITY_STYLES} className={className} />;
}

export function BlockedBadge({ reason }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        title={reason || 'Task is blocked'}
        className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800 border border-rose-200"
      >
        Blocked
      </span>
      <InfoTip termId="Blocked" />
    </span>
  );
}
export function StalledBadge({ hours }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        title={`${hours || 0}h since status changed`}
        className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200"
      >
        Stalled &gt;48h
      </span>
      <InfoTip termId="Stalled" />
    </span>
  );
}
