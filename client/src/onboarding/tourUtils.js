export function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function findVisibleTourTarget(stepId) {
  return Array.from(document.querySelectorAll(`[data-tour="${stepId}"]`))
    .find((element) => element.getClientRects().length > 0) || null;
}
