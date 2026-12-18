const path = require('node:path');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const ActivityLog = require('../models/ActivityLog');
const Bug = require('../models/Bug');
const CodeReview = require('../models/CodeReview');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const Project = require('../models/Project');
const Release = require('../models/Release');
const Task = require('../models/Task');
const User = require('../models/User');
const { calculateProjectDHS } = require('../services/analytics.service');
const { generateProjectTicketKey } = require('../utils/ticketKey.util');

const collections = [
  { name: 'User', model: User },
  { name: 'Project', model: Project },
  { name: 'Task', model: Task },
  { name: 'Bug', model: Bug },
  { name: 'CodeReview', model: CodeReview },
  { name: 'Release', model: Release },
  { name: 'Comment', model: Comment },
  { name: 'ActivityLog', model: ActivityLog },
  { name: 'Notification', model: Notification }
];

const hourInMilliseconds = 60 * 60 * 1000;

function daysFromNow(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

function reviewDates(daysAgo, turnaroundHours) {
  const reviewedAt = daysFromNow(-daysAgo);
  return {
    submittedAt: new Date(reviewedAt.getTime() - turnaroundHours * hourInMilliseconds),
    reviewedAt
  };
}

function makeTask(projectId, createdBy, assignedTo, details) {
  const completedAt = details.completedInDaysAgo === undefined
    ? null
    : daysFromNow(-details.completedInDaysAgo);
  const createdInDaysAgo = details.createdInDaysAgo ??
    (details.completedInDaysAgo === undefined ? 14 : details.completedInDaysAgo + 7);
  const startedInDaysAgo = details.startedInDaysAgo ??
    (details.completedInDaysAgo === undefined ? null : details.completedInDaysAgo + 3);
  const startedAt = startedInDaysAgo !== null
    ? daysFromNow(-startedInDaysAgo)
    : details.status === 'in_progress'
      ? details.statusChangedAt || new Date()
      : null;

  return {
    title: details.title,
    description: details.description,
    projectId,
    assignedTo,
    createdBy,
    priority: details.priority || 'medium',
    status: details.status,
    estimatedHours: details.estimatedHours || 4,
    dueDate: daysFromNow(details.dueInDays),
    createdAt: daysFromNow(-createdInDaysAgo),
    completedAt,
    startedAt,
    statusChangedAt: details.status === 'done'
      ? completedAt
      : details.statusChangedAt || new Date(),
    acceptanceCriteria: (details.acceptanceCriteria || []).map((criterion) => ({
      text: criterion.text,
      completed: Boolean(criterion.completed),
      completedAt: criterion.completed
        ? criterion.completedAt || daysFromNow(-1)
        : null,
      completedBy: criterion.completed
        ? criterion.completedBy || assignedTo
        : null
    })),
    isBlocked: details.isBlocked || false,
    blockedReason: details.blockedReason || '',
    blockedAt: details.isBlocked ? new Date() : null,
    blockedBy: details.isBlocked ? assignedTo : null
  };
}

function addActivity(rows, project, actor, action, entityType, entityId, daysAgo, metadata = {}) {
  const createdAt = daysFromNow(-daysAgo);
  rows.push({
    projectId: project._id,
    actorId: actor._id,
    action,
    entityType,
    entityId,
    metadata,
    createdAt,
    updatedAt: createdAt
  });
}

async function assignTicketKeys(project, items) {
  for (const item of items) {
    const ticket = await generateProjectTicketKey(project._id);
    item.ticketNumber = ticket.ticketNumber;
    item.ticketKey = ticket.ticketKey;
    await item.save();
  }
}

async function seedDatabase() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to seed the database');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to clear and seed a production database');
  }

  await mongoose.connect(process.env.MONGO_URI);
  try {
    await Promise.all(collections.map(({ model }) => model.deleteMany({})));

    const [admin, manager, developer1, developer2, client1, client2] = await User.create([
      {
        name: 'Rohan Deshmukh',
        email: 'admin@devtrack.io',
        passwordHash: 'Password123',
        role: 'admin',
        profile: { designation: 'Platform Admin', department: 'Engineering' }
      },
      {
        name: 'Ananya Kulkarni',
        email: 'manager@devtrack.io',
        passwordHash: 'Password123',
        role: 'manager',
        profile: { designation: 'Engineering Manager', department: 'Engineering' }
      },
      {
        name: 'Kshitij Thorat',
        email: 'dev1@devtrack.io',
        passwordHash: 'Password123',
        role: 'developer',
        profile: { designation: 'Senior Full-Stack Developer', department: 'Engineering' }
      },
      {
        name: 'Sneha Patil',
        email: 'dev2@devtrack.io',
        passwordHash: 'Password123',
        role: 'developer',
        profile: { designation: 'Backend & API Engineer', department: 'Engineering' }
      },
      {
        name: 'Vikram Mehta',
        email: 'client1@devtrack.io',
        passwordHash: 'Password123',
        role: 'client',
        profile: { designation: 'VP Product — FinEdge Corp', department: 'FinEdge Corp' }
      },
      {
        name: 'Neha Joshi',
        email: 'client2@devtrack.io',
        passwordHash: 'Password123',
        role: 'client',
        profile: { designation: 'Product Lead — HealthSync', department: 'HealthSync' }
      }
    ]);

    const projects = await Project.create([
      {
        name: 'FinEdge Payment Gateway v2',
        key: 'FINPAY',
        description: 'Modernize payment authorization, settlement, and merchant reporting for FinEdge.',
        managerId: manager._id,
        clientId: client1._id,
        teamMembers: [developer1._id, developer2._id],
        startDate: daysFromNow(-90),
        deadline: daysFromNow(45),
        status: 'active'
      },
      {
        name: 'HealthSync Telehealth Portal',
        key: 'HLTH',
        description: 'Deliver secure appointment, care-plan, and follow-up workflows for HealthSync.',
        managerId: manager._id,
        clientId: client2._id,
        teamMembers: [developer1._id],
        startDate: daysFromNow(-60),
        deadline: daysFromNow(35),
        status: 'active'
      },
      {
        name: 'DevTrack Internal Observability CLI',
        key: 'CORE',
        description: 'Build an internal command-line tool for service health and release diagnostics.',
        managerId: manager._id,
        clientId: null,
        teamMembers: [developer2._id],
        startDate: daysFromNow(-45),
        deadline: daysFromNow(28),
        status: 'active'
      }
    ]);
    const [finpay, healthSync, core] = projects;

    const finpayTasks = await Task.create([
      makeTask(finpay._id, manager._id, developer1._id, {
        title: 'Implement idempotent payment authorization',
        description: 'Prevent duplicate charges when clients retry a payment request.',
        status: 'done',
        priority: 'high',
        dueInDays: -32,
        completedInDaysAgo: 35,
        estimatedHours: 12
      }),
      makeTask(finpay._id, manager._id, developer2._id, {
        title: 'Add settlement reconciliation endpoint',
        description: 'Expose daily settlement totals and reconciliation state to merchants.',
        status: 'done',
        dueInDays: -27,
        completedInDaysAgo: 30,
        estimatedHours: 10
      }),
      makeTask(finpay._id, manager._id, developer1._id, {
        title: 'Build merchant transaction export',
        description: 'Generate paginated CSV exports with stable sorting and filters.',
        status: 'done',
        dueInDays: -22,
        completedInDaysAgo: 25,
        estimatedHours: 8
      }),
      makeTask(finpay._id, manager._id, developer2._id, {
        title: 'Add payment event audit trail',
        description: 'Record authorization and settlement events for support investigations.',
        status: 'done',
        dueInDays: -17,
        completedInDaysAgo: 20,
        estimatedHours: 6
      }),
      makeTask(finpay._id, manager._id, developer1._id, {
        title: 'Document merchant webhook retries',
        description: 'Document retry timing, signatures, and duplicate-event handling.',
        status: 'done',
        dueInDays: -12,
        completedInDaysAgo: 15,
        estimatedHours: 3
      })
    ]);
    await assignTicketKeys(finpay, finpayTasks);

    const healthTasks = await Task.create([
      makeTask(healthSync._id, manager._id, developer1._id, {
        title: 'Create appointment availability API',
        description: 'Return provider availability with timezone-aware slot boundaries.',
        status: 'done',
        priority: 'high',
        dueInDays: -20,
        completedInDaysAgo: 23,
        estimatedHours: 10
      }),
      makeTask(healthSync._id, manager._id, developer1._id, {
        title: 'Add patient follow-up reminders',
        description: 'Queue care follow-ups after completed virtual appointments.',
        status: 'done',
        dueInDays: -12,
        completedInDaysAgo: 15,
        estimatedHours: 6
      }),
      makeTask(healthSync._id, manager._id, developer1._id, {
        title: 'Fix visit summary permission checks',
        description: 'Restrict visit summaries to the patient and assigned care team.',
        status: 'in_progress',
        priority: 'high',
        dueInDays: -3,
        estimatedHours: 12,
        statusChangedAt: new Date(Date.now() - 60 * 60 * 60 * 1000)
      }),
      makeTask(healthSync._id, manager._id, developer1._id, {
        title: 'Add provider handoff notes',
        description: 'Allow providers to share structured notes between appointments.',
        status: 'todo',
        dueInDays: 8,
        estimatedHours: 5,
        acceptanceCriteria: [
          {
            text: 'Handoff notes are visible to the receiving provider.',
            completed: true,
            completedAt: daysFromNow(-1),
            completedBy: developer1._id
          },
          {
            text: 'The note history records the author and timestamp.',
            completed: false
          }
        ]
      })
    ]);
    await assignTicketKeys(healthSync, healthTasks);

    const coreTasks = await Task.create([
      makeTask(core._id, manager._id, developer2._id, {
        title: 'Add service health command',
        description: 'Summarize dependency health and recent probe results.',
        status: 'done',
        dueInDays: -15,
        completedInDaysAgo: 18,
        estimatedHours: 7
      }),
      makeTask(core._id, manager._id, developer2._id, {
        title: 'Document CLI configuration precedence',
        description: 'Explain environment, config-file, and command-line precedence.',
        status: 'done',
        dueInDays: -10,
        completedInDaysAgo: 13,
        estimatedHours: 3
      }),
      makeTask(core._id, manager._id, developer2._id, {
        title: 'Repair Windows terminal output encoding',
        description: 'Keep diagnostic output readable in supported Windows terminals.',
        status: 'in_progress',
        priority: 'high',
        dueInDays: -8,
        estimatedHours: 14
      }),
      makeTask(core._id, manager._id, developer2._id, {
        title: 'Add structured JSON diagnostics',
        description: 'Provide machine-readable command output for CI consumers.',
        status: 'todo',
        dueInDays: -4,
        estimatedHours: 9
      }),
      makeTask(core._id, manager._id, developer2._id, {
        title: 'Harden retry behavior for health probes',
        description: 'Bound retries and report the last dependency failure clearly.',
        status: 'todo',
        dueInDays: -1,
        estimatedHours: 6,
        isBlocked: true,
        blockedReason: 'Waiting for Windows CI runners to reproduce the retry synchronization.'
      })
    ]);
    await assignTicketKeys(core, coreTasks);

    const finpayBugs = await Bug.create([
      {
        title: 'Merchant export filename omits date range',
        description: 'The export downloads, but the filename does not include the selected date range.',
        projectId: finpay._id,
        reportedBy: client1._id,
        assignedTo: developer1._id,
        severity: 'low',
        status: 'closed',
        reopenCount: 0,
        resolvedAt: daysFromNow(-24)
      },
      {
        title: 'Settlement summary uses stale display label',
        description: 'A completed settlement displays the previous batch label until refresh.',
        projectId: finpay._id,
        reportedBy: developer2._id,
        assignedTo: developer2._id,
        severity: 'medium',
        status: 'resolved',
        reopenCount: 0,
        resolvedAt: daysFromNow(-11)
      }
    ]);
    await assignTicketKeys(finpay, finpayBugs);

    const healthBugs = await Bug.create([
      {
        title: 'Visit summary visible after care-team reassignment',
        description: 'A former care-team member can still see the visit summary after reassignment.',
        projectId: healthSync._id,
        linkedTaskId: healthTasks[2]._id,
        reportedBy: client2._id,
        assignedTo: developer1._id,
        severity: 'high',
        status: 'reopened',
        reopenCount: 1,
        reopenHistory: [{
          reopenedBy: client2._id,
          reason: 'The access regression reproduced after the follow-up permission fix.',
          reopenedAt: daysFromNow(-2)
        }],
        resolvedAt: null
      },
      {
        title: 'Appointment reminder arrives late',
        description: 'A small number of reminders arrive several minutes after the scheduled time.',
        projectId: healthSync._id,
        reportedBy: client2._id,
        assignedTo: developer1._id,
        severity: 'medium',
        status: 'in_progress',
        reopenCount: 0,
        resolvedAt: null
      }
    ]);
    await assignTicketKeys(healthSync, healthBugs);

    const coreBugs = await Bug.create([
      {
        title: 'CLI exits successfully when a critical probe fails',
        description: 'The aggregate health command returns exit code zero despite a critical dependency failure.',
        projectId: core._id,
        reportedBy: manager._id,
        assignedTo: developer2._id,
        severity: 'critical',
        status: 'open',
        reopenCount: 0,
        resolvedAt: null
      },
      {
        title: 'Probe retry jitter is not applied on Windows',
        description: 'Repeated probe failures can synchronize retries on Windows hosts.',
        projectId: core._id,
        reportedBy: developer2._id,
        assignedTo: developer2._id,
        severity: 'low',
        status: 'reopened',
        reopenCount: 1,
        reopenHistory: [{
          reopenedBy: developer2._id,
          reason: 'The retry synchronization returned during the Windows regression run.',
          reopenedAt: daysFromNow(-3)
        }],
        resolvedAt: null
      }
    ]);
    await assignTicketKeys(core, coreBugs);

    const finpayReviews = await CodeReview.create([
      {
        projectId: finpay._id,
        taskId: finpayTasks[0]._id,
        requestedBy: developer1._id,
        reviewerId: manager._id,
        prLink: 'https://github.com/devtrack/finedge/pull/184',
        summary: 'Idempotency keys and duplicate authorization handling.',
        status: 'approved',
        reviewNotes: 'Approved after focused retry and duplicate-request coverage.',
        ...reviewDates(6, 3.5),
        turnaroundHours: 3.5
      },
      {
        projectId: finpay._id,
        taskId: finpayTasks[2]._id,
        requestedBy: developer2._id,
        reviewerId: manager._id,
        prLink: 'https://github.com/devtrack/finedge/pull/207',
        summary: 'Merchant export filtering and pagination.',
        status: 'approved',
        reviewNotes: 'Approved; the CSV ordering is stable across pages.',
        ...reviewDates(4, 5),
        turnaroundHours: 5
      }
    ]);

    const healthReviews = await CodeReview.create([
      {
        projectId: healthSync._id,
        taskId: healthTasks[0]._id,
        requestedBy: developer1._id,
        reviewerId: manager._id,
        prLink: 'https://github.com/devtrack/healthsync/pull/92',
        summary: 'Timezone handling for provider availability.',
        status: 'approved',
        reviewNotes: 'Approved after timezone-boundary tests were added.',
        ...reviewDates(9, 14),
        turnaroundHours: 14
      },
      {
        projectId: healthSync._id,
        taskId: healthTasks[2]._id,
        requestedBy: developer1._id,
        reviewerId: manager._id,
        prLink: 'https://github.com/devtrack/healthsync/pull/118',
        summary: 'Permission guard for visit summaries.',
        status: 'pending',
        submittedAt: daysFromNow(-1)
      }
    ]);

    const coreReviews = await CodeReview.create([
      {
        projectId: core._id,
        taskId: coreTasks[2]._id,
        requestedBy: developer2._id,
        reviewerId: manager._id,
        prLink: 'https://github.com/devtrack/observability-cli/pull/43',
        summary: 'Windows probe retry behavior.',
        status: 'pending',
        submittedAt: daysFromNow(-2)
      }
    ]);

    const releases = await Release.create([
      {
        projectId: finpay._id,
        version: 'v2.4.0',
        title: 'FinEdge payment gateway reliability release',
        releaseNotes: 'Includes idempotent authorization, merchant exports, and settlement reconciliation.',
        targetDate: daysFromNow(-9),
        status: 'released',
        approvedBy: manager._id,
        releasedAt: daysFromNow(-8),
        readinessSnapshot: {
          openCriticalBugs: 0,
          openHighBugs: 0,
          incompleteTasks: 0,
          pendingReviews: 0,
          isReady: true
        }
      },
      {
        projectId: healthSync._id,
        version: 'v1.2.0',
        title: 'HealthSync telehealth follow-up release',
        releaseNotes: 'Appointment follow-ups and visit-summary access improvements; permission regression remains open.',
        targetDate: daysFromNow(7),
        status: 'blocked',
        approvedBy: null,
        releasedAt: null,
        readinessSnapshot: {
          openCriticalBugs: 0,
          openHighBugs: 1,
          incompleteTasks: 2,
          pendingReviews: 1,
          isReady: false
        }
      },
      {
        projectId: core._id,
        version: 'v0.8.0',
        title: 'Observability CLI preview',
        releaseNotes: 'Preview build for health probes and structured diagnostics; critical exit-code issue blocks release.',
        targetDate: daysFromNow(12),
        status: 'blocked',
        approvedBy: null,
        releasedAt: null,
        readinessSnapshot: {
          openCriticalBugs: 1,
          openHighBugs: 0,
          incompleteTasks: 3,
          pendingReviews: 1,
          isReady: false
        }
      }
    ]);

    const comments = await Comment.create([
      {
        projectId: finpay._id,
        entityType: 'task',
        entityId: finpayTasks[0]._id,
        authorId: manager._id,
        body: 'Authorization retries now return the original transaction result.'
      },
      {
        projectId: finpay._id,
        entityType: 'bug',
        entityId: finpayBugs[0]._id,
        authorId: client1._id,
        body: 'The date range is now included in the exported filename. Thanks for the quick fix.'
      },
      {
        projectId: healthSync._id,
        entityType: 'task',
        entityId: healthTasks[2]._id,
        authorId: developer1._id,
        body: 'I am testing the reassignment flow against both the patient and care-team views.'
      },
      {
        projectId: healthSync._id,
        entityType: 'bug',
        entityId: healthBugs[0]._id,
        authorId: client2._id,
        body: 'The issue is reproducible with a user removed from the care team.'
      },
      {
        projectId: healthSync._id,
        entityType: 'release',
        entityId: releases[1]._id,
        authorId: manager._id,
        body: 'Keep this release blocked until the permission regression and pending review are resolved.'
      },
      {
        projectId: core._id,
        entityType: 'task',
        entityId: coreTasks[2]._id,
        authorId: developer2._id,
        body: 'The retry path is under test on Windows and Linux before the fix is merged.'
      },
      {
        projectId: core._id,
        entityType: 'bug',
        entityId: coreBugs[0]._id,
        authorId: manager._id,
        body: 'This blocks the preview release; verify the process exit code in CI.'
      }
    ]);

    const activityRows = [];
    addActivity(activityRows, finpay, manager, 'project_created', 'project', finpay._id, 80);
    addActivity(activityRows, finpay, developer1, 'task_completed', 'task', finpayTasks[0]._id, 40);
    addActivity(activityRows, finpay, client1, 'bug_reported', 'bug', finpayBugs[0]._id, 30);
    addActivity(activityRows, finpay, developer1, 'review_requested', 'review', finpayReviews[0]._id, 12);
    addActivity(activityRows, finpay, manager, 'review_decision', 'review', finpayReviews[0]._id, 11);
    addActivity(activityRows, finpay, manager, 'release_status_updated', 'release', releases[0]._id, 8, { status: 'released' });
    addActivity(activityRows, finpay, manager, 'comment_added', 'task', finpayTasks[0]._id, 2);

    addActivity(activityRows, healthSync, manager, 'project_created', 'project', healthSync._id, 55);
    addActivity(activityRows, healthSync, developer1, 'task_completed', 'task', healthTasks[0]._id, 25);
    addActivity(activityRows, healthSync, client2, 'bug_reported', 'bug', healthBugs[0]._id, 14);
    addActivity(activityRows, healthSync, client2, 'bug_reopened', 'bug', healthBugs[0]._id, 6, { reopenCount: 1 });
    addActivity(activityRows, healthSync, developer1, 'review_requested', 'review', healthReviews[1]._id, 3);
    addActivity(activityRows, healthSync, manager, 'review_decision', 'review', healthReviews[0]._id, 2, { status: 'approved' });
    addActivity(activityRows, healthSync, manager, 'release_status_updated', 'release', releases[1]._id, 1, { status: 'blocked' });
    addActivity(activityRows, healthSync, client2, 'comment_added', 'bug', healthBugs[0]._id, 0.5);

    addActivity(activityRows, core, manager, 'project_created', 'project', core._id, 40);
    addActivity(activityRows, core, developer2, 'task_completed', 'task', coreTasks[0]._id, 20);
    addActivity(activityRows, core, manager, 'bug_reported', 'bug', coreBugs[0]._id, 12);
    addActivity(activityRows, core, developer2, 'bug_reopened', 'bug', coreBugs[1]._id, 7, { reopenCount: 1 });
    addActivity(activityRows, core, developer2, 'review_requested', 'review', coreReviews[0]._id, 3);
    addActivity(activityRows, core, manager, 'release_status_updated', 'release', releases[2]._id, 2, { status: 'blocked' });
    addActivity(activityRows, core, manager, 'comment_added', 'bug', coreBugs[0]._id, 0.25);

    await ActivityLog.insertMany(activityRows);

    const demoNotifications = await Notification.create([
      {
        recipientId: admin._id,
        actorId: manager._id,
        type: 'task_auto_completed',
        message: 'FINPAY-1 was automatically completed after review approval.',
        entityType: 'task',
        entityId: finpayTasks[0]._id,
        projectId: finpay._id,
        ticketKey: finpayTasks[0].ticketKey,
        isRead: false,
        createdAt: daysFromNow(-1)
      },
      {
        recipientId: manager._id,
        actorId: developer2._id,
        type: 'task_blocked',
        message: `${coreTasks[4].ticketKey} has been flagged as blocked.`,
        entityType: 'task',
        entityId: coreTasks[4]._id,
        projectId: core._id,
        ticketKey: coreTasks[4].ticketKey,
        isRead: true,
        readAt: daysFromNow(-1),
        createdAt: daysFromNow(-2)
      },
      {
        recipientId: developer1._id,
        actorId: manager._id,
        type: 'task_assigned',
        message: `You were assigned ${healthTasks[3].ticketKey}: ${healthTasks[3].title}`,
        entityType: 'task',
        entityId: healthTasks[3]._id,
        projectId: healthSync._id,
        ticketKey: healthTasks[3].ticketKey,
        isRead: false,
        createdAt: daysFromNow(-0.5)
      },
      {
        recipientId: developer2._id,
        actorId: manager._id,
        type: 'bug_reported',
        message: `${coreBugs[0].ticketKey} was reported: ${coreBugs[0].title}`,
        entityType: 'bug',
        entityId: coreBugs[0]._id,
        projectId: core._id,
        ticketKey: coreBugs[0].ticketKey,
        isRead: true,
        readAt: daysFromNow(-3),
        createdAt: daysFromNow(-4)
      }
    ]);

    const projectDhs = await Promise.all(projects.map(async (project) => {
      const { dhs, healthBand } = await calculateProjectDHS(project._id);
      return { key: project.key, dhs, healthBand };
    }));

    const summary = collections.map(({ name }, index) => ({
      Collection: name,
      Inserted: [
        6,
        projects.length,
        finpayTasks.length + healthTasks.length + coreTasks.length,
        finpayBugs.length + healthBugs.length + coreBugs.length,
        finpayReviews.length + healthReviews.length + coreReviews.length,
        releases.length,
        comments.length,
        activityRows.length,
        demoNotifications.length
      ][index]
    }));

    console.log('Seeded demo collection counts:');
    console.table(summary);
    console.log('Seeded project delivery health:');
    console.table(projectDhs);
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase()
  .then(() => {
    console.log('Demo seed completed successfully.');
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('Demo seed failed:', error);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.exit(1);
  });
