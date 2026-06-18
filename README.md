# EcoTrace — Carbon Footprint Awareness & Gamification Platform

EcoTrace helps individuals **track daily eco-actions**, visualize their estimated **carbon impact**, and stay motivated with a **streak + badge** system.

> Built as a full-stack web app using **React + TypeScript**, **Express**, and **SQLite**.


# Repository
## Repo: https://github.com/Adhisheshu1210/Carbon-Footprint-Awareness-Platform.git

# Demo Video
## YouTube Demo: https://www.youtube.com/watch?v=JCERvxT2qTk

## Live Demo: https://ecotrace-175792018688.asia-south1.run.app/
---

## Problem Statement
People want to reduce their carbon footprint, but they often lack:
- a clear way to **estimate** their emissions baseline,
- a simple way to **log** eco-friendly actions,
- and timely feedback that turns progress into an ongoing habit.

EcoTrace provides emission estimation, daily habit logging, gamification, and behavior-based guidance to keep users engaged.

---

## Chosen Vertical: Sustainability / Climate Awareness
EcoTrace is focused on sustainability and climate awareness through:
- emissions estimation using practical multipliers,
- action logging that supports measurable progress,
- and feedback that adapts to user behavior (dynamic insights + badge progress).

---

## Architecture Diagram (High Level)

```text
┌───────────────┐        REST API        ┌────────────────────┐
│  React (UI)   │  ───────────────────▶ │   Express (API)     │
│ Tailwind UI   │ ◀───────────────────  │  SQLite persistence  │
│ Charts + UX   │        JSON           │  + analytics/logic │
└───────────────┘                       └─────────┬──────────┘
                                                     │
                                                     │ (optional)
                                                     ▼
                                            ┌────────────────────┐
                                            │ Gemini Tips Service│
                                            │ @google/genai       │
                                            └────────────────────┘
```

---

## Features
- **Onboarding calculator** to estimate baseline emissions (housing, transport, food, consumption).
- **Daily eco-action logging** (public transit, plant-based meals, unplug standby power, etc.).
- **Streak tracking** for consistent check-ins.
- **Dynamic badge unlocking** based on:
  - category action counts
  - streak milestones
- **Personalized eco recommendations** on the Dashboard based on the user’s highest emitting category.
- **Smart, dynamic assistant logic**:
  - **Weekly sustainability insights** derived from user behavior
  - **Carbon reduction suggestions** using deterministic calculations (works even without AI)
  - **AI-powered sustainability tips** using Gemini (optional)
- **History view** for user-level inspection (streak series + added/removed stream).
- **Progress visualization** via charts + KPIs.

---

## Tech Stack
- **Frontend:** React, TypeScript, Vite, TailwindCSS, Recharts
- **Backend:** Node.js + Express
- **Database:** SQLite (`eco_trace.db`)
- **AI (optional):** Gemini via `@google/genai`
- **Dev tooling:** `tsx`, TypeScript (`tsc --noEmit`)

---

## Setup Instructions

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment variables
Create a local `.env` file:

```bash
# Example values (placeholders)
GEMINI_API_KEY=your_gemini_key_here
PORT=8080
```

> Do **not** commit API keys. If you add `.env.example`, copy placeholders there.

### 3) Run the app

```bash
npm run dev
```

Server starts on:
- `http://localhost:8080`

---

## Project Workflow
1. **Onboarding** (Calculator) collects assumptions (electricity, heating fuel, car type, diet, shopping spend).
2. Backend computes a baseline **emissions breakdown** (MTCO₂e per category).
3. User logs daily eco actions via `/api/actions/log`.
4. Backend persists:
   - daily add/remove events
   - streak + last logged date
   - unlocked badges
5. Dashboard requests profile + weekly assistant insights and renders:
   - carbon charts
   - badge states
   - weekly suggestions (behavior-based + optional Gemini tips)

---

## Assumptions
- Prototype “users” are identified by client IP (`x-forwarded-for` / `req.ip`) to support multi-user history.
- Carbon estimates are **indicative targets** based on simplified multipliers.
- Gemini tips are optional; deterministic weekly suggestions are provided without AI.

---

## Future Enhancements
- Replace IP-based identity with authentication.
- Improve emission factors by region/grid mix and vehicle efficiency.
- Expand habit catalog and allow custom actions.
- Add deeper weekly analytics (trend lines, goals per category, category rotation strategies).
- Offline-first storage with background sync.

---

## Testing
Minimum checks during local development:
- ✓ User onboarding (`/api/calculate`)
- ✓ Action logging (`/api/actions/log`) and daily duplicate guard
- ✓ Badge generation / unlocking
- ✓ Streak tracking and reset behavior
- ✓ Database persistence across refresh

(Recommended) Add automated tests for any deterministic helper utilities introduced for weekly insight calculations.

---

## Author
**Angothu Adhisheshu**

---

## License
This project is provided as-is for demonstration and educational purposes.

