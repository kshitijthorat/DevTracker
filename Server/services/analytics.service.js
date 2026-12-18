const mongoose = require('mongoose');
const Bug = require('../models/Bug');
const CodeReview = require('../models/CodeReview');
const Project = require('../models/Project');
const Release = require('../models/Release');
const Task = require('../models/Task');
const User = require('../models/User');
const { canUserAccessProject } = require('../middleware/projectAccess.middleware');
const { getFlowMetrics } = require('./flowMetrics.service');
const STALLED_HOURS = Number(process.env.STALLED_HOURS) || 48;

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Returns all projects accessible to the authenticated user based on their role.
 */
async function getAccessibleProjects(currentUser) {
  let filter;
  if (currentUser.role === 'admin') {
    filter = {};
  } else if (currentUser.role === 'manager') {
    filter = { managerId: currentUser._id };
  } else if (currentUser.role === 'developer') {
    filter = { teamMembers: currentUser._id };
  } else if (currentUser.role === 'client') {
    filter = { clientId: currentUser._id };
  } else {
    throw httpError(403, 'Access denied for this role');
  }

  return Project.find(filter)
    .populate([
      { path: 'managerId', select: 'name email role profile' },
      { path: 'clientId', select: 'name email role profile' },
      { path: 'teamMembers', select: 'name email role profile' }
    ])
    .sort({ createdAt: -1 });
}

async function computeProjectAnalyticsInternal(projectId) {
  const now = new Date();
  const [tasks, bugs, reviews] = await Promise.all([
    Task.find({ projectId }).select('status dueDate'),
    Bug.find({ projectId }).select('status severity reopenCount'),
    CodeReview.find({ projectId }).select('status turnaroundHours')
  ]);

  const tasksByStatus = { todo: 0, in_progress: 0, in_review: 0, done: 0 };
  let completedTasks = 0;
  let overdueTasks = 0;

  for (const task of tasks) {
    if (Object.prototype.hasOwnProperty.call(tasksByStatus, task.status)) {
      tasksByStatus[task.status] += 1;
    }
    if (task.status === 'done') {
      completedTasks += 1;
    } else if (task.dueDate && new Date(task.dueDate) < now) {
      overdueTasks += 1;
    }
  }
  const totalTasks = tasks.length;

  const bugsBySeverity = { low: 0, medium: 0, high: 0, critical: 0 };
  const openBugStatuses = new Set(['open', 'in_progress', 'reopened']);
  let openBugs = 0;
  let openCriticalBugs = 0;
  let openHighBugs = 0;
  let reopenedBugs = 0;

  for (const bug of bugs) {
    if (Object.prototype.hasOwnProperty.call(bugsBySeverity, bug.severity)) {
      bugsBySeverity[bug.severity] += 1;
    }
    if (openBugStatuses.has(bug.status)) {
      openBugs += 1;
      if (bug.severity === 'critical') openCriticalBugs += 1;
      if (bug.severity === 'high') openHighBugs += 1;
    }
    if (Number(bug.reopenCount) > 0) {
      reopenedBugs += 1;
    }
  }
  const totalBugs = bugs.length;

  const completedReviews = reviews.filter(
    (rev) => rev.turnaroundHours !== null && rev.turnaroundHours !== undefined
  );
  const turnaroundSum = completedReviews.reduce(
    (sum, rev) => sum + Number(rev.turnaroundHours || 0),
    0
  );
  const avgTurnaroundHours =
    completedReviews.length === 0
      ? 0
      : Number((turnaroundSum / completedReviews.length).toFixed(2));
  const pendingReviews = reviews.filter((rev) => rev.status !== 'approved').length;

  const taskScore =
    totalTasks === 0 ? 100 : clampScore((completedTasks / totalTasks) * 100);
  const onTimeScore =
    totalTasks === 0 ? 100 : clampScore(100 - (overdueTasks / totalTasks) * 100);
  const bugScore = clampScore(
    100 - (openCriticalBugs * 20 + openHighBugs * 10 + reopenedBugs * 15)
  );
  const reviewScore =
    completedReviews.length === 0
      ? 100
      : avgTurnaroundHours <= 24
        ? 100
        : avgTurnaroundHours >= 96
          ? 0
          : clampScore(100 - ((avgTurnaroundHours - 24) / 72) * 100);

  const dhs = Math.round(
    0.4 * taskScore + 0.2 * onTimeScore + 0.25 * bugScore + 0.15 * reviewScore
  );

  const insufficientData =
    totalTasks === 0 &&
    totalBugs === 0 &&
    completedReviews.length === 0 &&
    pendingReviews === 0;

  const healthBand = insufficientData
    ? 'Baseline'
    : dhs >= 80
      ? 'Healthy'
      : dhs >= 60
        ? 'Moderate Risk'
        : 'At Risk';

  return {
    dhs,
    healthBand,
    insufficientData,
    breakdown: {
      taskScore,
      onTimeScore,
      bugScore,
      reviewScore
    },
    metrics: {
      totalTasks,
      completedTasks,
      overdueTasks,
      tasksByStatus,
      totalBugs,
      openCriticalBugs,
      openHighBugs,
      reopenedBugs,
      bugsBySeverity,
      avgTurnaroundHours,
      pendingReviews
    },
    internal: {
      openBugs,
      completedReviewsCount: completedReviews.length,
      turnaroundSum
    }
  };
}

