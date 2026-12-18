export const AUTHOR_NAME = '';
export const REPO_URL = '';

export const landingContent = {
  brand: 'DevTrack',
  navigationLabel: 'Main navigation',
  navigation: [
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Health score', href: '#health-score' },
    { label: 'Roles', href: '#roles' },
    { label: 'Features', href: '#features' }
  ],
  signIn: 'Sign in',
  getStarted: 'Get started',
  openMenu: 'Open navigation menu',
  closeMenu: 'Close navigation menu',
  skipToContent: 'Skip to content',
  hero: {
    eyebrow: 'Engineering quality, made visible',
    headline: 'Reliable delivery, with quality built in.',
    subline: 'Bring project health, acceptance criteria, reviews, and delivery flow into one role-aware workspace.',
    primaryAction: 'Get started',
    secondaryAction: 'Explore the preview',
    previewLabel: 'Workspace preview',
    sampleData: 'Sample data',
    sampleScore: 78,
    healthBandThresholds: { healthy: 80, moderateRisk: 60 },
    projectName: 'Project Atlas',
    scoreLabel: 'Delivery Health Score',
    healthy: 'Healthy',
    moderateRisk: 'Moderate Risk',
    atRisk: 'At Risk',
    bandThresholds: 'Health bands: Healthy 80+, Moderate Risk 60–79, At Risk below 60',
    statusLabel: 'Quality signals',
    statusItems: [
      { label: 'Acceptance criteria', value: 'Tracked' },
      { label: 'Review turnaround', value: 'Measured' },
      { label: 'Blockers and stalled work', value: 'Visible' }
    ],
    ticketsLabel: 'Work in focus',
    blocked: 'Blocked',
    stalled: 'Stalled >48h',
    tickets: [
      { key: 'FINPAY-12', status: 'blocked' },
      { key: 'HLTH-4', status: 'stalled' },
      { key: 'CORE-7', status: 'blocked' }
    ]
  },
  sections: [
    { id: 'how-it-works', label: 'How it works' },
    { id: 'health-score', label: 'Health score' },
    { id: 'roles', label: 'Roles' },
    { id: 'features', label: 'Features' }
  ],
  accessibility: {
    heroVisual: 'Sample workspace health score and delivery signals',
    scoreGauge: 'Sample Delivery Health Score: 78, Moderate Risk',
    techStrip: 'Built with the DevTrack technology stack',
    story: 'A sample task moving through the delivery workflow',
    score: 'Interactive Delivery Health Score calculator',
    roleTabs: 'Choose a role to preview its permissions',
    features: 'DevTrack workflow features',
    featureSpotlight: 'Feature preview'
  },
  techStack: {
    label: 'Built with a modern, proven stack',
    items: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'Recharts', 'JWT']
  },
  problem: {
    id: 'how-it-works',
    eyebrow: 'A better delivery signal',
    sentence: 'Ticket counts do not tell you if you are shipping well.',
    supporting: 'DevTrack connects project work to quality, timing, review flow, and readiness.'
  },
  story: {
    eyebrow: 'From plan to release',
    title: 'Quality gates, built into the workflow.',
    sampleData: 'Sample data',
    steps: [
      { id: 'plan', label: 'Plan', title: 'Make work clear.', description: 'Give every task a project key and specific acceptance criteria before implementation starts.' },
      { id: 'build', label: 'Build', title: 'See work move.', description: 'Follow a task through To do, In progress, and In review with status changes visible to the team.' },
      { id: 'guard', label: 'Guard', title: 'Close only when it is done.', description: 'Open linked bugs, open code reviews, or incomplete acceptance criteria block task completion.' },
      { id: 'release', label: 'Release', title: 'Check readiness with clear gates.', description: 'Readiness requires no open critical bugs, no incomplete tasks, and no reviews awaiting approval.' }
    ],
    boardTitle: 'Delivery board',
    boardColumns: ['To do', 'In progress', 'In review', 'Done'],
    planTasks: [
      { key: 'FINPAY-1', label: 'Payment validation' },
      { key: 'FINPAY-2', label: 'Retry handling' },
      { key: 'FINPAY-3', label: 'Audit event export' }
    ],
    activeTask: 'FINPAY-1',
    attemptDone: 'Move to Done',
    blockedTitle: 'Completion blocked',
    blockers: ['1 open linked bug', '2 unmet acceptance criteria'],
    reviewRule: 'Open linked code reviews also block completion.',
    bugResolved: 'Linked bug resolved',
    criteria: ['Handles the valid payment response', 'Shows a clear error for a declined payment'],
    done: 'Done',
    doneAllowed: 'Completion checks passed',
    releaseChecks: [
      { label: 'Open critical bugs', state: '0 open' },
      { label: 'Incomplete tasks', state: '0 incomplete' },
      { label: 'Unapproved reviews', state: '0 remaining' }
    ],
    highBugNote: 'Open high-severity bugs are displayed, but are not a readiness gate.',
    ready: 'Ready to release',
    blocked: 'Blocked'
  },
  health: {
    id: 'health-score',
    eyebrow: 'Project-level, transparent by design',
    title: 'Understand the health behind the number.',
    description: 'Adjust each project signal to see how task completion, timing, bug stability, and review speed shape DHS.',
    sampleData: 'Sample data',
    formulaLead: 'DHS =',
    formula: [
      { key: 'T', label: 'Task completion', weight: 0.4, displayWeight: '40%' },
      { key: 'O', label: 'On-time delivery', weight: 0.2, displayWeight: '20%' },
      { key: 'B', label: 'Bug stability', weight: 0.25, displayWeight: '25%' },
      { key: 'R', label: 'Review speed', weight: 0.15, displayWeight: '15%' }
    ],
    scoreLabel: 'Delivery Health Score',
    scoreSuffix: '/ 100',
    healthy: 'Healthy',
    moderateRisk: 'Moderate Risk',
    atRisk: 'At Risk',
    note: 'Project-level indicator, not an individual rating.',
    sliderValueText: '{value} out of 100; weighted {weight}',
    presetsLabel: 'Sample data presets',
    presets: [
      { id: 'finpay-like', label: 'FINPAY-like', values: { T: 100, O: 100, B: 100, R: 100 } },
      { id: 'hlth-like', label: 'HLTH-like', values: { T: 75, O: 50, B: 80, R: 70 } },
      { id: 'core-like', label: 'CORE-like', values: { T: 35, O: 25, B: 40, R: 35 } }
    ],
    accessibleRange: '{label}: {value} out of 100'
  },
  roles: {
    id: 'roles',
    eyebrow: 'Role-aware access',
    title: 'The right workspace for each role.',
    description: 'Project access and actions follow the user’s role and project membership.',
    roles: [
      {
        id: 'admin', label: 'Admin', title: 'Workspace-wide oversight',
        bullets: ['View and manage all projects and users.', 'Manage tasks and bugs; decide and resubmit code reviews; create and update releases.', 'See dashboard, quality, workload, and flow analytics.'],
        previewTitle: 'Admin console', previewItems: ['All projects', 'User management', 'Delivery analytics']
      },
      {
        id: 'manager', label: 'Manager', title: 'Lead owned projects',
        bullets: ['Create projects; manage projects you own and their work.', 'Review blockers, stalled tasks, and review queues.', 'See dashboard, quality, workload, and flow analytics for accessible projects.'],
        previewTitle: 'Manager workspace', previewItems: ['Owned projects', 'Review queue', 'Team workload']
      },
      {
        id: 'developer', label: 'Developer', title: 'Focus on assigned work',
        bullets: ['Change status and flag blockers on tasks assigned to you; complete their acceptance criteria.', 'Report bugs, update assigned bugs, and request or decide assigned code reviews.', 'See your private My Impact view and project-scoped flow analytics.'],
        previewTitle: 'Developer workbench', previewItems: ['Assigned tasks', 'Acceptance criteria', 'Private My Impact']
      },
      {
        id: 'client', label: 'Client', title: 'Follow sponsored projects',
        bullets: ['View projects you sponsor and their delivery status.', 'Report bugs and view release readiness.', 'See dashboard, quality, and project-scoped flow analytics.'],
        previewTitle: 'Client portal', previewItems: ['Sponsored projects', 'Issues', 'Release readiness']
      }
    ],
    previewLabel: 'Workspace preview'
  },
  features: {
    id: 'features',
    eyebrow: 'Useful signals, without status meetings',
    title: 'Small details that protect delivery.',
    description: 'Each feature is tied to an existing DevTrack workflow or metric.',
    sampleData: 'Sample data',
    statuses: { blocked: 'Blocked', stalled: 'Stalled' },
    reviewAges: ['Recent', 'Aging', 'Over threshold'],
    flowVisualLabel: 'Illustrative team flow metric trend',
    notificationDot: '•',
    privateHint: 'Focus or hover to preview',
    cards: [
      { id: 'blockers', type: 'blockers', title: 'Blockers and stalled work', description: 'Flag blockers with a reason. In-progress or in-review work that is unblocked and unchanged for over 48 hours by default is marked stalled.', detail: 'Stalled aging example', value: '51h', sampleData: true },
      { id: 'reviews', type: 'reviews', title: 'Review queue aging', description: 'See pending reviews, their age, and which have crossed the slow-review threshold.', detail: 'Review age', value: 'Sample data', bars: [34, 59, 86] },
      { id: 'criteria', type: 'criteria', title: 'Acceptance criteria', description: 'Track atomic completion checks. Unmet criteria block a task from moving to Done.', detail: 'Completion checks', value: 'Sample data', criteriaItems: ['Validation passes', 'Error state explained', 'Audit event recorded'] },
      { id: 'flow', type: 'flow', title: 'Lead and cycle time', description: 'Follow team/project flow using task timestamps. These metrics are not reported per developer.', detail: 'Team-level flow', value: 'Sample data', linePath: 'M4 68 C24 62 28 42 48 47 S74 68 94 38 S124 32 146 18' },
      { id: 'notifications', type: 'notifications', title: 'In-app notifications', description: 'Keep up with assignments, blockers, review decisions, and other project events.', detail: 'In-app updates', value: 'Recipient-scoped' },
      { id: 'impact', type: 'impact', title: 'My Impact', description: 'A private summary of your own task, bug, and review contributions, available to the signed-in Developer.', detail: 'Privacy', value: 'Only you can see this', privateLabels: ['Task contributions', 'Bug contributions', 'Review contributions'] },
      { id: 'ticket-keys', type: 'ticket-keys', title: 'Human-readable ticket keys', description: 'Refer to project tasks and bugs with a shared, readable key.', detail: 'Example key', value: 'FINPAY-12' },
      { id: 'readiness', type: 'readiness', title: 'Release readiness', description: 'Read the critical-bug, incomplete-task, and unapproved-review gates before a release.', detail: 'Readiness gates', value: '3 checks', checks: ['No open critical bugs', 'No incomplete tasks', 'No unapproved reviews'], highSeverityNote: 'Open high-severity bugs are displayed but do not block readiness.' }
    ]
  },
  trust: {
    eyebrow: 'Accountability without surveillance',
    title: 'Measure the system, not the people.',
    points: [
      'DHS describes project delivery health, not individual performance.',
      'Lead and cycle time are project/team metrics, not per-developer scores.',
      'My Impact is scoped to the signed-in Developer and is not visible to other users.'
    ]
  },
  finalCta: {
    eyebrow: 'Bring clarity to your next release',
    title: 'Make quality part of the workflow.',
    description: 'Start with a shared view of project health, work, and readiness.',
    primary: 'Get started',
    secondary: 'Sign in'
  },
  footer: {
    copyright: 'DevTrack. Engineering quality and accountability.',
    repository: 'View source',
    authorPrefix: 'Made by',
    technologyLabel: 'Built with React, Node.js, Express, MongoDB, Tailwind CSS, Recharts, and JWT.',
    techStack: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'Recharts', 'JWT']
  }
};
