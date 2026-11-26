const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Load a ticket the caller is allowed to see. Non-owners get 404 (no existence leak). */
async function getAccessibleTicket(id, user) {
  const ticket = await Ticket.findById(id);
  const isOwner = ticket && String(ticket.createdBy) === String(user._id);
  if (!ticket || (user.role !== 'admin' && !isOwner)) throw ApiError.notFound('Ticket not found');
  return ticket;
}

/** Filter + search + sort + paginate. `base` scopes the query (e.g. { createdBy }). */
async function listTickets(base, q) {
  const filter = { ...base };
  ['status', 'priority', 'category'].forEach((k) => q[k] && (filter[k] = q[k]));
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }
  const sortField = q.sortBy === 'priority' ? 'priorityRank' : q.sortBy;
  const sort = { [sortField]: q.order === 'asc' ? 1 : -1, _id: -1 };

  const [data, total] = await Promise.all([
    Ticket.find(filter)
      .sort(sort)
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate('createdBy', 'name email'),
    Ticket.countDocuments(filter),
  ]);
  return { data, pagination: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) } };
}

async function deleteTicketCascade(ticket) {
  await Promise.all([
    Comment.deleteMany({ ticket: ticket._id }),
    ActivityLog.deleteMany({ ticket: ticket._id }),
    Notification.deleteMany({ ticket: ticket._id }),
    ticket.deleteOne(),
  ]);
}

async function getStats() {
  const [res] = await Ticket.aggregate([
    {
      $facet: {
        total: [{ $count: 'n' }],
        byStatus: [{ $group: { _id: '$status', n: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', n: { $sum: 1 } } }],
        byCategory: [{ $group: { _id: '$category', n: { $sum: 1 } } }],
        avgResolution: [
          { $match: { resolvedAt: { $exists: true } } },
          { $group: { _id: null, ms: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
        ],
      },
    },
  ]);
  const toMap = (arr) => Object.fromEntries(arr.map((x) => [x._id, x.n]));
  return {
    total: res.total[0]?.n || 0,
    byStatus: toMap(res.byStatus),
    byPriority: toMap(res.byPriority),
    byCategory: toMap(res.byCategory),
    avgResolutionHours: res.avgResolution[0] ? +(res.avgResolution[0].ms / 36e5).toFixed(1) : null,
  };
}

module.exports = { getAccessibleTicket, listTickets, deleteTicketCascade, getStats };