/**
 * Computes the Delivery Health Score (DHS), sub-score breakdown, and metrics for a single project.
 */
async function calculateProjectDHS(projectId) {
  const { dhs, healthBand, insufficientData, breakdown, metrics } =
    await computeProjectAnalyticsInternal(projectId);
  return { dhs, healthBand, insufficientData, breakdown, metrics };
}

/**
 * Resolves either a single validated accessible project or all accessible projects.
 */
async function resolveScopedProjects(currentUser, projectId) {
  if (projectId) {
    if (!mongoose.isValidObjectId(projectId)) {
      throw httpError(400, 'Project ID must be a valid MongoDB ID');
    }
    const project = await Project.findById(projectId).populate([
      { path: 'managerId', select: 'name email role profile' },
      { path: 'clientId', select: 'name email role profile' },
      { path: 'teamMembers', select: 'name email role profile' }
    ]);
    if (!project) {
      throw httpError(404, 'Project not found');
    }
    if (!canUserAccessProject(currentUser, project)) {
      throw httpError(403, 'Access denied for this project');
    }
    return [project];
  }

  return getAccessibleProjects(currentUser);
}

/**
 * Aggregates overview delivery metrics and per-project DHS across accessible projects.
 */
async function getDashboardAnalytics(currentUser, { range = '90d' } = {}) {
  const projects = await getAccessibleProjects(currentUser);
  const perProjectResults = await Promise.all(
    projects.map(async (project) => {
      const result = await computeProjectAnalyticsInternal(project._id);
      return { project, result };
    })
  );

  let totalTasks = 0;
  let completedTasks = 0;
  let overdueCount = 0;
  let totalBugs = 0;
  let openBugs = 0;
  let reopenedBugs = 0;
  let totalCompletedReviews = 0;
  let totalTurnaroundSum = 0;
  let pendingReviews = 0;

  const tasksByStatus = { todo: 0, in_progress: 0, in_review: 0, done: 0 };
  const bugsBySeverity = { low: 0, medium: 0, high: 0, critical: 0 };

  const projectSummaries = perProjectResults.map(({ project, result }) => {
    const m = result.metrics;
    const internal = result.internal;
    totalTasks += m.totalTasks;
    completedTasks += m.completedTasks;
    overdueCount += m.overdueTasks;
    totalBugs += m.totalBugs;
    openBugs += internal.openBugs;
    reopenedBugs += m.reopenedBugs;
    totalCompletedReviews += internal.completedReviewsCount;
    totalTurnaroundSum += internal.turnaroundSum;
    pendingReviews += m.pendingReviews;

    for (const key of Object.keys(tasksByStatus)) {
      tasksByStatus[key] += m.tasksByStatus[key] || 0;
    }
    for (const key of Object.keys(bugsBySeverity)) {
      bugsBySeverity[key] += m.bugsBySeverity[key] || 0;
    }

    return {
      _id: project._id,
      name: project.name,
      key: project.key,
      status: project.status,
      deadline: project.deadline,
      dhs: result.dhs,
      healthBand: result.healthBand,
      insufficientData: result.insufficientData,
      breakdown: result.breakdown,
      metrics: m
    };
  });

  const evaluatedProjects = projectSummaries.filter((p) => !p.insufficientData);
  const dhsPool =
    evaluatedProjects.length > 0 ? evaluatedProjects : projectSummaries;

  const averageDhs =
    dhsPool.length === 0
      ? 0
      : Math.round(dhsPool.reduce((sum, p) => sum + p.dhs, 0) / dhsPool.length);

  const avgBreakdown =
    dhsPool.length === 0
      ? { taskScore: 100, onTimeScore: 100, bugScore: 100, reviewScore: 100 }
      : {
          taskScore: Math.round(
            dhsPool.reduce((s, p) => s + p.breakdown.taskScore, 0) / dhsPool.length
          ),
          onTimeScore: Math.round(
            dhsPool.reduce((s, p) => s + p.breakdown.onTimeScore, 0) / dhsPool.length
          ),
          bugScore: Math.round(
            dhsPool.reduce((s, p) => s + p.breakdown.bugScore, 0) / dhsPool.length
          ),
          reviewScore: Math.round(
            dhsPool.reduce((s, p) => s + p.breakdown.reviewScore, 0) / dhsPool.length
          )
        };

  const insufficientData =
    projectSummaries.length === 0 || evaluatedProjects.length === 0;

  const healthBand = insufficientData
    ? 'Baseline'
    : averageDhs >= 80
      ? 'Healthy'
      : averageDhs >= 60
        ? 'Moderate Risk'
        : 'At Risk';

  const completionRate =
    totalTasks === 0 ? 0 : Number(((completedTasks / totalTasks) * 100).toFixed(1));
  const bugReopenRate =
    totalBugs === 0 ? 0 : Number(((reopenedBugs / totalBugs) * 100).toFixed(1));
  const avgReviewTurnaroundHours =
    totalCompletedReviews === 0
      ? 0
      : Number((totalTurnaroundSum / totalCompletedReviews).toFixed(2));
  const flow = await getFlowMetrics(projectSummaries.map((project) => project._id), range);

  return {
    overview: {
      totalProjects: projectSummaries.length,
      evaluatedProjects: evaluatedProjects.length,
      averageDhs,
      healthBand,
      insufficientData,
      breakdown: avgBreakdown,
      totalTasks,
      completedTasks,
      completionRate,
      overdueCount,
      tasksByStatus,
      totalBugs,
      openBugs,
      reopenedBugs,
      bugReopenRate,
      bugsBySeverity,
      pendingReviews,
      avgReviewTurnaroundHours
    },
    projects: projectSummaries,
    flow
  };
}

