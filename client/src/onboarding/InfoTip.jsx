import { useEffect, useId, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import glossary from './glossary';

export default function InfoTip({ termId, content, showHint = false }) {
  const { user } = useAuth();
  const tooltipId = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const entry = glossary[termId];
  const tipContent = content ?? (typeof entry === 'string' ? entry : entry?.text);
  const inlineHint = showHint && typeof entry === 'object' ? entry.hint : '';
  const isRelevant = !entry?.roles || entry.roles.includes(user?.role);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (
    user?.onboarding?.helpHintsEnabled === false ||
    !isRelevant ||
    !tipContent
  ) return null;

  return (
    <span
      ref={rootRef}
      className="relative inline-flex items-center gap-1 align-middle"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={(event) => {
        if (
          !rootRef.current?.contains(event.relatedTarget) &&
          document.activeElement !== triggerRef.current
        ) {
          setIsOpen(false);
        }
      }}
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      {inlineHint && (
        <span className="text-[10px] font-normal text-slate-500">{inlineHint}</span>
      )}
      <button
        ref={triggerRef}
        type="button"
        aria-label={termId ? `Information about ${termId}` : 'More information'}
        aria-expanded={isOpen}
        aria-describedby={isOpen ? tooltipId : undefined}
        onFocus={() => setIsOpen(true)}
        onClick={() => setIsOpen(true)}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
      >
        <Info className="h-4 w-4" aria-hidden="true" />
      </button>
      {isOpen && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute left-1/2 top-full z-50 mt-2 w-64 -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-3 text-left text-xs leading-5 text-slate-700 shadow-lg"
        >
          {tipContent}
        </span>
      )}
    </span>
  );
}
