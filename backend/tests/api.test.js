const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const createApp = require('../src/app');
const User = require('../src/models/User');
const ActivityLog = require('../src/models/ActivityLog');
const Notification = require('../src/models/Notification');

process.env.NODE_ENV = 'test';
let mongod, app, userToken, user2Token, adminToken;
const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const ticketBody = { title: 'Cannot login', description: 'I get a 500 error on login page', category: 'technical', priority: 'high' };

const register = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'Passw0rd123' });
  return res.body.token;
};

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
  userToken = await register('Alice', 'alice@test.com');
  user2Token = await register('Bob', 'bob@test.com');
  await User.create({ name: 'Admin', email: 'admin@test.com', password: 'Passw0rd123', role: 'admin' });
  adminToken = (await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'Passw0rd123' })).body.token;
});
afterAll(async () => { await mongoose.disconnect(); await mongod.stop(); });

describe('Auth', () => {
  test('register ignores a client-supplied role', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Eve', email: 'eve@test.com', password: 'Passw0rd123', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
  });
  test('rejects duplicate email and weak password', async () => {
    expect((await request(app).post('/api/auth/register').send({ name: 'A', email: 'alice@test.com', password: 'Passw0rd123' })).status).toBe(409);
    expect((await request(app).post('/api/auth/register').send({ name: 'Zed', email: 'z@test.com', password: 'short' })).status).toBe(400);
  });
  test('login fails with wrong password; protected route needs token', async () => {
    expect((await request(app).post('/api/auth/login').send({ email: 'alice@test.com', password: 'wrong' })).status).toBe(401);
    expect((await request(app).get('/api/tickets')).status).toBe(401);
  });
});

describe('Tickets & access control', () => {
  let ticketId;
  test('user creates a ticket and sees only their own', async () => {
    const res = await request(app).post('/api/tickets').set('Authorization', `Bearer ${userToken}`).send(ticketBody);
    expect(res.status).toBe(201);
    ticketId = res.body.ticket._id;
    const mine = await request(app).get('/api/tickets').set('Authorization', `Bearer ${userToken}`);
    expect(mine.body.pagination.total).toBe(1);
    const other = await request(app).get('/api/tickets').set('Authorization', `Bearer ${user2Token}`);
    expect(other.body.pagination.total).toBe(0);
  });
  test("another user cannot read, edit or delete someone else's ticket", async () => {
    const h = { Authorization: `Bearer ${user2Token}` };
    expect((await request(app).get(`/api/tickets/${ticketId}`).set(h)).status).toBe(404);
    expect((await request(app).patch(`/api/tickets/${ticketId}`).set(h).send({ title: 'hacked' })).status).toBe(404);
    expect((await request(app).delete(`/api/tickets/${ticketId}`).set(h)).status).toBe(404);
  });
  test('invalid input and invalid ids are rejected', async () => {
    const h = { Authorization: `Bearer ${userToken}` };
    expect((await request(app).post('/api/tickets').set(h).send({ title: 'x' })).status).toBe(400);
    expect((await request(app).get('/api/tickets/not-an-id').set(h)).status).toBe(400);
  });
  test('users cannot use admin endpoints', async () => {
    const h = { Authorization: `Bearer ${userToken}` };
    expect((await request(app).get('/api/admin/tickets').set(h)).status).toBe(403);
    expect((await request(app).patch(`/api/admin/tickets/${ticketId}`).set(h).send({ status: 'resolved' })).status).toBe(403);
  });
  test('owner can edit while open', async () => {
    const res = await request(app).patch(`/api/tickets/${ticketId}`).set('Authorization', `Bearer ${userToken}`).send({ title: 'Cannot login (updated)' });
    expect(res.status).toBe(200);
    expect(res.body.ticket.title).toBe('Cannot login (updated)');
  });

  describe('Admin workflow + events', () => {
    const admin = () => ({ Authorization: `Bearer ${adminToken}` });
    test('admin lists, filters and updates status/priority', async () => {
      const list = await request(app).get('/api/admin/tickets?status=open&priority=high').set(admin());
      expect(list.body.pagination.total).toBe(1);
      const res = await request(app).patch(`/api/admin/tickets/${ticketId}`).set(admin()).send({ status: 'resolved', priority: 'urgent' });
      expect(res.status).toBe(200);
      expect(res.body.ticket.status).toBe('resolved');
      expect(res.body.ticket.resolvedAt).toBeDefined();
    });
    test('events produce activity log and notifications', async () => {
      await wait();
      const actions = (await ActivityLog.find({ ticket: ticketId })).map((l) => l.action);
      expect(actions).toEqual(expect.arrayContaining(['ticket.created', 'ticket.updated', 'ticket.statusChanged', 'ticket.resolved']));
      const alice = await User.findOne({ email: 'alice@test.com' });
      const notes = await Notification.find({ user: alice._id });
      expect(notes.length).toBeGreaterThanOrEqual(2);
    });
    test('resolved ticket can no longer be edited by owner', async () => {
      const res = await request(app).patch(`/api/tickets/${ticketId}`).set('Authorization', `Bearer ${userToken}`).send({ title: 'late edit' });
      expect(res.status).toBe(409);
    });
    test('comments from owner and admin are linked to ticket and author; strangers are blocked', async () => {
      await request(app).post(`/api/tickets/${ticketId}/comments`).set('Authorization', `Bearer ${userToken}`).send({ message: 'Still broken' });
      await request(app).post(`/api/tickets/${ticketId}/comments`).set(admin()).send({ message: 'Looking into it' });
      const list = await request(app).get(`/api/tickets/${ticketId}/comments`).set(admin());
      expect(list.body.comments).toHaveLength(2);
      expect(list.body.comments[1].authorRole).toBe('admin');
      const stranger = await request(app).post(`/api/tickets/${ticketId}/comments`).set('Authorization', `Bearer ${user2Token}`).send({ message: 'hi' });
      expect(stranger.status).toBe(404);
    });
    test('admin stats endpoint', async () => {
      const res = await request(app).get('/api/admin/stats').set(admin());
      expect(res.body.stats.total).toBe(1);
      expect(res.body.stats.byStatus.resolved).toBe(1);
    });
  });
});
