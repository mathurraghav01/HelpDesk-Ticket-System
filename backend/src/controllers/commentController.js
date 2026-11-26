const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const svc = require('../services/ticketService');
const { publish, EVENTS } = require('../events/bus');

exports.list = asyncHandler(async (req, res) => {
  const ticket = await svc.getAccessibleTicket(req.params.id, req.user);
  const comments = await Comment.find({ ticket: ticket._id }).sort({ createdAt: 1 }).populate('author', 'name role');
  res.json({ success: true, comments });
});

exports.add = asyncHandler(async (req, res) => {
  const ticket = await svc.getAccessibleTicket(req.params.id, req.user);
  if (ticket.status === 'closed') throw ApiError.conflict('Closed tickets cannot receive new comments');

  const comment = await Comment.create({
    ticket: ticket._id,
    author: req.user._id,
    authorRole: req.user.role,
    message: req.body.message,
  });
  publish(EVENTS.COMMENT_ADDED, { ticket, actor: req.user, meta: { commentId: comment._id } });
  await comment.populate('author', 'name role');
  res.status(201).json({ success: true, comment });
});
