const checklists = {
  manager: [
    { id: 'project', label: 'Create or review a managed project.', detect: (data) => data.projects.length > 0 },
    { id: 'client-team', label: 'Assign a client sponsor and developer team.', detect: (data) => data.projects.some((project) => project.clientId && project.teamMembers?.length) },
    { id: 'task', label: 'Create a task and assign its owner.', detect: (data) => data.tasks.length > 0 },
    { id: 'attention', label: 'Review blocked and stalled work.' },
    { id: 'release', label: 'Review a release readiness snapshot.', detect: (data) => data.releases.some((release) => release.readinessSnapshot) }
  ],
  developer: [
    { id: 'task', label: 'Open one of your assigned tasks.', detect: (data) => data.tasks.length > 0 },
    { id: 'status', label: 'Update the status of an assigned task.', detect: (data) => data.tasks.some((task) => task.status !== 'todo') },
    { id: 'blocker', label: 'Flag a blocker when work is blocked.', detect: (data) => data.tasks.some((task) => task.isBlocked) },
    { id: 'review', label: 'Review a code review assigned to you.', detect: (data) => data.reviews.some((review) => review.status === 'pending') },
    { id: 'impact', label: 'Review your private My Impact summary.', detect: (data) => Boolean(data.impact) }
  ],
  client: [
    { id: 'project', label: 'Open a sponsored project.', detect: (data) => data.projects.length > 0 },
    { id: 'readiness', label: 'Review a release readiness snapshot.', detect: (data) => data.releases.some((release) => release.readinessSnapshot) },
    { id: 'bug', label: 'Report an issue for a project.', detect: (data) => data.bugs.some((bug) => String(bug.reportedBy?._id || bug.reportedBy) === String(data.userId)) },
    { id: 'comment', label: 'Add a comment to a task, bug, or release.' },
    { id: 'health', label: 'Review the health score for a sponsored project.' }
  ]
};

export default checklists;
