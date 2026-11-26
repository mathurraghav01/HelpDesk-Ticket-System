const Ticket = require('../models/Ticket');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const svc = require('../services/ticketService');
const { publish, EVENTS } = require('../events/bus');

exports.create = asyncHandler(async (req, res) => {
  const ticket = await Ticket.create({ ...req.body, createdBy: req.user._id });
  publish(EVENTS.TICKET_CREATED, { ticket, actor: req.user, meta: {} });
  res.status(201).json({ success: true, ticket });
});

// Users see only their own tickets
exports.listMine = asyncHandler(async (req, res) => {
  const result = await svc.listTickets({ createdBy: req.user._id }, req.valid.query);
  res.json({ success: true, ...result });
});

exports.getOne = asyncHandler(async (req, res) => {
  const ticket = await svc.getAccessibleTicket(req.params.id, req.user);
  await ticket.populate('createdBy', 'name email');
  res.json({ success: true, ticket });
});

// Owner only, and only while the ticket is still "open"
exports.update = asyncHandler(async (req, res) => {
  const ticket = await svc.getAccessibleTicket(req.params.id, req.user);
  if (String(ticket.createdBy) !== String(req.user._id)) throw ApiError.forbidden('Only the ticket owner can edit it');
  if (ticket.status !== 'open') throw ApiError.conflict('Only open tickets can be edited');

  const fields = Object.keys(req.body);
  ticket.set(req.body);
  await ticket.save();
  publish(EVENTS.TICKET_UPDATED, { ticket, actor: req.user, meta: { fields } });
  res.json({ success: true, ticket });
});

// Owner (while open) or admin (any)
exports.remove = asyncHandler(async (req, res) => {
  const ticket = await svc.getAccessibleTicket(req.params.id, req.user);
  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && ticket.status !== 'open') throw ApiError.conflict('Only open tickets can be deleted');
  await svc.deleteTicketCascade(ticket);
  res.json({ success: true, message: 'Ticket deleted' });
});

exports.activity = asyncHandler(async (req, res) => {
  const ticket = await svc.getAccessibleTicket(req.params.id, req.user);
  const logs = await ActivityLog.find({ ticket: ticket._id }).sort({ createdAt: -1 }).populate('actor', 'name role');
  res.json({ success: true, activity: logs });
});
