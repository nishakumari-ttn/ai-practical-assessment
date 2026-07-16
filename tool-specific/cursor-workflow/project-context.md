# Project Context

## Project Name

**Support Ticket Management System**

## Business Context

Internal support ticketing application for tracking and resolving support requests within an organization. The system enables teams to create tickets, move them through a defined lifecycle, and maintain a clear audit trail of status changes.

## Core Goal of the Exercise

Demonstrate **AI-assisted engineering across the full software development lifecycle** — not limited to code generation. This includes requirements analysis, design decisions, implementation, testing, and documentation, with traceable AI collaboration at each stage.

## Mandatory Constraints

- **Full stack:** Frontend + Backend + Database persistence
- **State machine:** Ticket status transitions enforced on the backend (not client-only)
- **Integration tests:** Prove both valid and invalid state transitions are handled correctly

## Supported Ticket States and Transitions

| From          | To            |
|---------------|---------------|
| Open          | In Progress   |
| In Progress   | Resolved      |
| Resolved      | Closed        |
| Open          | Cancelled     |
| In Progress   | Cancelled     |

All other transitions are invalid and must be rejected by the backend.

## Non-Goals

- **Authentication** — optional; not required for the exercise
- **Production deployment** — not required

## Tech Stack Assumptions

*Adjustable as the project evolves.*

| Layer    | Technology        |
|----------|-------------------|
| Frontend | React             |
| Backend  | Node.js + Express |
| Database | MongoDB           |

## What Success Looks Like

- **Clean core implementation** — focused, maintainable code aligned with requirements
- **Clear AI prompt history** — documented collaboration and decision rationale
- **End-to-end traceability** — requirements → design → code → tests
