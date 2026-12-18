import InfoTip from '../../onboarding/InfoTip';

const ROLE_STYLES = {
  admin: 'bg-purple-500/10 text-purple-700 border-transparent',
  manager: 'bg-[#0071E3]/10 text-[#0071E3] border-transparent',
  developer: 'bg-sky-500/10 text-sky-700 border-transparent',
  client: 'bg-amber-500/10 text-amber-700 border-transparent'
};

const STATUS_STYLES = {
  // Project statuses
  planning: 'bg-black/[0.05] text-[#6E6E73] border-transparent',
  active: 'bg-emerald-500/10 text-emerald-700 border-transparent',
  on_hold: 'bg-amber-500/10 text-amber-700 border-transparent',
  completed: 'bg-[#0071E3]/10 text-[#0071E3] border-transparent',
  cancelled: 'bg-red-500/10 text-red-700 border-transparent',
  // Task statuses
  todo: 'bg-black/[0.05] text-[#6E6E73] border-transparent',
  in_progress: 'bg-[#0071E3]/10 text-[#0071E3] border-transparent',
  in_review: 'bg-violet-500/10 text-violet-700 border-transparent',
  done: 'bg-emerald-500/10 text-emerald-700 border-transparent',
  // Bug statuses
  open: 'bg-red-500/10 text-red-700 border-transparent',
  resolved: 'bg-teal-500/10 text-teal-700 border-transparent',
  closed: 'bg-black/[0.05] text-[#6E6E73] border-transparent',
  reopened: 'bg-orange-500/10 text-orange-700 border-transparent',
  // Review statuses
  pending: 'bg-amber-500/10 text-amber-700 border-transparent',
  changes_requested: 'bg-orange-500/10 text-orange-700 border-transparent',
  approved: 'bg-emerald-500/10 text-emerald-700 border-transparent',
  // Release statuses
  draft: 'bg-black/[0.05] text-[#6E6E73] border-transparent',
  ready_for_review: 'bg-[#0071E3]/10 text-[#0071E3] border-transparent',
  released: 'bg-emerald-500/10 text-emerald-700 border-transparent',
  blocked: 'bg-red-500/10 text-red-700 border-transparent'
};

const PRIORITY_STYLES = {
  low: 'bg-black/[0.05] text-[#6E6E73] border-transparent',
  medium: 'bg-sky-500/10 text-sky-700 border-transparent',
  high: 'bg-orange-500/10 text-orange-700 border-transparent',
  critical: 'bg-red-500/10 text-red-700 border-transparent'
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
