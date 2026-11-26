const { bus, EVENTS } = require('./bus');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const User = require('../models/User');

// ---- Action 1: activity log -------------------------------------------------
const describe = {
  [EVENTS.TICKET_CREATED]: ({ ticket }) => `Ticket "${ticket.title}" was created`,
  [EVENTS.TICKET_UPDATED]: ({ meta }) => `Ticket details updated (${(meta.fields || []).join(', ')})`,
  [EVENTS.STATUS_CHANGED]: ({ meta }) => `Status changed from ${meta.from} to ${meta.to}`,
  [EVENTS.COMMENT_ADDED]: () => 'A comment was added',
  [EVENTS.TICKET_RESOLVED]: () => 'Ticket was marked as resolved',
};

async function writeActivityLog(event, payload) {
  await ActivityLog.create({
    ticket: payload.ticket._id,
    actor: payload.actor._id,
    action: event,
    message: describe[event](payload),
    meta: payload.meta,
  });
}

// ---- Action 2: in-app notifications (+ mock email) ---------------------------
const mockEmail = (userId, message) =>
  console.log(`[email:mock] to=${userId} :: ${message}`);

async function notify(userIds, ticket, message) {
  if (!userIds.length) return;
  await Notification.insertMany(userIds.map((user) => ({ user, ticket: ticket._id, message })));
  userIds.forEach((id) => mockEmail(id, message));
}

async function otherAdmins(actor) {
  const admins = await User.find({ role: 'admin', _id: { $ne: actor._id } }).select('_id');
  return admins.map((a) => a._id);
}

const ownerIfNotActor = (ticket, actor) =>
  String(ticket.createdBy) === String(actor._id) ? [] : [ticket.createdBy];

const notifyRules = {
  [EVENTS.TICKET_CREATED]: async ({ ticket, actor }) =>
    notify(await otherAdmins(actor), ticket, `New ticket from ${actor.name}: "${ticket.title}"`),

  [EVENTS.TICKET_UPDATED]: async ({ ticket, actor }) => {
    const targets = actor.role === 'admin' ? ownerIfNotActor(ticket, actor) : await otherAdmins(actor);
    return notify(targets, ticket, `Ticket "${ticket.title}" was updated`);
  },

  [EVENTS.STATUS_CHANGED]: async ({ ticket, actor, meta }) =>
    notify(ownerIfNotActor(ticket, actor), ticket, `Your ticket "${ticket.title}" is now ${meta.to}`),

  [EVENTS.COMMENT_ADDED]: async ({ ticket, actor }) => {
    const targets = actor.role === 'admin' ? ownerIfNotActor(ticket, actor) : await otherAdmins(actor);
    return notify(targets, ticket, `${actor.name} commented on "${ticket.title}"`);
  },

  [EVENTS.TICKET_RESOLVED]: async ({ ticket, actor }) =>
    notify(ownerIfNotActor(ticket, actor), ticket, `Your ticket "${ticket.title}" has been resolved`),
};

function safe(fn, event) {
  return async (payload) => {
    try {
      await fn(payload);
    } catch (err) {
      console.error(`[events] handler failed for ${event}:`, err.message);
    }
  };
}

let registered = false;
function registerEventHandlers() {
  if (registered) return;
  registered = true;
  Object.values(EVENTS).forEach((event) => {
    bus.on(event, safe((p) => writeActivityLog(event, p), event));
    bus.on(event, safe(notifyRules[event], event));
  });
}

module.exports = { registerEventHandlers };