/**
 * Returns detailed project metadata and DHS calculation for a single accessible project.
 */
async function getProjectAnalytics(projectId, currentUser, { range = '90d' } = {}) {
  const [project] = await resolveScopedProjects(currentUser, projectId);
  const [dhsData, flow] = await Promise.all([
    calculateProjectDHS(project._id),
    getFlowMetrics([project._id], range)
  ]);

  return {
    project,
    ...dhsData,
    flow
  };
}

/**
 * Aggregates active tasks, active bugs, estimated hours, and overload flags per developer.
 */
async function getWorkloadAnalytics(currentUser, { projectId } = {}) {
  if (!['admin', 'manager'].includes(currentUser.role)) {
    throw httpError(403, 'Access denied for this role');
  }

  const projects = await resolveScopedProjects(currentUser, projectId);
  const projectIds = projects.map((p) => p._id);

  const [activeTasks, activeBugs, allDevelopers] = await Promise.all([
    Task.find({
      projectId: { $in: projectIds },
      status: { $ne: 'done' },
      assignedTo: { $ne: null }
    }).select('assignedTo estimatedHours isBlocked status statusChangedAt ticketKey updatedAt createdAt'),
    Bug.find({
      projectId: { $in: projectIds },
      status: { $in: ['open', 'in_progress', 'reopened'] },
      assignedTo: { $ne: null }
    }).select('assignedTo'),
    User.find({ role: 'developer', isActive: true })
      .select('name email role profile')
      .sort({ name: 1 })
  ]);

  const memberIdSet = new Set();
  for (const proj of projects) {
    for (const member of proj.teamMembers || []) {
      memberIdSet.add(String(member._id || member));
    }
  }
  for (const task of activeTasks) {
    memberIdSet.add(String(task.assignedTo));
  }
  for (const bug of activeBugs) {
    memberIdSet.add(String(bug.assignedTo));
  }

  // If scoped to a project or manager, show relevant team developers; admins globally see all active developers.
  const developers =
    currentUser.role === 'admin' && !projectId
      ? allDevelopers
      : allDevelopers.filter((dev) => memberIdSet.has(String(dev._id)));

  const workloadMap = new Map();
  for (const dev of developers) {
    workloadMap.set(String(dev._id), {
      developerId: dev._id,
      name: dev.name,
      email: dev.email,
      profile: dev.profile,
      activeTasks: 0,
      activeBugs: 0,
      estimatedHours: 0,
      blockedCount: 0,
      stalledCount: 0
    });
  }

  for (const task of activeTasks) {
    const key = String(task.assignedTo);
    if (!workloadMap.has(key)) continue;
    const entry = workloadMap.get(key);
    entry.activeTasks += 1;
    if (task.isBlocked) entry.blockedCount += 1;
    if (!task.isBlocked && ['in_progress', 'in_review'].includes(task.status)) {
      const reference = task.statusChangedAt || task.updatedAt || task.createdAt;
      if ((Date.now() - new Date(reference).getTime()) / 3600000 > STALLED_HOURS) {
        entry.stalledCount += 1;
      }
    }
    entry.estimatedHours = Number(
      (entry.estimatedHours + Number(task.estimatedHours || 0)).toFixed(1)
    );
  }

  for (const bug of activeBugs) {
    const key = String(bug.assignedTo);
    if (!workloadMap.has(key)) continue;
    workloadMap.get(key).activeBugs += 1;
  }

  const workload = Array.from(workloadMap.values()).map((entry) => {
    const totalActiveItems = entry.activeTasks + entry.activeBugs;
    const isOverloaded = totalActiveItems > 5 || entry.estimatedHours > 30;
    return {
      ...entry,
      totalActiveItems,
      isOverloaded
    };
  });

  workload.sort(
    (a, b) =>
      b.totalActiveItems - a.totalActiveItems || b.estimatedHours - a.estimatedHours
  );

  return {
    scope: projectId ? 'project' : 'accessible_projects',
    overloadedCount: workload.filter((w) => w.isOverloaded).length,
    workload
  };
}

