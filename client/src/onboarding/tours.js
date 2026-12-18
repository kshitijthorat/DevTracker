const allRoles = ['admin', 'manager', 'developer', 'client'];

const tours = {
  'welcome-admin': {
    title: 'Admin Console',
    role: 'admin',
    steps: [
      {
        id: 'admin-overview',
        title: 'Organization overview',
        text: 'Use these totals to review active users and projects across DevTrack.'
      },
      {
        id: 'admin-users',
        title: 'User management',
        text: 'Create accounts, assign roles, and activate or deactivate users here.'
      },
      {
        id: 'admin-self-deactivation',
        title: 'Your account stays protected',
        text: 'The current Admin cannot deactivate their own account.'
      },
      {
        id: 'admin-all-projects',
        title: 'All projects',
        text: 'Admins can open every project to inspect its delivery workspace.'
      },
      {
        id: 'analytics-navigation',
        title: 'Delivery analytics',
        text: 'Open Analytics for project health, quality panels, and workload.'
      }
    ]
  },
  'welcome-manager': {
    title: 'Manager Workspace',
    role: 'manager',
    steps: [
      {
        id: 'manager-overview',
        title: 'Delivery overview',
        text: 'See the projects you manage, active projects, and team size.'
      },
      {
        id: 'manager-create-project',
        title: 'Create a project',
        text: 'The project form lets you choose a client sponsor and assign developers.'
      },
      {
        id: 'manager-attention',
        title: 'Needs attention',
        text: 'This panel surfaces blocked and stalled tasks for your projects.'
      },
      {
        id: 'manager-review-queue',
        title: 'Review queue aging',
        text: 'Track pending reviews and how long they have been waiting.'
      },
      {
        id: 'manager-project-list',
        title: 'Project workspaces',
        text: 'Open a project to create tasks, manage releases, and review delivery details.'
      },
      {
        id: 'analytics-navigation',
        title: 'Workload alerts',
        text: 'Analytics shows workload and overload indicators for your developers.'
      }
    ]
  },
  'welcome-developer': {
    title: 'Developer Workbench',
    role: 'developer',
    steps: [
      {
        id: 'role-navigation',
        title: 'Your navigation',
        text: 'Use the sidebar to return to your Workbench or open Delivery Analytics.'
      },
      {
        id: 'developer-tasks',
        title: 'My tasks and ticket keys',
        text: 'Your assigned work is listed here; each ticket key identifies its project work item.'
      },
      {
        id: 'developer-task-status',
        title: 'Update task status',
        text: 'Change status for tasks assigned to you. Completion can be blocked by unmet criteria, bugs, or reviews.'
      },
      {
        id: 'developer-flag-blocker',
        title: 'Flag a blocker',
        text: 'Use Flag Blocker when work is blocked and provide the required reason.'
      },
      {
        id: 'developer-impact',
        title: 'My Impact is private',
        text: 'This personal summary is visible only to you as the signed-in Developer.'
      },
      {
        id: 'notification-bell',
        title: 'Notifications',
        text: 'Open the bell to see recent updates and mark them as read.'
      }
    ]
  },
  'welcome-client': {
    title: 'Client Portal',
    role: 'client',
    steps: [
      {
        id: 'client-project-card',
        title: 'Sponsored projects',
        text: 'Open a sponsored project to follow its work and discuss project items.'
      },
      {
        id: 'client-releases',
        title: 'Release readiness',
        text: 'Review release gates such as critical bugs, incomplete tasks, and pending reviews.'
      },
      {
        id: 'client-report-bug',
        title: 'Report an issue',
        text: 'Report a project bug here and link it to a task when appropriate.'
      },
      {
        centered: true,
        title: 'Project comments',
        text: 'In a project workspace, use Activity Log to read or add comments on tasks, bugs, and releases.'
      },
      {
        id: 'client-analytics-navigation',
        title: 'Project health',
        text: 'Delivery Analytics shows health scores for projects you can access.'
      }
    ]
  },
  'project-workspace': {
    title: 'Project Workspace',
    byRole: {
      admin: [
        { id: 'project-tabs', title: 'Five project tabs', text: 'Switch between Tasks, Bugs, Code Reviews, Releases, and Activity Log.' },
        { id: 'project-task-filters', title: 'Find work quickly', text: 'Search tasks and combine status, priority, assignee, overdue, blocked, and stalled filters.' },
        { id: 'project-new-task', title: 'Create tasks', text: 'Admins and the owning Manager can create tasks and assign them to project developers.' },
        { id: 'project-ticket-key', title: 'Ticket keys and badges', text: 'Task and bug ticket keys share one project sequence; badges call out blocked, stalled, and overdue work.' },
        { id: 'project-task-status', title: 'Definition of Done', text: 'Completion is guarded by open linked bugs or reviews and any incomplete acceptance criteria.' },
        { id: 'project-releases-tab', title: 'Release readiness', text: 'Open Releases to inspect readiness gates and manage release status.' }
      ],
      manager: [
        { id: 'project-tabs', title: 'Five project tabs', text: 'Switch between Tasks, Bugs, Code Reviews, Releases, and Activity Log.' },
        { id: 'project-task-filters', title: 'Find work quickly', text: 'Search tasks and combine status, priority, assignee, overdue, blocked, and stalled filters.' },
        { id: 'project-new-task', title: 'Create tasks', text: 'Create a project task, set its priority and estimate, and assign a developer.' },
        { id: 'project-ticket-key', title: 'Ticket keys and badges', text: 'Task and bug ticket keys share one project sequence; badges call out blocked, stalled, and overdue work.' },
        { id: 'project-task-status', title: 'Definition of Done', text: 'Completion is guarded by open linked bugs or reviews and any incomplete acceptance criteria.' },
        { id: 'project-releases-tab', title: 'Release readiness', text: 'Open Releases to create releases, check readiness, and manage release status.' }
      ],
      developer: [
        { id: 'project-tabs', title: 'Five project tabs', text: 'Switch between Tasks, Bugs, Code Reviews, Releases, and Activity Log.' },
        { id: 'project-task-filters', title: 'Find project work', text: 'Search tasks and combine status, priority, assignee, overdue, blocked, and stalled filters.' },
        { id: 'project-ticket-key', title: 'Ticket keys and badges', text: 'Task and bug ticket keys share one project sequence; badges call out blocked, stalled, and overdue work.' },
        { id: 'project-task-status', title: 'Task completion checks', text: 'Your assigned tasks use the Definition-of-Done guard before they can be marked done.' },
        { id: 'project-flag-blocker', title: 'Flag a blocker', text: 'You can flag a blocker on your assigned task and must provide a reason.' },
        { id: 'project-releases-tab', title: 'Release readiness', text: 'Review release readiness and its task, bug, and review gates.' }
      ],
      client: [
        { id: 'project-tabs', title: 'Five project tabs', text: 'Browse Tasks, Bugs, Code Reviews, Releases, and Activity Log; task controls remain read-only for Clients.' },
        { id: 'project-task-filters', title: 'Find project work', text: 'Search tasks and combine status, priority, assignee, overdue, blocked, and stalled filters.' },
        { id: 'project-ticket-key', title: 'Ticket keys and badges', text: 'Ticket keys identify project work; badges show blocked, stalled, or overdue items.' },
        { id: 'project-bugs-tab', title: 'Report a bug', text: 'Open Bugs to report an issue for this project.' },
        { id: 'project-releases-tab', title: 'Release readiness', text: 'Review release readiness and its task, bug, and review gates.' },
        { id: 'project-activity-tab', title: 'Comments', text: 'Open Activity Log to read or add comments on project tasks, bugs, and releases.' }
      ]
    }
  },
  analytics: {
    title: 'Delivery Analytics',
    byRole: {
      admin: [
        { id: 'analytics-health', title: 'Delivery Health Score', text: 'DHS combines task completion, on-time delivery, bug stability, and review speed.' },
        { id: 'analytics-project-filter', title: 'Project scope', text: 'Choose one accessible project or compare the full Admin portfolio.' },
        { id: 'analytics-quality', title: 'Quality panels', text: 'Review bug severity and reopen history, review turnaround, and release signals.' },
        { id: 'analytics-flow', title: 'Flow metrics', text: 'Compare team-level lead time, cycle time, and weekly throughput.' },
        { id: 'analytics-workload', title: 'Workload and overload', text: 'This view flags developers above the active-item or estimated-hours thresholds.' }
      ],
      manager: [
        { id: 'analytics-health', title: 'Delivery Health Score', text: 'DHS combines task completion, on-time delivery, bug stability, and review speed.' },
        { id: 'analytics-project-filter', title: 'Project scope', text: 'Choose one project you manage or compare your accessible projects.' },
        { id: 'analytics-quality', title: 'Quality panels', text: 'Review bug severity and reopen history, review turnaround, and release signals.' },
        { id: 'analytics-flow', title: 'Flow metrics', text: 'Compare team-level lead time, cycle time, and weekly throughput.' },
        { id: 'analytics-workload', title: 'Workload and overload', text: 'This view flags developers above the active-item or estimated-hours thresholds.' }
      ],
      developer: [
        { id: 'analytics-health', title: 'Delivery Health Score', text: 'DHS is a project-level indicator, not an individual performance rating.' },
        { id: 'analytics-project-filter', title: 'Project scope', text: 'Choose a project you can access to narrow the displayed metrics.' },
        { id: 'analytics-quality', title: 'Quality panels', text: 'Review bug severity and reopen history, review turnaround, and release signals.' },
        { id: 'analytics-flow', title: 'Flow metrics', text: 'Compare team-level lead time, cycle time, and weekly throughput; these are not per-developer metrics.' }
      ],
      client: [
        { id: 'analytics-health', title: 'Delivery Health Score', text: 'DHS is a project-level indicator, not an individual performance rating.' },
        { id: 'analytics-project-filter', title: 'Project scope', text: 'Choose a sponsored project to narrow the displayed metrics.' },
        { id: 'analytics-quality', title: 'Quality panels', text: 'Review project bug and review signals, including release readiness data.' },
        { id: 'analytics-flow', title: 'Flow metrics', text: 'Compare team-level lead time, cycle time, and weekly throughput; these are not per-developer metrics.' }
      ]
    }
  }
};

export function getTourDefinition(tourId, role) {
  const definition = tours[tourId];
  if (!definition) return null;
  if (definition.role) {
    return definition.role === role ? definition : null;
  }
  return definition.byRole?.[role]
    ? { title: definition.title, steps: definition.byRole[role] }
    : null;
}

export function getTourIdsForRole(role) {
  return Object.keys(tours).filter((tourId) => (
    tours[tourId].role === role || Boolean(tours[tourId].byRole?.[role])
  ));
}

export { allRoles };
export default tours;
