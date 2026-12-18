import { useCallback, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTourContext } from './TourContext';
import { getTourDefinition } from './tours';
import { findVisibleTourTarget } from './tourUtils';

const automaticallyStartedTours = new Set();
const emptySteps = [];

function hasRenderedAnchor(steps) {
  const firstStep = steps[0];
  return Boolean(
    firstStep &&
    (firstStep.centered || !firstStep.id || findVisibleTourTarget(firstStep.id))
  );
}

function isPageReady() {
  return !document.querySelector('[data-tour-ready="false"]');
}

function modalIsOpen() {
  return Boolean(document.querySelector('[role="dialog"], [aria-modal="true"], dialog[open]'));
}

export default function useTour(tourId, { replayRequested = false } = {}) {
  const { user } = useAuth();
  const { activeTourId, startTour } = useTourContext();
  const steps = getTourDefinition(tourId, user?.role)?.steps || emptySteps;
  const userId = user?._id;

  useEffect(() => {
    if (!userId || !tourId || !steps.length) return undefined;
    const key = `${userId}:${tourId}`;
    if (!replayRequested && automaticallyStartedTours.has(key)) return undefined;
    if (!replayRequested && (
      user.onboarding?.toursCompleted?.includes(tourId) ||
      user.onboarding?.toursDismissed?.includes(tourId)
    )) {
      return undefined;
    }

    let observer;
    const tryStart = () => {
      if (
        activeTourId ||
        modalIsOpen() ||
        !isPageReady() ||
        !hasRenderedAnchor(steps)
      ) {
        return;
      }
      if (startTour(tourId, { replay: replayRequested })) {
        automaticallyStartedTours.add(key);
        observer?.disconnect();
      }
    };

    tryStart();
    observer = new MutationObserver(tryStart);
    observer.observe(document.body, {
      attributes: true,
      childList: true,
      subtree: true
    });
    return () => observer.disconnect();
  }, [activeTourId, replayRequested, startTour, steps, tourId, user, userId]);

  const start = useCallback(
    (options = {}) => startTour(tourId, { ...options, replay: true }),
    [startTour, tourId]
  );

  return {
    hasTour: steps.length > 0,
    isActive: activeTourId === tourId,
    start
  };
}