/**
 * Aggregates bug reopen rate, severity distribution, review turnaround, and release readiness.
 */
async function getQualityAnalytics(currentUser, { projectId } = {}) {
  const projects = await resolveScopedProjects(currentUser, projectId);
  const projectIds = projects.map((p) => p._id);

  const [bugs, reviews, openReviews, releases] = await Promise.all([
    Bug.find({ projectId: { $in: projectIds } }).select('status severity reopenCount'),
    CodeReview.find({ projectId: { $in: projectIds } }).select('status turnaroundHours'),
    CodeReview.find({
      projectId: { $in: projectIds },
      status: { $in: ['pending', 'changes_requested'] }
    })
      .populate([
        { path: 'taskId', select: 'title ticketKey' },
        { path: 'projectId', select: 'key' },
        { path: 'reviewerId', select: 'name' }
      ])
      .select('taskId projectId reviewerId status submittedAt'),
    Release.find({ projectId: { $in: projectIds } })
      .populate({ path: 'projectId', select: 'name key' })
      .select('projectId version title status targetDate readinessSnapshot')
      .sort({ targetDate: 1 })
  ]);

  const severityDistribution = { low: 0, medium: 0, high: 0, critical: 0 };
  const reopenedBySeverity = { low: 0, medium: 0, high: 0, critical: 0 };
  let reopenedBugs = 0;

  for (const bug of bugs) {
    if (Object.prototype.hasOwnProperty.call(severityDistribution, bug.severity)) {
      severityDistribution[bug.severity] += 1;
    }
    if (Number(bug.reopenCount) > 0) {
      reopenedBugs += 1;
      if (Object.prototype.hasOwnProperty.call(reopenedBySeverity, bug.severity)) {
        reopenedBySeverity[bug.severity] += 1;
      }
    }
  }

  const totalBugs = bugs.length;
  const bugReopenRate =
    totalBugs === 0 ? 0 : Number(((reopenedBugs / totalBugs) * 100).toFixed(1));

  const reviewStatusBreakdown = { pending: 0, changes_requested: 0, approved: 0 };
  let turnaroundCount = 0;
  let turnaroundSum = 0;

  for (const review of reviews) {
    if (Object.prototype.hasOwnProperty.call(reviewStatusBreakdown, review.status)) {
      reviewStatusBreakdown[review.status] += 1;
    }
    if (review.turnaroundHours !== null && review.turnaroundHours !== undefined) {
      turnaroundCount += 1;
      turnaroundSum += Number(review.turnaroundHours || 0);
    }
  }

  const avgReviewTurnaroundHours =
    turnaroundCount === 0 ? 0 : Number((turnaroundSum / turnaroundCount).toFixed(2));

  const releaseByStatus = {
    draft: 0,
    ready_for_review: 0,
    approved: 0,
    released: 0,
    blocked: 0
  };
  let readyReleases = 0;

  for (const release of releases) {
    if (Object.prototype.hasOwnProperty.call(releaseByStatus, release.status)) {
      releaseByStatus[release.status] += 1;
    }
    if (release.readinessSnapshot?.isReady) {
      readyReleases += 1;
    }
  }

  const REVIEW_SLA_HOURS = Number(process.env.REVIEW_SLA_HOURS) || 24;
  const reviewQueueItems = openReviews.map((review) => {
    const ageHours = (Date.now() - new Date(review.submittedAt).getTime()) / 3600000;
    return {
      id: review._id,
      ticketKey: review.taskId?.ticketKey || null,
      taskTitle: review.taskId?.title || 'Task',
      projectKey: review.projectId?.key || null,
      reviewerName: review.reviewerId?.name || 'Unassigned',
      status: review.status,
      ageHours: Number(ageHours.toFixed(1)),
      isSlow: ageHours > REVIEW_SLA_HOURS
    };
  }).sort((a, b) => b.ageHours - a.ageHours);

  const ages = reviewQueueItems.map((item) => item.ageHours);
  const reviewQueue = {
    pendingCount: reviewQueueItems.length,
    avgPendingAgeHours: ages.length
      ? Number((ages.reduce((sum, age) => sum + age, 0) / ages.length).toFixed(1))
      : 0,
    oldestPendingHours: ages.length ? Number(Math.max(...ages).toFixed(1)) : 0,
    slowPendingCount: reviewQueueItems.filter((item) => item.isSlow).length,
    items: reviewQueueItems.slice(0, 10)
  };

  return {
    totalBugs,
    reopenedBugs,
    bugReopenRate,
    severityDistribution,
    reopenedBySeverity,
    totalReviews: reviews.length,
    reviewStatusBreakdown,
    avgReviewTurnaroundHours,
    reviewQueue,
    releaseReadinessSummary: {
      totalReleases: releases.length,
      readyReleases,
      byStatus: releaseByStatus,
      releases: releases.map((r) => ({
        _id: r._id,
        version: r.version,
        title: r.title,
        status: r.status,
        targetDate: r.targetDate,
        project: r.projectId,
        readinessSnapshot: r.readinessSnapshot
      }))
    }
  };
}

