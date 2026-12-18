const Task = require('../models/Task');

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function validateRange(range) {
  if (!['30d', '90d', 'all'].includes(range)) {
    throw httpError(400, 'Range must be 30d, 90d, or all');
  }
}

function getRangeStart(range, now) {
  if (range === 'all') return null;
  return new Date(now.getTime() - (range === '30d' ? 30 : 90) * DAY_IN_MILLISECONDS);
}

function roundHours(value) {
  return Number(value.toFixed(1));
}

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

// Nearest-rank uses the value at ceil(p * n), with ranks starting at one.
function nearestRankPercentile(values, percentile) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.ceil(percentile * sorted.length);
  return sorted[Math.max(0, rank - 1)];
}

function summarize(values) {
  return {
    medianHours: roundHours(median(values)),
    p85Hours: roundHours(nearestRankPercentile(values, 0.85)),
    avgHours: values.length
      ? roundHours(values.reduce((sum, value) => sum + value, 0) / values.length)
      : 0,
    sampleSize: values.length
  };
}

function getMondayUtc(date) {
  const monday = new Date(date);
  monday.setUTCHours(0, 0, 0, 0);
  const daysSinceMonday = (monday.getUTCDay() + 6) % 7;
  monday.setUTCDate(monday.getUTCDate() - daysSinceMonday);
  return monday;
}

async function getFlowMetrics(projectIds, range = '90d') {
  validateRange(range);
  const now = new Date();
  const rangeStart = getRangeStart(range, now);
  const completedAtFilter = { $ne: null, $lte: now };
  if (rangeStart) completedAtFilter.$gte = rangeStart;

  const tasks = await Task.find({
    projectId: { $in: projectIds },
    status: 'done',
    completedAt: completedAtFilter
  }).select('createdAt startedAt completedAt');

  const leadSamples = [];
  const cycleSamples = [];
  for (const task of tasks) {
    const completedAt = new Date(task.completedAt).getTime();
    const createdAt = new Date(task.createdAt).getTime();
    const leadTime = (completedAt - createdAt) / (60 * 60 * 1000);
    if (Number.isFinite(leadTime) && leadTime >= 0) {
      leadSamples.push({ completedAt, hours: leadTime });
    }
    if (task.startedAt) {
      const cycleTime =
        (completedAt - new Date(task.startedAt).getTime()) / (60 * 60 * 1000);
      if (Number.isFinite(cycleTime) && cycleTime >= 0) {
        cycleSamples.push(cycleTime);
      }
    }
  }

  const firstWeek = getMondayUtc(now);
  firstWeek.setUTCDate(firstWeek.getUTCDate() - 7 * 7);
  const weeklyBuckets = Array.from({ length: 8 }, (_, index) => {
    const start = new Date(firstWeek);
    start.setUTCDate(firstWeek.getUTCDate() + index * 7);
    return { start, leadTimes: [], completedCount: 0 };
  });

  for (const task of tasks) {
    const completedAt = new Date(task.completedAt).getTime();
    const weekIndex = Math.floor(
      (getMondayUtc(new Date(completedAt)).getTime() - firstWeek.getTime()) /
      (7 * DAY_IN_MILLISECONDS)
    );
    if (weekIndex >= 0 && weekIndex < weeklyBuckets.length) {
      weeklyBuckets[weekIndex].completedCount += 1;
      const createdAt = new Date(task.createdAt).getTime();
      const leadTime = (completedAt - createdAt) / (60 * 60 * 1000);
      if (Number.isFinite(leadTime) && leadTime >= 0) {
        weeklyBuckets[weekIndex].leadTimes.push(leadTime);
      }
    }
  }

  const leadTime = summarize(leadSamples.map((sample) => sample.hours));
  const cycleTime = summarize(cycleSamples);
  return {
    range,
    leadTime,
    cycleTime,
    weekly: weeklyBuckets.map((bucket) => ({
      weekStart: bucket.start.toISOString(),
      completedCount: bucket.completedCount,
      medianLeadTimeHours: bucket.leadTimes.length
        ? roundHours(median(bucket.leadTimes))
        : null
    })),
    insufficientData: leadTime.sampleSize < 3
  };
}

module.exports = { getFlowMetrics };
