const mongoose = require('mongoose');
const CodeReview = require('../models/CodeReview');
const Project = require('../models/Project');
const Task = require('../models/Task');
const { canUserAccessProject } = require('../middleware/projectAccess.middleware');
const { logActivity } = require('./activityLog.service');

const reviewStatuses = ['pending', 'changes_requested', 'approved'];
const decisionStatuses = ['changes_requested', 'approved'];
const reviewPopulate = [
  { path: 'projectId', select: 'name key' },
  { path: 'taskId', select: 'title status assignedTo' },
  { path: 'requestedBy', select: 'name email role profile' },
  { path: 'reviewerId', select: 'name email role profile' }
];

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function idsEqual(left, right) {
  return Boolean(left && right && String(left._id || left) === String(right._id || right));
}

async function getProjectForReview(review) {
  const project = await Project.findById(review.projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  return project;
}

async function getAccessibleProjectIds(currentUser) {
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

  const projects = await Project.find(filter).select('_id');
  return projects.map((project) => project._id);
}

async function createReview(data, currentUser) {
  if (!mongoose.isValidObjectId(data.reviewerId)) {
    throw httpError(400, 'Reviewer ID must be a valid MongoDB ID');
  }

  const task = await Task.findById(data.taskId);
  if (!task) {
    throw httpError(404, 'Task not found');
  }
  const project = await Project.findById(task.projectId);
  if (!project) {
    throw httpError(404, 'Project not found');
  }
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this project');
  }
  if (idsEqual(data.reviewerId, currentUser._id)) {
    throw httpError(400, 'You cannot assign yourself as the code reviewer');
  }

  const reviewerIsManager = idsEqual(project.managerId, data.reviewerId);
  const reviewerIsMember = project.teamMembers.some((member) => idsEqual(member, data.reviewerId));
  if (!reviewerIsManager && !reviewerIsMember) {
    throw httpError(400, 'Reviewer must be the project manager or a team member');
  }

  const review = await CodeReview.create({
    projectId: project._id,
    taskId: task._id,
    requestedBy: currentUser._id,
    reviewerId: data.reviewerId,
    prLink: data.prLink,
    summary: data.summary,
    submittedAt: new Date()
  });

  if (['in_progress', 'todo'].includes(task.status)) {
    task.status = 'in_review';
    await task.save();
  }

  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'review_requested',
    entityType: 'review',
    entityId: review._id,
    metadata: { taskId: task._id, reviewerId: data.reviewerId }
  });
  return review.populate(reviewPopulate);
}

async function getReviews(currentUser, { projectId, status, reviewerId } = {}) {
  if (status !== undefined && status !== '' && !reviewStatuses.includes(status)) {
    throw httpError(400, 'Review status is invalid');
  }
  if (
    reviewerId !== undefined &&
    reviewerId !== '' &&
    !mongoose.isValidObjectId(reviewerId)
  ) {
    throw httpError(400, 'Reviewer ID must be a valid MongoDB ID');
  }

  const filter = {};
  if (projectId) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw httpError(404, 'Project not found');
    }
    if (!canUserAccessProject(currentUser, project)) {
      throw httpError(403, 'Access denied for this project');
    }
    filter.projectId = project._id;
  } else {
    filter.projectId = { $in: await getAccessibleProjectIds(currentUser) };
  }
  if (status) {
    filter.status = status;
  }
  if (reviewerId) {
    filter.reviewerId = reviewerId;
  }

  return CodeReview.find(filter).populate(reviewPopulate).sort({ createdAt: -1 });
}

async function submitReviewDecision(reviewId, { status, reviewNotes }, currentUser) {
  const review = await CodeReview.findById(reviewId);
  if (!review) {
    throw httpError(404, 'Review not found');
  }
  const project = await getProjectForReview(review);

  if (
    currentUser.role !== 'admin' &&
    !idsEqual(project.managerId, currentUser._id) &&
    !idsEqual(review.reviewerId, currentUser._id)
  ) {
    throw httpError(403, 'You cannot submit this review decision');
  }
  if (!decisionStatuses.includes(status)) {
    throw httpError(400, 'Review status must be approved or changes_requested');
  }

  const reviewedAt = new Date();
  review.status = status;
  review.reviewNotes = reviewNotes === undefined ? review.reviewNotes : reviewNotes;
  review.reviewedAt = reviewedAt;
  review.turnaroundHours = Number(
    ((reviewedAt - new Date(review.submittedAt)) / (1000 * 60 * 60)).toFixed(2)
  );
  await review.save();

  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'review_decision',
    entityType: 'review',
    entityId: review._id,
    metadata: { status }
  });
  return review.populate(reviewPopulate);
}

async function resubmitReview(reviewId, { prLink, summary } = {}, currentUser) {
  const review = await CodeReview.findById(reviewId);
  if (!review) {
    throw httpError(404, 'Review not found');
  }
  const project = await getProjectForReview(review);
  if (!canUserAccessProject(currentUser, project)) {
    throw httpError(403, 'Access denied for this project');
  }
  if (review.status !== 'changes_requested') {
    throw httpError(400, 'Only reviews with requested changes can be resubmitted');
  }

  const isProjectManager = currentUser.role === 'manager' &&
    idsEqual(project.managerId, currentUser._id);
  if (
    currentUser.role !== 'admin' &&
    !isProjectManager &&
    !idsEqual(review.requestedBy, currentUser._id)
  ) {
    throw httpError(403, 'You cannot resubmit this review');
  }

  if (prLink !== undefined) {
    review.prLink = prLink;
  }
  if (summary !== undefined) {
    review.summary = summary;
  }
  review.status = 'pending';
  review.submittedAt = new Date();
  review.reviewedAt = null;
  review.turnaroundHours = null;
  await review.save();

  await logActivity({
    projectId: project._id,
    actorId: currentUser._id,
    action: 'review_resubmitted',
    entityType: 'review',
    entityId: review._id
  });
  return review.populate(reviewPopulate);
}

module.exports = { createReview, getReviews, submitReviewDecision, resubmitReview };
