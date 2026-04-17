# Network Visualization Platform - Full Specification

## Project Overview

A dynamic network visualization platform for tracking projects, people, skills,
and connections. Designed for mission-aligned collaboration networks with
AI-powered insights and TradingView-inspired dark aesthetics.

---

## Core Features

### 1. Project Layer
- **Project Bubbles**: Display each project with name and description
- **Expand on Click**: Opens detail view showing:
  - Associated documents (links/attachments)
  - Project progress (status indicator)
  - What's needed for next step
- **People Rings**: Surrounding bubbles show people connected to project

### 2. Individual Layer
- **Person Bubbles**: One bubble per individual in network
- **Connection Lines**: Show relationships between people
- **Click to Expand**: Reveals:
  - Skill sets (tags/list)
  - Offerings (what they can contribute)
  - Current projects

### 3. Data Management
- **Manual Entry**: Users manually input all person and project data
- **Easy Onboarding**: Form-based UI for adding new people/projects
- **Auto-Connection**: Backend auto-suggests connections based on skill
  overlap and LLM-generated compatibility analysis

### 4. LLM Integration
- **Onboarding Assistance**: Claude helps new users articulate skills/offerings
- **Smart Suggestions**: Suggests potential project fits and people connections
- **Network Analysis**: Insights about skill gaps, project needs, opportunities

### 5. Sharing & Permissions (Phase 3)
- View / edit modes
- Shareable links with granular permissions

### 6. Design Aesthetics
- **Color Scheme**: TradingView dark theme
  - Background: Deep charcoal/black (`#0a0e17`)
  - Primary accent: Burgundy/maroon red (`#8b3a3a`)
  - Secondary: Muted rose/taupe for person bubbles
  - Text: Light gray/off-white (`#d1d4dc`)
  - Highlights: Warm gold (`#c9a96e`)
- **Typography**: Inter (sans-serif)
- **Layout**: Force-directed graph
- **Interactions**: Smooth transitions, hover effects

---

## Data Schema

### Person
```
{
  id: string (UUID),
  name: string,
  description: string,
  skillSets: string[],
  offerings: string[],
  currentProjects: string[],
  createdAt, updatedAt: timestamp,
  metadata: { llmGenerated: boolean, onboardingNotes: string }
}
```

### Project
```
{
  id: string (UUID),
  name, description: string,
  documents: { url, title, type }[],
  progress: 0..100,
  nextSteps: string[],
  associatedPeople: string[],
  status: "planning" | "active" | "paused" | "completed",
  createdAt, updatedAt: timestamp,
  metadata: { llmGenerated: boolean, goals: string[] }
}
```

### Connection
```
{
  id: string (UUID),
  person1Id, person2Id: string,
  strength: 0..1,
  reason: string,
  type: "skill_overlap" | "project" | "manual" | "llm_suggested",
  createdAt, confirmedAt: timestamp
}
```

---

## Development Phases

### Phase 1: MVP (Local) — **IMPLEMENTED**
- Backend API with SQLite
- CRUD for people and projects
- Force-directed network visualization
- Manual data entry forms
- LLM onboarding suggestions
- Auto-connection on new person addition
- TradingView dark theme UI

### Phase 2: Enhanced
- Advanced filtering and search
- Better project detail views
- Connection strength visualization
- Network analytics
- Data export (JSON, CSV)
- Improved onboarding flow

### Phase 3: VPS Deployment
- Docker setup
- PostgreSQL migration
- Authentication (JWT)
- Hosted sharing links
- Permissions management
- Real-time collaboration (optional)

---

## Open Questions

1. Should viewing permissions be all-or-nothing or granular per person/project?
2. What onboarding prompt style works best? ("Tell me what you do" vs structured form)
3. Should connections require confirmation from both parties?
4. What export formats are needed beyond JSON?
5. Should connection strength evolve as collaborations are tracked?
