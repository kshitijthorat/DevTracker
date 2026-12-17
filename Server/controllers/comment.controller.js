const commentService = require('../services/comment.service');

function forwardAsyncErrors(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  };
}

const getComments = forwardAsyncErrors(async (req, res) => {
  const comments = await commentService.getComments({
    projectId: req.query.projectId,
    entityType: req.query.entityType,
    entityId: req.query.entityId
  }, req.user);
  return res.status(200).json({ success: true, count: comments.length, comments });
});

const addComment = forwardAsyncErrors(async (req, res) => {
  const comment = await commentService.addComment(req.body, req.user);
  return res.status(201).json({ success: true, comment });
});

module.exports = { getComments, addComment };
