const { z } = require('zod');
const Ticket = require('../models/Ticket');

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const register = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().email(),
  password,
});

const login = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const category = z.enum(Ticket.CATEGORIES);
const priority = z.enum(Ticket.PRIORITIES);
const status = z.enum(Ticket.STATUSES);

const createTicket = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(5000),
  category: category.default('other'),
  priority: priority.default('medium'),
});

const updateTicket = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(10).max(5000),
    category,
    priority,
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide at least one field to update');

const adminUpdateTicket = z
  .object({ status, priority })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Provide status and/or priority');

const comment = z.object({ message: z.string().trim().min(1).max(2000) });

const listQuery = z.object({
  status: status.optional(),
  priority: priority.optional(),
  category: category.optional(),
  search: z.string().trim().max(100).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'priority']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

module.exports = { register, login, createTicket, updateTicket, adminUpdateTicket, comment, listQuery };
