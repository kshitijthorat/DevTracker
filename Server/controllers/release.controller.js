const releaseService = require('../services/release.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getReleases = forwardAsyncErrors(async (req, res) => {
  const releases = await releaseService.getReleases(req.user, {
    projectId: req.query.projectId,
    status: req.query.status
  });
  return res.status(200).json({ success: true, count: releases.length, releases });
});

const createRelease = forwardAsyncErrors(async (req, res) => {
  const release = await releaseService.createRelease(req.body, req.user);
  return res.status(201).json({ success: true, release });
});

const evaluateReleaseReadiness = forwardAsyncErrors(async (req, res) => {
  const release = await releaseService.evaluateReleaseReadiness(req.params.id, req.user);
  return res.status(200).json({
    success: true,
    release,
    readinessSnapshot: release.readinessSnapshot
  });
});

const updateReleaseStatus = forwardAsyncErrors(async (req, res) => {
  const release = await releaseService.updateReleaseStatus(
    req.params.id,
    req.body.status,
    req.user
  );
  return res.status(200).json({ success: true, release });
});

module.exports = {
  getReleases,
  createRelease,
  evaluateReleaseReadiness,
  updateReleaseStatus
};
