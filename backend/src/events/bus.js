const { EventEmitter } = require('events');

const EVENTS = Object.freeze({
  TICKET_CREATED: 'ticket.created',
  TICKET_UPDATED: 'ticket.updated',
  STATUS_CHANGED: 'ticket.statusChanged',
  COMMENT_ADDED: 'comment.added',
  TICKET_RESOLVED: 'ticket.resolved',
});

const bus = new EventEmitter();

/**
 * Publish a domain event. Listeners run asynchronously and their failures are
 * isolated, so a broken side effect (log, notification) never fails the request.
 */
function publish(event, payload) {
  setImmediate(() => bus.emit(event, payload));
}

module.exports = { bus, EVENTS, publish };
