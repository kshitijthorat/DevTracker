import { useState } from 'react';
import InfoTip from '../../onboarding/InfoTip';

export default function TicketKeyBadge({ ticketKey, className = '' }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(event) {
    event.preventPropagation?.();
    event.preventDefault?.();
    if (!ticketKey) return;
    try {
      await navigator.clipboard.writeText(ticketKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }

  if (!ticketKey) return null;
  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        title={copied ? 'Copied' : `Copy ${ticketKey}`}
        onClick={handleCopy}
        className={`inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 hover:bg-slate-200 ${className}`}
      >
        {copied ? 'Copied' : ticketKey}
      </button>
      <InfoTip termId="Ticket key" />
    </span>
  );
}
