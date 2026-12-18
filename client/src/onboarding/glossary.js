const allRoles = ['admin', 'manager', 'developer', 'client'];

const glossary = {
  'Delivery Health Score': {
    text: 'DHS = 0.40T + 0.20O + 0.25B + 0.15R, using project task completion, on-time delivery, bug stability, and review speed. It is a project-level indicator, not an individual performance rating.',
    roles: allRoles
  },
  Healthy: {
    text: 'A project is Healthy when its Delivery Health Score is 80 or higher.',
    roles: allRoles
  },
  'Moderate Risk': {
    text: 'A project is Moderate Risk when its Delivery Health Score is at least 60 and below 80.',
    roles: allRoles
  },
  'At Risk': {
    text: 'A project is At Risk when its Delivery Health Score is below 60.',
    roles: allRoles
  },
  Baseline: {
    text: 'Baseline means there are no tasks, bugs, completed review turnarounds, or pending reviews to evaluate yet.',
    roles: allRoles
  },
  'Ticket key': {
    text: 'A human-readable project ticket identifier, such as FINPAY-12. Task and bug keys use the same project sequence.'
  },
  Blocked: {
    text: 'A task is blocked when a project Admin, owning Manager, or assigned Developer flags it and supplies a reason. Clients cannot set or clear blockers.'
  },
  Stalled: {
    text: 'A task in progress or in review is stalled when it is not blocked and has not changed status for longer than STALLED_HOURS (48 hours by default).'
  },
  'Definition-of-Done guard': {
    text: 'A task cannot move to done while it has an open linked bug, an open linked code review, or incomplete acceptance criteria.'
  },
  'Acceptance criteria': {
    text: 'A task can have up to 20 checklist criteria. Admins and the owning Manager edit the text; the assigned Developer can toggle completion, and Clients have read-only access.'
  },
  'Reopen count': {
    text: 'The number of times a bug has been reopened after being resolved or closed. Reopening requires a reason.'
  },
  'Review turnaround': {
    text: 'Review turnaround is the recorded number of hours from review submission to a decision; analytics average only reviews with a recorded turnaround.'
  },
  'Review queue': {
    text: 'The queue lists reviews that have not been approved and reports their waiting age. Reviews older than 24 hours are marked slow.'
  },
  'Release readiness': {
    text: 'A release is ready only when there are no open critical bugs, incomplete tasks, or reviews that are not approved. High bugs are shown but are not a readiness gate in the current rule.'
  },
  'Workload and overload': {
    text: 'Workload counts active tasks and open bugs, and sums estimated hours for active tasks. A developer is overloaded above 5 active items or above 30 estimated hours.',
    roles: ['admin', 'manager']
  },
  'Lead time': {
    text: 'Team/project lead time is completedAt minus createdAt for tasks completed in the selected range. It is not reported per developer.'
  },
  'Cycle time': {
    text: 'Team/project cycle time is completedAt minus startedAt for completed tasks with a startedAt value. Tasks without startedAt are excluded from cycle time but remain in lead-time samples.'
  },
  'My Impact': {
    text: 'My Impact summarizes personal task, bug, and review contributions for the signed-in Developer only; it is not visible to other users.',
    roles: ['developer']
  },
  'Flag blocker': {
    text: 'Flag a task blocker only when work is blocked; a reason of at least 5 characters is required.',
    hint: 'A reason of at least 5 characters is required.',
    roles: ['admin', 'manager', 'developer']
  },
  'Reopen bug': {
    text: 'Only a resolved or closed bug can be reopened, and a reason must be provided.',
    hint: 'A reason is required.'
  }
};

export default glossary;
