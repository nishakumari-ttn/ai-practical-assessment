# Candidate Information

Name: Nisha Kumari  
Role: ATL 
Primary Technology Stack: React 19, Vite 6, TypeScript, React Router (frontend); Node.js 20+, Express 5, TypeScript (backend); MongoDB with Mongoose; ESLint, Prettier, npm workspaces

Primary AI Tool Used: Cursor  
Project Option Selected: Support Ticket Management System — Core  
Assessment Start Date: 13/07/2026  
Submission Date: *(complete before submission)*

---

## Project Summary

Full-stack internal support ticketing application for creating, tracking, and resolving support requests. Tickets follow a backend-enforced lifecycle (Open → In Progress → Resolved → Closed, with cancellation from Open or In Progress). The repository demonstrates AI-assisted engineering across the SDLC—requirements, design, implementation, testing, and documentation—with traceability to `tool-specific/cursor-workflow/` spec sections and acceptance criteria.

**Scope delivered:** Core tier only. All functional requirements in the project spec are implemented (ticket CRUD, status transitions, comments, keyword search, status filtering, seed-only users, backend validation, integration tests). Stretch-tier features (e.g., authentication, production deployment, frontend E2E automation) were not implemented.

---

## Tools Used

| Category | Tool |
|----------|------|
| AI / IDE | Cursor (Agent-assisted development) |
| Runtime | Node.js 20+ |
| Frontend | React 19, Vite 6, TypeScript, React Router |
| Backend | Express 5, TypeScript, tsx (dev) |
| Database | MongoDB (local), Mongoose 8 |
| Testing | Node.js built-in test runner (unit + integration against MongoDB) |
| Quality | ESLint, Prettier |
| Monorepo | npm workspaces, concurrently |
| Workflow docs | `tool-specific/cursor-workflow/` (spec, tasks, acceptance criteria, cursor rules) |
| AI prompt history | `ai-prompts/` (TASK-001–010 traceability) |

---

## Setup Summary

**Prerequisites:** Node.js ≥ 20, npm, MongoDB reachable at `mongodb://localhost:27017`.

**Install and configure:**

```bash
npm install
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

**Seed users and run (development):**

```bash
# Start MongoDB first
npm run seed -w backend
npm run dev
```

- Backend API: `http://localhost:3001/api`
- Frontend UI: `http://localhost:5173`
- Default database: `support-tickets` (`MONGODB_URI` in `backend/.env`)

**Verify:**

```bash
npm test          # 76 tests (requires MongoDB)
npm run lint
npm run build
```

Full setup, API reference, and troubleshooting: [README.md](./README.md).
