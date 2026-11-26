# API Documentation

Base URL: `http://localhost:5000/api` · Auth: `Authorization: Bearer <JWT>` · All bodies are JSON.
Errors: `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`

| Status | Meaning |
|---|---|
| 400 | Validation failed / invalid id |
| 401 | Missing, invalid or expired token; bad credentials |
| 403 | Authenticated but wrong role |
| 404 | Not found (also returned when a user requests someone else's ticket) |
| 409 | Conflict (duplicate email, ticket not editable in current status) |

## Auth
| Method | Path | Access | Body |
|---|---|---|---|
| POST | `/auth/register` | public | `name`, `email`, `password` (min 8, letter + number). Role is always `user`. |
| POST | `/auth/login` | public | `email`, `password` → `{ token, user }` |
| GET | `/auth/me` | any | – |

## Tickets (owner scoped; admins can read any ticket)
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/tickets` | user, admin | `title` (3-120), `description` (10-5000), `category`, `priority` |
| GET | `/tickets` | user, admin | Caller's own tickets. Query: `status`, `priority`, `category`, `search`, `sortBy` (`createdAt`, `updatedAt`, `priority`), `order`, `page`, `limit` (max 100) |
| GET | `/tickets/:id` | owner, admin | |
| PATCH | `/tickets/:id` | owner | `title`, `description`, `category`, `priority`. Only while status = `open` (else 409). |
| DELETE | `/tickets/:id` | owner (while open), admin (any) | Cascades comments, logs, notifications |
| GET | `/tickets/:id/comments` | owner, admin | oldest first |
| POST | `/tickets/:id/comments` | owner, admin | `message` (1-2000). Not allowed on `closed` tickets. |
| GET | `/tickets/:id/activity` | owner, admin | event-driven activity log |

Enums: `category` = technical, billing, account, feature_request, other · `priority` = low, medium, high, urgent · `status` = open, in_progress, resolved, closed

## Admin (role = admin)
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/tickets` | All tickets, same query params as above |
| PATCH | `/admin/tickets/:id` | `status` and/or `priority` |
| GET | `/admin/stats` | totals, by status / priority / category, average resolution hours |

## Notifications
| Method | Path | Notes |
|---|---|---|
| GET | `/notifications` | latest 50 + unread count |
| PATCH | `/notifications/:id/read` | own only |
| PATCH | `/notifications/read-all` | |

## Paginated response
```json
{ "success": true, "data": [ ... ], "pagination": { "page": 1, "limit": 10, "total": 42, "pages": 5 } }
```
