# Mini Helpdesk – Support Ticket Management System

Users raise support tickets; admins triage, respond and resolve them. Built with **Node.js, Express, MongoDB (Mongoose), JWT** and a **React (Vite)** frontend.

- **Live app:** `<add frontend URL>`
- **Live API:** `<add backend URL>/health`
- **Admin demo login:** `<email>` / `<password>`
- **API docs:** [docs/API.md](docs/API.md) · **Postman:** [docs/postman_collection.json](docs/postman_collection.json) · **DB design:** [docs/DATABASE.md](docs/DATABASE.md)

## Features
- Register / login with JWT, roles `user` and `admin`, role-based route protection
- Tickets: create, view own, edit and delete while `open`, track status, comment
- Admin: view all tickets, filter by status/priority, update status and priority, reply to any ticket, dashboard stats
- Event-driven workflow: `ticket.created`, `ticket.updated`, `ticket.statusChanged`, `comment.added`, `ticket.resolved` → activity log + in-app notifications (+ mock email)
- Bonus: search, sorting, pagination, dashboard statistics, notifications, automated tests, Docker, React frontend

## Tech stack
Node 20, Express 4, Mongoose 8, Zod (validation), bcryptjs, jsonwebtoken, helmet, cors, express-rate-limit, Jest + Supertest + mongodb-memory-server, React 18 + React Router + Vite.

## Run locally
Prerequisites: Node 20+, MongoDB running locally (or an Atlas URI).

```bash
# Backend
cd backend
cp .env.example .env        # set JWT_SECRET and MONGO_URI
npm install
npm run seed                # creates admin (ADMIN_EMAIL / ADMIN_PASSWORD from .env)
npm run dev                 # http://localhost:5000

# Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :5000)
```

**Docker:** `docker compose up --build` → app on http://localhost:8080, API on :5000. Then create the admin:
`docker compose exec backend npm run seed`

**Tests:** `cd backend && npm test` (spins up an in-memory MongoDB; first run downloads the mongod binary).

## Project structure
```
backend/src
  config/        env + DB connection
  models/        User, Ticket, Comment, ActivityLog, Notification
  validators/    Zod schemas (all input validated at the edge)
  middleware/    auth (JWT + RBAC), validate, validateObjectId, errorHandler
  routes/        thin routing layer
  controllers/   HTTP concerns: read request, call service/model, emit events, respond
  services/      ticket query building (filter/search/sort/paginate), cascade delete, stats
  events/        bus.js (publisher) + handlers.js (subscribers)
frontend/src     api client, auth context, pages (Login, MyTickets, TicketDetail, AdminDashboard)
```

## Event-driven workflow
Controllers never write logs or notifications directly. They call `publish(event, { ticket, actor, meta })` on an in-process `EventEmitter` bus. Subscribers in `events/handlers.js` react:

| Event | Emitted when | Actions |
|---|---|---|
| `ticket.created` | user submits a ticket | log; notify admins |
| `ticket.updated` | owner edits, or admin changes priority | log; notify the other party |
| `ticket.statusChanged` | admin changes status | log; notify owner |
| `comment.added` | user or admin comments | log; notify the other party |
| `ticket.resolved` | status set to `resolved` | log; notify owner |

Handlers run asynchronously (`setImmediate`) and each is wrapped in try/catch, so a failing side effect can never fail the user's request. Adding a new action (real email, webhook) means adding one subscriber; no controller changes. For multiple server instances this bus would be swapped for a queue (Redis/BullMQ, RabbitMQ) behind the same `publish` interface.

## Security decisions
- Passwords hashed with bcrypt (cost 12); never returned in responses (`select:false` + `toJSON` transform)
- Public registration **always** creates `user`; the role field in a request body is ignored. Admins come from the seed script.
- JWT signed with `JWT_SECRET` (app refuses to start in production with the default); expiry configurable
- Authorization is enforced on the server: `authorize('admin')` for admin routes, ownership checks for tickets
- Non-owners receive **404** (not 403) for other people's tickets, so ticket IDs can't be probed
- Login returns one generic error for wrong email or password (no user enumeration); auth routes are rate limited
- Zod validation on body and query; ObjectId validation on params; regex search input is escaped
- `helmet`, CORS restricted to `CLIENT_URL`, 100 kb body limit, internal errors never leak stack traces

## Business rules
- Users can edit/delete their ticket only while `open`; admins can delete any ticket
- Only admins change status/priority; `resolvedAt` is set on resolve and cleared on reopen
- Closed tickets accept no new comments

## Deployment (free tier)
1. **Database:** create a free MongoDB Atlas cluster, add a DB user, allow network access `0.0.0.0/0`, copy the connection string.
2. **Backend → Render** (Web Service, root dir `backend`): build `npm install`, start `npm start`. Env vars: `MONGO_URI`, `JWT_SECRET` (long random), `NODE_ENV=production`, `CLIENT_URL=<frontend URL>`. After deploy, run `npm run seed` from the Render shell (or run it locally with the Atlas `MONGO_URI`).
3. **Frontend → Vercel** (root dir `frontend`, framework Vite): env var `VITE_API_URL=<backend URL>` (no trailing slash, no `/api`). `vercel.json` handles SPA routing.
4. Put both URLs and the demo admin login at the top of this README.

## Trade-offs and possible next steps
- Tokens are kept in `localStorage` for simplicity; httpOnly cookies + CSRF protection would be stronger.
- Notifications are polled every 20 s; WebSockets/SSE would make them instant.
- Real email delivery (Nodemailer) is stubbed as a log line inside the notification subscriber.
- A ticket assignee field, attachments and SLA timers are natural extensions.
