import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clamp, findVisibleTourTarget } from './tourUtils';

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export default function Tour({ tour, onBack, onNext, onSkip, onMissingStep }) {
  const step = tour?.steps?.[tour?.index];
  const [position, setPosition] = useState({ stepId: null, rect: null });
  const nextButtonRef = useRef(null);
  const missingStepRef = useRef('');
  const stepId = step?.id;
  const hasStep = Boolean(step);
  const isCentered = step?.centered === true || !stepId;
  const targetRect = position.stepId === stepId ? position.rect : null;

  useLayoutEffect(() => {
    if (!hasStep || isCentered) return undefined;

    const target = findVisibleTourTarget(stepId);
    if (!target) {
      if (missingStepRef.current !== stepId) {
        missingStepRef.current = stepId;
        onMissingStep();
      }
      return undefined;
    }

    missingStepRef.current = '';
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'center',
      inline: 'nearest'
    });

    let frameId;
    const updatePosition = () => {
      const bounds = target.getBoundingClientRect();
      setPosition({
        stepId,
        rect: {
          top: bounds.top,
          left: bounds.left,
          width: bounds.width,
          height: bounds.height
        }
      });
    };
    const schedulePositionUpdate = () => {
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(updatePosition);
    };

    updatePosition();
    window.addEventListener('scroll', schedulePositionUpdate, true);
    window.addEventListener('resize', schedulePositionUpdate);
    const resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(schedulePositionUpdate);
    resizeObserver?.observe(target);

    return () => {
      window.removeEventListener('scroll', schedulePositionUpdate, true);
      window.removeEventListener('resize', schedulePositionUpdate);
      resizeObserver?.disconnect();
      window.cancelAnimationFrame(frameId);
    };
  }, [hasStep, isCentered, onMissingStep, stepId]);

  useEffect(() => {
    if (hasStep) nextButtonRef.current?.focus();
  }, [hasStep, stepId]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onSkip();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onSkip]);

  if (!hasStep || (!isCentered && !targetRect)) return null;

  const cardStyle = targetRect
    ? {
        left: clamp(
          targetRect.left + targetRect.width / 2 - Math.min(384, window.innerWidth - 32) / 2,
          16,
          window.innerWidth - Math.min(384, window.innerWidth - 32) - 16
        ),
        top: targetRect.top + targetRect.height + 16 + 260 < window.innerHeight
          ? targetRect.top + targetRect.height + 16
          : Math.max(16, targetRect.top - 276)
      }
    : undefined;

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[100]">
      {targetRect && (
        <div
          aria-hidden="true"
          className="fixed rounded-xl border-2 border-indigo-400 shadow-[0_0_0_9999px_rgba(15,23,42,0.55)]"
          style={{
            top: targetRect.top - 6,
            left: targetRect.left - 6,
            width: targetRect.width + 12,
            height: targetRect.height + 12,
            pointerEvents: 'none'
          }}
        />
      )}
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        className={`pointer-events-auto fixed w-[min(24rem,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl motion-safe:transition-transform ${
          isCentered ? 'left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2' : ''
        }`}
        style={cardStyle}
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
          Step {tour.index + 1} of {tour.steps.length}
        </p>
        <h2 id="tour-title" className="mt-2 text-base font-semibold text-slate-900">
          {step.title}
        </h2>
        <p id="tour-text" className="mt-2 text-sm leading-6 text-slate-600">
          {step.text}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
          >
            Skip tour
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              disabled={tour.index === 0}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              Back
            </button>
            <button
              ref={nextButtonRef}
              type="button"
              onClick={onNext}
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              {tour.index === tour.steps.length - 1 ? 'Done' : 'Next'}
            </button>
          </div>
        </div>
      </section>
    </div>,
    document.body
  );
}
