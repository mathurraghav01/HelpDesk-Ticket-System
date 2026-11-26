const mongoose = require('mongoose');

const CATEGORIES = ['technical', 'billing', 'account', 'feature_request', 'other'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

const ticketSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, enum: CATEGORIES, default: 'other' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: STATUSES, default: 'open' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resolvedAt: Date,
    priorityRank: { type: Number, default: 2 }, // enables correct priority sorting
  },
  { timestamps: true }
);

const RANK = { low: 1, medium: 2, high: 3, urgent: 4 };
ticketSchema.pre('save', function (next) {
  this.priorityRank = RANK[this.priority];
  next();
});

// Admin list filters: status + priority, newest first
ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });
ticketSchema.index({ createdBy: 1, createdAt: -1 });

const Ticket = mongoose.model('Ticket', ticketSchema);
Ticket.CATEGORIES = CATEGORIES;
Ticket.PRIORITIES = PRIORITIES;
Ticket.STATUSES = STATUSES;
module.exports = Ticket;
