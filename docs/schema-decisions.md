# Schema Decisions

**Task:** TASK-002 (MongoDB Configuration, Models & Seed Data)  
**Spec reference:** [spec.md](../tool-specific/cursor-workflow/spec.md) §4

## Identifier Type

- **Decision:** Use Mongoose default `ObjectId` (`_id`) as the canonical identifier.
- **Rationale:** Native MongoDB/Mongoose pattern; spec allows UUID or Integer — ObjectId chosen for simplicity.
- **API note:** TASK-006 will serialize `_id` as string `id` in JSON responses.

## Relationship Storage

| Field | Type | Ref |
|-------|------|-----|
| `Ticket.createdBy` | ObjectId | User |
| `Ticket.assignedTo` | ObjectId (optional, nullable) | User |
| `Comment.ticketId` | ObjectId | Ticket |
| `Comment.createdBy` | ObjectId | User |

Referential integrity is enforced at the **application/service layer** (TASK-006), not via MongoDB foreign keys.

## Deletion Semantics

- **Decision:** Restrict — no delete endpoints in initial implementation.
- **Rationale:** Avoids orphan comments and cascade complexity; documented per spec §4.4 open item.

## Timestamps

| Model | Fields | Mechanism |
|-------|--------|-----------|
| User | None | Not required by spec §4.1 |
| Ticket | `createdAt`, `updatedAt` | Mongoose `timestamps: true` |
| Comment | `createdAt` only | Mongoose `timestamps: { createdAt: true, updatedAt: false }` |

## Defaults

| Field | Default |
|-------|---------|
| `Ticket.priority` | `Medium` |
| `Ticket.status` | `Open` |
| `Ticket.assignedTo` | `null` |

## Indexes

| Collection | Index | Purpose |
|------------|-------|---------|
| users | `{ email: 1 }` unique | Email uniqueness (§4.1) |
| tickets | `{ status: 1 }` | Status filter (§2.7) |
| tickets | `{ createdBy: 1 }` | Creator lookups |
| tickets | `{ assignedTo: 1 }` | Assignee lookups |
| tickets | `{ title: 'text', description: 'text' }` | Keyword search (§2.6) |
| comments | `{ ticketId: 1, createdAt: 1 }` | Comments by ticket |

## Seed Strategy

- **Scope:** Users only (spec §4.1, TASK-002).
- **Idempotency:** Upsert by unique `email`; re-runs do not duplicate users.
- **Roles seeded:** One user each for `Admin`, `Support Engineer`, `Agent` (AC-012).
- **Emails:** `admin@support.local`, `engineer@support.local`, `agent@support.local`

## Enum Values

Stored as exact spec strings (including spaces in `In Progress`, `Support Engineer`).
