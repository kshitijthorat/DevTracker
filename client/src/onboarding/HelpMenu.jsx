import { useEffect, useRef, useState } from 'react';
import { CircleHelp } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function HelpMenu({ hasTour, onTakeTour }) {
  const { user, updateUser } = useAuth();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const helpHintsEnabled = user?.onboarding?.helpHintsEnabled !== false;

  useEffect(() => {
    if (!isOpen) return undefined;

    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setIsOpen(false);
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

  async function toggleHelpHints() {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const response = await api.patch('/users/me/onboarding', {
        helpHintsEnabled: !helpHintsEnabled
      });
      updateUser(response.data.user);
    } catch {
      return;
    } finally {
      setIsSaving(false);
    }
  }

  function takeTour() {
    setIsOpen(false);
    onTakeTour?.({ replay: true, returnFocus: triggerRef.current });
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Help menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
      >
        <CircleHelp className="h-5 w-5" aria-hidden="true" />
      </button>
      {isOpen && (
        <div
          role="group"
          aria-label="Help options"
          className="absolute right-0 top-11 z-50 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          <button
            type="button"
            disabled={!hasTour}
            onClick={takeTour}
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Take the tour for this page
          </button>
          <Link
            to="/help"
            onClick={() => setIsOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            Help center
          </Link>
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-slate-100 px-3 py-3">
            <span className="text-sm text-slate-700">Show help hints</span>
            <button
              type="button"
              role="switch"
              aria-label="Show help hints"
              aria-checked={helpHintsEnabled}
              disabled={isSaving}
              onClick={toggleHelpHints}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-60 ${
                helpHintsEnabled ? 'bg-indigo-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform motion-reduce:transition-none ${
                  helpHintsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
