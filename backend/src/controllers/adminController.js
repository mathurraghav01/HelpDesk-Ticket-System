const asyncHandler = require('../utils/asyncHandler');
const svc = require('../services/ticketService');
const Ticket = require('../models/Ticket');
const ApiError = require('../utils/ApiError');
const { publish, EVENTS } = require('../events/bus');

exports.listAll = asyncHandler(async (req, res) => {
  const result = await svc.listTickets({}, req.valid.query);
  res.json({ success: true, ...result });
});

exports.update = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) throw ApiError.notFound('Ticket not found');

  const { status, priority } = req.body;
  const prevStatus = ticket.status;
  const priorityChanged = priority && priority !== ticket.priority;
  const statusChanged = status && status !== prevStatus;

  if (priorityChanged) ticket.priority = priority;
  if (statusChanged) {
    ticket.status = status;
    ticket.resolvedAt = status === 'resolved' ? new Date() : undefined;
  }
  await ticket.save();

  const actor = req.user;
  if (priorityChanged) publish(EVENTS.TICKET_UPDATED, { ticket, actor, meta: { fields: ['priority'] } });
  if (statusChanged) {
    publish(EVENTS.STATUS_CHANGED, { ticket, actor, meta: { from: prevStatus, to: status } });
    if (status === 'resolved') publish(EVENTS.TICKET_RESOLVED, { ticket, actor, meta: {} });
  }
  res.json({ success: true, ticket });
});

exports.stats = asyncHandler(async (_req, res) => {
  res.json({ success: true, stats: await svc.getStats() });
});
