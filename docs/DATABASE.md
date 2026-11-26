# Database Design (MongoDB + Mongoose)

```
User 1 ──< Ticket 1 ──< Comment >── 1 User
              │ 1
              ├──< ActivityLog >── 1 User (actor)
              └──< Notification >── 1 User (recipient)
```

| Collection | Key fields | Indexes |
|---|---|---|
| **users** | name, email, password (bcrypt, `select:false`), role (`user`/`admin`) | `email` unique |
| **tickets** | title, description, category, priority, priorityRank, status, createdBy → users, resolvedAt | `{status, priority, createdAt}` (admin filters), `{createdBy, createdAt}` (my tickets) |
| **comments** | ticket → tickets, author → users, authorRole, message | `ticket` |
| **activitylogs** | ticket, actor, action (event name), message, meta | `ticket` |
| **notifications** | user, ticket, message, read | `{user, read, createdAt}` |

## Decisions
- **Separate collections, references not embedding.** Comments and logs grow without bound; embedding them would bloat ticket documents and hit the 16 MB limit. Referencing keeps ticket reads cheap and lets comments be paginated later.
- **`authorRole` is denormalised on comments** so the UI can label support replies without a join, and it stays correct even if a user's role changes later.
- **`priorityRank`** (1-4) is a numeric mirror of `priority`, set in a pre-save hook, because sorting the string enum would order alphabetically (`high, low, medium, urgent`).
- **Passwords** are hashed with bcrypt (cost 12) and excluded from queries by default.
- **Cascade delete** is done in the service layer (comments, logs, notifications) since MongoDB has no foreign keys.
- **Why MongoDB:** flexible `meta` payloads on events, zero migration overhead, and Atlas has a free tier for the live deployment. The same model maps cleanly to PostgreSQL (users, tickets, comments, activity_logs, notifications with FKs) if needed.