async function getMyImpact(currentUser, { range = '90d' } = {}) {
  if (currentUser.role !== 'developer') {
    throw httpError(403, 'Forbidden');
  }
  if (!['30d', '90d', 'all'].includes(range)) {
    throw httpError(400, 'Range must be 30d, 90d, or all');
  }
  const now = new Date();
  let startDate = null;
  if (range === '30d') startDate = new Date(now.getTime() - 30 * 24 * 3600000);
  if (range === '90d') startDate = new Date(now.getTime() - 90 * 24 * 3600000);

  const [tasksCompleted, bugsResolved, reviewsCompleted, activeTasks, activeBugs] = await Promise.all([
    Task.find({
      assignedTo: currentUser._id,
      status: 'done',
      completedAt: { $ne: null, ...(startDate ? { $gte: startDate, $lte: now } : {}) }
    }).select('title ticketKey dueDate completedAt'),
    Bug.find({
      assignedTo: currentUser._id,
      status: { $in: ['resolved', 'closed'] },
      ...(startDate ? {
        $expr: {
          $and: [
            { $gte: [{ $ifNull: ['$resolvedAt', '$updatedAt'] }, startDate] },
            { $lte: [{ $ifNull: ['$resolvedAt', '$updatedAt'] }, now] }
          ]
        }
      } : {})
    }).select('title ticketKey resolvedAt updatedAt status'),
    CodeReview.find({
      reviewerId: currentUser._id,
      status: { $in: ['approved', 'changes_requested'] },
      reviewedAt: { $ne: null, ...(startDate ? { $gte: startDate, $lte: now } : {}) }
    }).select('taskId projectId status reviewedAt turnaroundHours').populate({ path: 'taskId', select: 'ticketKey title' }),
    Task.find({
      assignedTo: currentUser._id,
      status: { $ne: 'done' }
    }).select('estimatedHours'),
    Bug.find({
      assignedTo: currentUser._id,
      status: { $in: ['open', 'in_progress', 'reopened'] }
    }).select('_id')
  ]);

  const onTimeCount = tasksCompleted.filter((task) =>
    !task.dueDate || new Date(task.completedAt) <= new Date(task.dueDate)
  ).length;
  const onTimePercent = tasksCompleted.length === 0
    ? 100
    : Number(((onTimeCount / tasksCompleted.length) * 100).toFixed(1));

  const reviewTurnarounds = reviewsCompleted
    .map((review) => Number(review.turnaroundHours))
    .filter((value) => Number.isFinite(value));
  const avgReviewTurnaroundHours = reviewTurnarounds.length
    ? Number((reviewTurnarounds.reduce((sum, value) => sum + value, 0) / reviewTurnarounds.length).toFixed(1))
    : 0;

  const estimatedHours = activeTasks.reduce(
    (sum, task) => sum + Number(task.estimatedHours || 0),
    0
  );
  const recentItems = [
    ...tasksCompleted.map((task) => ({
      ticketKey: task.ticketKey,
      title: task.title,
      type: 'task',
      date: task.completedAt
    })),
    ...bugsResolved.map((bug) => ({
      ticketKey: bug.ticketKey,
      title: bug.title,
      type: 'bug',
      date: bug.resolvedAt || bug.updatedAt
    })),
    ...reviewsCompleted.map((review) => ({
      ticketKey: review.taskId?.ticketKey || null,
      title: 'Code review',
      type: 'review',
      date: review.reviewedAt
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

  return {
    range,
    tasksCompleted: tasksCompleted.length,
    onTimePercent,
    bugsResolved: bugsResolved.length,
    reviewsCompleted: reviewsCompleted.length,
    avgReviewTurnaroundHours,
    currentWorkload: {
      activeItems: activeTasks.length + activeBugs.length,
      estimatedHours: Number(estimatedHours.toFixed(1))
    },
    recentItems
  };
}

function escapeCsvField(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

async function getMyImpactCsv(currentUser, { range = '90d' } = {}) {
  if (currentUser.role !== 'developer') {
    throw httpError(403, 'Forbidden');
  }
  if (!['30d', '90d', 'all'].includes(range)) {
    throw httpError(400, 'Range must be 30d, 90d, or all');
  }
  const now = new Date();
  const startDate = range === 'all'
    ? null
    : new Date(now.getTime() - (range === '30d' ? 30 : 90) * 24 * 3600000);
  const windowFilter = startDate
    ? { $gte: startDate, $lte: now }
    : { $exists: true };

  const [tasks, bugs, reviews] = await Promise.all([
    Task.find({ assignedTo: currentUser._id, status: 'done', completedAt: windowFilter })
      .select('title ticketKey status completedAt'),
    Bug.find({
      assignedTo: currentUser._id,
      status: { $in: ['resolved', 'closed'] },
      ...(startDate ? {
        $expr: {
          $and: [
            { $gte: [{ $ifNull: ['$resolvedAt', '$updatedAt'] }, startDate] },
            { $lte: [{ $ifNull: ['$resolvedAt', '$updatedAt'] }, now] }
          ]
        }
      } : {})
    }).select('title ticketKey status resolvedAt updatedAt'),
    CodeReview.find({
      reviewerId: currentUser._id,
      status: { $in: ['approved', 'changes_requested'] },
      reviewedAt: windowFilter
    }).select('status reviewedAt turnaroundHours taskId').populate({ path: 'taskId', select: 'ticketKey title' })
  ]);

  const rows = [
    ['Type', 'TicketKey', 'Title', 'Status', 'CompletedDate', 'Metric'],
    ...tasks.map((task) => ['task', task.ticketKey || '', task.title, task.status, task.completedAt?.toISOString() || '', 'completed']),
    ...bugs.map((bug) => ['bug', bug.ticketKey || '', bug.title, bug.status, (bug.resolvedAt || bug.updatedAt)?.toISOString() || '', 'resolved']),
    ...reviews.map((review) => [
      'review',
      review.taskId?.ticketKey || '',
      review.taskId?.title || 'Code review',
      review.status,
      review.reviewedAt?.toISOString() || '',
      `${review.turnaroundHours ?? 0}h`
    ])
  ];
  return rows.map((row) => row.map(escapeCsvField).join(',')).join('\r\n') + '\r\n';
}

module.exports = {
  getAccessibleProjects,
  calculateProjectDHS,
  getDashboardAnalytics,
  getProjectAnalytics,
  getWorkloadAnalytics,
  getQualityAnalytics,
  getMyImpact,
  getMyImpactCsv
};
