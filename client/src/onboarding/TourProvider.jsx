import { useCallback, useRef, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Tour from './Tour';
import { TourContext } from './TourContext';
import { getTourDefinition } from './tours';
import { findVisibleTourTarget } from './tourUtils';

function isModalOpen() {
  return Boolean(document.querySelector('[role="dialog"], [aria-modal="true"], dialog[open]'));
}

function hasRenderedAnchor(steps) {
  const firstStep = steps[0];
  return Boolean(
    firstStep &&
    (firstStep.centered || !firstStep.id || findVisibleTourTarget(firstStep.id))
  );
}

export function TourProvider({ children }) {
  const { user, updateUser } = useAuth();
  const [activeTour, setActiveTour] = useState(null);
  const activeTourRef = useRef(null);
  const returnFocusRef = useRef(null);

  const replaceActiveTour = useCallback((nextTour) => {
    activeTourRef.current = nextTour;
    setActiveTour(nextTour);
  }, []);

  const startTour = useCallback((tourId, { replay = false, returnFocus } = {}) => {
    const activeTourForUser = activeTourRef.current?.userId === user?._id &&
      activeTourRef.current?.userRole === user?.role;
    if (!user || activeTourForUser || isModalOpen()) return false;
    const definition = getTourDefinition(tourId, user.role);
    if (!definition?.steps?.length || !hasRenderedAnchor(definition.steps)) return false;

    const completed = user.onboarding?.toursCompleted || [];
    const dismissed = user.onboarding?.toursDismissed || [];
    if (!replay && (completed.includes(tourId) || dismissed.includes(tourId))) {
      return false;
    }

    returnFocusRef.current = returnFocus || document.activeElement;
    replaceActiveTour({
      tourId,
      steps: definition.steps,
      index: 0,
      userId: user._id,
      userRole: user.role
    });
    return true;
  }, [replaceActiveTour, user]);

  const finishTour = useCallback((outcome, persist = true) => {
    const currentTour = activeTourRef.current;
    if (!currentTour) return;

    replaceActiveTour(null);
    const returnFocus = returnFocusRef.current;
    returnFocusRef.current = null;
    if (returnFocus?.isConnected && typeof returnFocus.focus === 'function') {
      window.requestAnimationFrame(() => returnFocus.focus());
    }

    if (persist) {
      const change = outcome === 'complete'
        ? { completeTour: currentTour.tourId }
        : { dismissTour: currentTour.tourId };
      api.patch('/users/me/onboarding', change)
        .then((response) => updateUser(response.data.user))
        .catch(() => {});
    }
  }, [replaceActiveTour, updateUser]);

  const nextStep = useCallback(() => {
    const currentTour = activeTourRef.current;
    if (!currentTour) return;
    if (currentTour.index >= currentTour.steps.length - 1) {
      finishTour('complete');
      return;
    }
    replaceActiveTour({ ...currentTour, index: currentTour.index + 1 });
  }, [finishTour, replaceActiveTour]);

  const previousStep = useCallback(() => {
    const currentTour = activeTourRef.current;
    if (!currentTour || currentTour.index === 0) return;
    replaceActiveTour({ ...currentTour, index: currentTour.index - 1 });
  }, [replaceActiveTour]);

  const skipMissingStep = useCallback(() => {
    const currentTour = activeTourRef.current;
    if (!currentTour) return;
    if (currentTour.index >= currentTour.steps.length - 1) {
      finishTour(null, false);
      return;
    }
    replaceActiveTour({ ...currentTour, index: currentTour.index + 1 });
  }, [finishTour, replaceActiveTour]);

  const activeTourForUser = activeTour?.userId === user?._id &&
    activeTour?.userRole === user?.role
    ? activeTour
    : null;
  const value = {
    activeTourId: activeTourForUser?.tourId || null,
    startTour
  };

  return (
    <TourContext.Provider value={value}>
      {children}
      {activeTourForUser && (
        <Tour
          tour={activeTourForUser}
          onBack={previousStep}
          onNext={nextStep}
          onSkip={() => finishTour('dismiss')}
          onMissingStep={skipMissingStep}
        />
      )}
    </TourContext.Provider>
  );
}
