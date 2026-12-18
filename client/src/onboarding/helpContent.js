const helpContent = {
  gettingStarted: {
    admin: {
      title: 'Getting started as an Admin',
      text: 'Manage user accounts and roles, inspect all projects, and use Delivery Analytics to review portfolio health and workload.'
    },
    manager: {
      title: 'Getting started as a Manager',
      text: 'Create projects, choose client sponsors and developer teams, then manage project tasks, reviews, and releases.'
    },
    developer: {
      title: 'Getting started as a Developer',
      text: 'Work from your assigned tasks, update their status, flag blockers with a reason, and review your private My Impact summary.'
    },
    client: {
      title: 'Getting started as a Client',
      text: 'Follow sponsored projects, review release readiness, report project bugs, and discuss work through comments.'
    }
  },
  guides: [
    {
      id: 'flag-blocker',
      title: 'How do I flag a blocker?',
      roles: ['admin', 'manager', 'developer'],
      text: 'On an eligible task, choose Flag Blocker and enter a reason of at least 5 characters. The assigned Developer, owning Manager, or Admin can set or clear the blocker.'
    },
    {
      id: 'task-completion',
      title: 'Why can’t I mark a task done?',
      roles: ['admin', 'manager', 'developer', 'client'],
      textByRole: {
        admin: 'Completion is blocked while the task has an open linked bug, an open linked code review, or incomplete acceptance criteria. Clear those blockers before moving the task to done.',
        manager: 'Completion is blocked while the task has an open linked bug, an open linked code review, or incomplete acceptance criteria. Clear those blockers before moving the task to done.',
        developer: 'Only an assigned Developer can change the status of their task. Completion is blocked while it has an open linked bug, an open linked code review, or incomplete acceptance criteria.',
        client: 'Clients can view task status but cannot change it. The API also prevents a task from being marked done while it has an open linked bug, an open linked code review, or incomplete acceptance criteria.'
      }
    },
    {
      id: 'health-score',
      title: 'How is the health score calculated?',
      roles: ['admin', 'manager', 'developer', 'client'],
      text: 'DHS = 0.40T + 0.20O + 0.25B + 0.15R. It combines task completion, on-time delivery, bug stability, and review speed at the project level; it is not an individual performance rating.'
    },
    {
      id: 'reopen-bug',
      title: 'How do I reopen a bug?',
      roles: ['admin', 'manager', 'developer', 'client'],
      text: 'Use Reopen Bug on a resolved or closed issue and provide a reason. Reopening increments that bug’s reopen count.'
    },
    {
      id: 'release-readiness',
      title: 'How do I read release readiness?',
      roles: ['admin', 'manager', 'developer', 'client'],
      text: 'A release is ready when it has no open critical bugs, incomplete tasks, or reviews that are not approved. High bugs are displayed but do not block readiness under the current rule.'
    },
    {
      id: 'acceptance-criteria',
      title: 'How do acceptance criteria affect completion?',
      roles: ['admin', 'manager', 'developer', 'client'],
      textByRole: {
        admin: 'Tasks can have up to 20 acceptance criteria. Admins and the owning Manager can edit criteria; the assigned Developer can toggle completion. Any incomplete criterion blocks completion.',
        manager: 'Tasks can have up to 20 acceptance criteria. The owning Manager can edit criteria; the assigned Developer can toggle completion. Any incomplete criterion blocks completion.',
        developer: 'You can toggle criteria on tasks assigned to you, but cannot edit their text. Any incomplete criterion blocks the task from being marked done.',
        client: 'Acceptance criteria are read-only for Clients. Any incomplete criterion blocks the task from being marked done.'
      }
    },
    {
      id: 'comments',
      title: 'How do I add a project comment?',
      roles: ['admin', 'manager', 'developer', 'client'],
      text: 'Open the project Activity Log tab, choose a task, bug, or release, then enter and submit your comment.'
    },
    {
      id: 'notifications',
      title: 'Where are my notifications?',
      roles: ['admin', 'manager', 'developer', 'client'],
      text: 'Use the bell in the shared navigation for recent updates, or open Notifications to view and page through your own notifications.'
    },
    {
      id: 'workload',
      title: 'What does an overload alert mean?',
      roles: ['admin', 'manager'],
      text: 'A Developer is marked overloaded when they have more than 5 active tasks and bugs combined or more than 30 estimated hours across active tasks.'
    },
    {
      id: 'my-impact',
      title: 'Who can see My Impact?',
      roles: ['developer'],
      text: 'My Impact is scoped to the signed-in Developer and is not visible to Managers, Admins, Clients, or other Developers.'
    }
  ]
};

export default helpContent;
