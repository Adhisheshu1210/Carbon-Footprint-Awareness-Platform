# EcoTrace — Carbon Footprint Awareness & Gamification Platform

EcoTrace helps individuals **track daily eco-actions**, visualize their estimated **carbon impact**, and stay motivated with a **streak + badge** system.

> Built as a full-stack web app using **React + TypeScript**, **Express**, and **SQLite**.

---

## Repository

- **Repo:** https://github.com/Adhisheshu1210/Carbon-Footprint-Awareness-Platform.git

---

## Demo Video

- **YouTube Demo:** https://www.youtube.com/watch?v=JCERvxT2qTk

---

## Features

- **Onboarding calculator** to estimate baseline emissions (housing, transport, food, consumption).
- **Daily eco-action logging** (e.g., public transit, plant-based meals, unplug standby power).
- **Streak tracking** for consistent check-ins.
- **Badges & achievements** unlocked based on activity.
- **History view** to inspect past check-ins.
- Uses a lightweight **SQLite** database for local persistence.

---

## Tech Stack

- **Frontend:** React, TypeScript, TailwindCSS (via Vite)
- **Backend:** Node.js, Express
- **Database:** SQLite (`eco_trace.db`)
- **Dev tooling:** Vite, TS

---

## Local Setup

### 1) Install dependencies

```bash
npm install
```

### 2) Run the app

```bash
npm run dev
```

The server starts on:

- `http://localhost:3000`

---

## How It Works (High Level)

1. **Onboarding** collects user assumptions (electricity, heating fuel, car type, diet, etc.).
2. The app computes an estimated emissions breakdown using configurable coefficients.
3. Users then **log daily eco-actions**.
4. EcoTrace updates:
   - day streak
   - unlocked badges
   - activity history

---

## Project Structure

- `src/` — React frontend components and types
- `server.ts` — Express server + SQLite persistence + API endpoints
- `eco_trace.db` — SQLite database file (generated/used at runtime)

---

## Author

**Angothu Adhisheshu**

---

## License

This project is provided as-is for demonstration and educational purposes.

