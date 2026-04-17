# Hestia Vision Network

A dynamic network visualization platform for tracking projects, people, skills,
and connections — built for mission-aligned collaboration networks. Force-directed
graph UI, TradingView-inspired dark theme, and Claude-powered onboarding and
network analysis.

This repo is the **Phase 1 MVP** (local, SQLite, Express + React + D3).

---

## Quick start

Requires Node 20+.

```bash
# 1. Backend
cd backend
cp .env.example .env        # optionally set ANTHROPIC_API_KEY for LLM features
npm install
npm run dev                 # http://localhost:4000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The frontend proxies `/api` to `http://localhost:4000` via Vite.

Open http://localhost:5173 and start adding people and projects.

---

## Features in this MVP

- **Force-directed network graph** (D3). Person bubbles and project bubbles with
  connection and membership edges. Zoom, pan, drag, click-to-select.
- **Manual CRUD** for people and projects via forms.
- **LLM-assisted onboarding**: paste a bio, and Claude extracts skills,
  offerings, and a refined description. Falls back to a keyword heuristic when
  no API key is set.
- **Auto-suggested connections** when a new person is added (skill overlap +
  optional LLM reasoning).
- **Detail panel** with expandable view of person skills/offerings/projects or
  project documents/progress/next steps/members.
- **Network insights** panel — on-demand LLM analysis of skill gaps and
  collaboration opportunities.
- **TradingView dark aesthetic**: deep charcoal background, burgundy accents,
  muted rose/taupe for people, warm gold for highlights.

---

## Architecture

```
backend/   Express + better-sqlite3 API
frontend/  Vite + React + Tailwind + D3 + Zustand
docs/      Additional specification notes
```

### Backend

- `src/server.js` — Express bootstrap
- `src/db.js` — SQLite schema and helpers
- `src/repo.js` — data access for people, projects, connections
- `src/llm.js` — Anthropic SDK client (Claude), with heuristic fallback
- `src/routes.js` — REST API

Database file: `backend/data/network.db` (auto-created, gitignored).

### Frontend

- `src/App.jsx` — top-level layout
- `src/components/NetworkGraph.jsx` — D3 force simulation
- `src/components/DetailPanel.jsx` — selected-node detail view
- `src/components/AddPersonModal.jsx` / `AddProjectModal.jsx` — entry forms
- `src/components/InsightsPanel.jsx` — network analysis
- `src/state/store.js` — Zustand store
- `src/lib/api.js` — thin `fetch` wrapper

---

## API reference

All endpoints are prefixed with `/api`.

### People
- `GET    /people`
- `POST   /people`
- `GET    /people/:id`
- `PUT    /people/:id`
- `DELETE /people/:id`
- `POST   /people/:id/onboard` — apply LLM-extracted fields to an existing person

### Projects
- `GET    /projects`
- `POST   /projects`
- `GET    /projects/:id`
- `PUT    /projects/:id`
- `DELETE /projects/:id`

### Connections
- `GET    /connections`
- `POST   /connections`
- `DELETE /connections/:id`
- `POST   /connections/suggest` — `{ personId }` returns ranked suggestions

### Network
- `GET    /network` — full graph
- `GET    /network/person/:id` — ego network for a person
- `GET    /network/project/:id` — project with members

### LLM
- `POST   /llm/onboard-person` — `{ name, bio, answers }` → structured fields
- `POST   /llm/suggest-connections` — `{ person }` → ranked suggestions
- `POST   /llm/analyze-network` — summary, insights, skill gaps, opportunities

---

## Configuration

Backend environment variables (`backend/.env`):

| Variable            | Default                 | Notes                                   |
|---------------------|-------------------------|-----------------------------------------|
| `PORT`              | `4000`                  | HTTP port                               |
| `DB_PATH`           | `./data/network.db`     | SQLite file location                    |
| `ANTHROPIC_API_KEY` | *(unset)*               | Enables Claude features                 |
| `ANTHROPIC_MODEL`   | `claude-sonnet-4-6`     | Any current Claude messages model       |
| `CORS_ORIGIN`       | `*`                     | Tighten in production                   |

When `ANTHROPIC_API_KEY` is unset, onboarding and connection suggestions
gracefully degrade to keyword-based heuristics so the app is fully functional
offline.

---

## Roadmap

- **Phase 2** (enhanced local): advanced filtering, connection-strength
  visualization, JSON/CSV export, refined onboarding.
- **Phase 3** (VPS deploy): Dockerfile, PostgreSQL migration, JWT auth,
  shareable links with granular permissions, optional real-time collaboration.

---

## License

Private project. All rights reserved.
