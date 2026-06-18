import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import sqlite3 from "sqlite3";
import { UserProfile, OnboardingAnswers, CarbonBreakdown, LoggedAction } from "./src/types";

type DayStreakResponse = {
  success: boolean;
  username?: string;
  streak: number;
  lastActiveDate: string | null;
  days: Array<{
    date: string;
    checkedIn: boolean;
    addedCount: number;
    removedCount: number;
  }>;
};


// Professional SQLite Database File location
const DB_FILE = path.join(process.cwd(), "eco_trace.db");
const db = new sqlite3.Database(DB_FILE);

// Core daily Eco-friendly habits definitions
const RECURRING_HABITS = [
  { id: "habit-transit", name: "Took public transit instead of driving", category: "transport", co2SavedKg: 2.4, description: "Substituted car travel with subway, train, or bus transit.", icon: "Bus" },
  { id: "habit-plant-based", name: "Ate a 100% plant-based meal", category: "food", co2SavedKg: 1.2, description: "Ate completely vegan or vegetarian, cutting resource-heavy diet factors.", icon: "Leaf" },
  { id: "habit-vampire", name: "Unplugged standby electronics", category: "housing", co2SavedKg: 0.4, description: "Eliminated phantom energy loads on unused appliances.", icon: "Plug" },
  { id: "habit-dryer", name: "Line-dried laundry", category: "housing", co2SavedKg: 0.8, description: "Bypassed electricity-hungry tumble dryer cycle.", icon: "Sun" },
  { id: "habit-carpool", name: "Shared a ride / Carpooled", category: "transport", co2SavedKg: 1.8, description: "Halved individual travel footprint by sharing with a friend.", icon: "Users" },
  { id: "habit-bike", name: "Walked or biked for short trip", category: "transport", co2SavedKg: 1.5, description: "Zero-tailpipe emissions for basic utility trips.", icon: "Bike" },
  { id: "habit-thermostat", name: "Adjusted thermostat by 2°F", category: "housing", co2SavedKg: 1.1, description: "Programmed furnace/AC lower in winter or higher in summer.", icon: "Thermometer" },
  { id: "habit-reusable", name: "Avoided single-use packaging", category: "consumption", co2SavedKg: 0.5, description: "Brought personal coffee mug, bottle, or fabric shopping bag.", icon: "Package" },
  { id: "habit-secondhand", name: "Purchased second-hand or repaired key item", category: "consumption", co2SavedKg: 2.0, description: "Skipped high-upstream carbon supply chains through thrift.", icon: "RefreshCw" }
];

// Helper Promise wrappers for sqlite3
function runQuery(sql: string, params: any[] = []): Promise<any> {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function getQuery(sql: string, params: any[] = []): Promise<any> {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function allQuery(sql: string, params: any[] = []): Promise<any[]> {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

// Format utilities
function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
}

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

// Extract caller identity (client IP from headers)
function getRequestIp(req: express.Request): string | null {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" || Array.isArray(xff)) {
    const raw = Array.isArray(xff) ? xff[0] : xff;
    const first = raw.split(",")[0]?.trim();
    return first || null;
  }

  // Express populates req.ip (may be ::ffff:IPv4)
  const ip = (req.ip || "").toString();
  if (!ip) return null;
  return ip.replace(/^::ffff:/, "");
}

function getDefaultUsernameFromIp(ip: string) {
  // Keep it readable and stable
  return `IP User ${ip}`;
}

async function resolveUsernameForIp(ip: string): Promise<string> {
  // Ensure identity row exists (default nickname auto-generated)
  const existing = await getQuery(`SELECT username FROM user_identities WHERE ip = ?`, [ip]);
  if (existing?.username) return existing.username as string;

  const username = getDefaultUsernameFromIp(ip);
  const now = new Date().toISOString();
  await runQuery(
    `INSERT OR IGNORE INTO user_identities (ip, username, createdAt, lastActiveDate) VALUES (?, ?, ?, NULL)`,
    [ip, username, now]
  );
  return username;
}



// Database schema and record initializer
function initializeDb(): Promise<void> {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run(`
        CREATE TABLE IF NOT EXISTS user_profile (
          id INTEGER PRIMARY KEY,
          onboarded INTEGER DEFAULT 0,
          electricityKwh REAL DEFAULT 350,
          heatingFuel TEXT DEFAULT 'gas',
          weeklyCarMileage REAL DEFAULT 120,
          carType TEXT DEFAULT 'gasoline',
          shortFlights INTEGER DEFAULT 4,
          longFlights INTEGER DEFAULT 1,
          dietType TEXT DEFAULT 'omnivore',
          monthlyShoppingSpend REAL DEFAULT 250,
          housingBreakdown REAL DEFAULT 0,
          transportBreakdown REAL DEFAULT 0,
          foodBreakdown REAL DEFAULT 0,
          consumptionBreakdown REAL DEFAULT 0,
          totalBreakdown REAL DEFAULT 0,
          streak INTEGER DEFAULT 3,
          lastLoggedDate TEXT
        )
      `, (err) => {
        if (err) return reject(err);
      });

      // Daily add/remove event history (per username + per date)
      db.run(`
        CREATE TABLE IF NOT EXISTS user_events_day (
          id TEXT PRIMARY KEY,
          username TEXT NOT NULL,
          eventDate TEXT NOT NULL, -- YYYY-MM-DD UTC
          ip TEXT,
          actionId TEXT NOT NULL,
          actionName TEXT NOT NULL,
          category TEXT NOT NULL,
          co2SavedKg REAL NOT NULL,
          op TEXT NOT NULL CHECK (op IN ('add','remove')),
          timestamp TEXT NOT NULL
        )
      `, (err) => {
        if (err) return reject(err);
      });

      // IP-based user identity (editable nickname per IP)
      db.run(`
        CREATE TABLE IF NOT EXISTS user_identities (
          ip TEXT PRIMARY KEY,
          username TEXT NOT NULL,
          createdAt TEXT NOT NULL,
          lastActiveDate TEXT
        )
      `, (err) => {
        if (err) return reject(err);
      });


      // Legacy table (still used for UI stream & backward compatibility)
      db.run(`
        CREATE TABLE IF NOT EXISTS logged_actions (
          id TEXT PRIMARY KEY,
          actionId TEXT,
          actionName TEXT,
          category TEXT,
          co2SavedKg REAL,
          timestamp TEXT
        )
      `, (err) => {
        if (err) return reject(err);
      });

      db.run(`
        CREATE TABLE IF NOT EXISTS user_badges (
          badgeName TEXT PRIMARY KEY
        )
      `, (err) => {
        if (err) return reject(err);
      });


      // Seed core elements when database record count is empty
      db.get("SELECT id FROM user_profile WHERE id = 1", (err, row) => {
        if (err) return reject(err);

        if (!row) {
          const yesterdayString = getYesterdayDateString();

          db.run(`
            INSERT INTO user_profile (
              id, onboarded, electricityKwh, heatingFuel, weeklyCarMileage, carType,
              shortFlights, longFlights, dietType, monthlyShoppingSpend, 
              housingBreakdown, transportBreakdown, foodBreakdown, consumptionBreakdown, totalBreakdown,
              streak, lastLoggedDate
            ) VALUES (
              1, 1, 350, 'gas', 120, 'gasoline', 
              4, 1, 'omnivore', 250,
              2.682, 3.622, 2.2, 0.36, 8.864,
              3, ?
            )
          `, [yesterdayString], (err) => {
            if (err) return reject(err);

            // Populate mock historical daily logged actions
            db.run(`INSERT OR IGNORE INTO logged_actions (id, actionId, actionName, category, co2SavedKg, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
              ["act-1", "habit-plant-based", "Ate a 100% plant-based meal", "food", 1.2, new Date(Date.now() - 48 * 3600 * 1000).toISOString()]
            );
            db.run(`INSERT OR IGNORE INTO logged_actions (id, actionId, actionName, category, co2SavedKg, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
              ["act-2", "habit-transit", "Took public transit instead of driving", "transport", 2.4, new Date(Date.now() - 24 * 3600 * 1000).toISOString()]
            );
            db.run(`INSERT OR IGNORE INTO logged_actions (id, actionId, actionName, category, co2SavedKg, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
              ["act-3", "habit-vampire", "Unplugged standby electronics", "housing", 0.4, new Date(Date.now() - 20 * 3600 * 1000).toISOString()]
            );

            // Populate matching initial earned badge certifications for mock start
            db.run(`INSERT OR IGNORE INTO user_badges (badgeName) VALUES ('Energy Saver')`);
            db.run(`INSERT OR IGNORE INTO user_badges (badgeName) VALUES ('Consistent Eco-Citizen')`, (err) => {
              if (err) return reject(err);

              // Clean up legacy JSON DB if it remains
              try {
                const oldDb = path.join(process.cwd(), "eco_trace_db.json");
                if (fs.existsSync(oldDb)) {
                  fs.unlinkSync(oldDb);
                }
              } catch (e) {
                // Ignore silent cleanup errors of deprecated files
              }

              resolve();
            });
          });
        } else {
          resolve();
        }
      });
    });
  });
}

// Retrieve fully synthesized UserProfile out of SQLite tables
async function loadFullProfile(): Promise<UserProfile> {
  const profileRow = await getQuery("SELECT * FROM user_profile WHERE id = 1");
  if (!profileRow) {
    throw new Error("Missing user profile template in SQLite.");
  }

  const actionRows = await allQuery("SELECT * FROM logged_actions ORDER BY timestamp DESC");
  const badgeRows = await allQuery("SELECT * FROM user_badges");

  const formattedProfile: UserProfile = {
    onboarded: profileRow.onboarded === 1,
    answers: {
      electricityKwh: profileRow.electricityKwh,
      heatingFuel: profileRow.heatingFuel as any,
      weeklyCarMileage: profileRow.weeklyCarMileage,
      carType: profileRow.carType as any,
      shortFlights: profileRow.shortFlights,
      longFlights: profileRow.longFlights,
      dietType: profileRow.dietType as any,
      monthlyShoppingSpend: profileRow.monthlyShoppingSpend
    },
    breakdown: {
      housing: profileRow.housingBreakdown,
      transport: profileRow.transportBreakdown,
      food: profileRow.foodBreakdown,
      consumption: profileRow.consumptionBreakdown,
      total: profileRow.totalBreakdown
    },
    streak: profileRow.streak,
    lastLoggedDate: profileRow.lastLoggedDate || null,
    loggedActions: actionRows.map((row) => ({
      id: row.id,
      actionId: row.actionId,
      actionName: row.actionName,
      category: row.category as any,
      co2SavedKg: row.co2SavedKg,
      timestamp: row.timestamp
    })),
    badges: badgeRows.map((badge) => badge.badgeName)
  };

  return formattedProfile;
}

// Calculate EPA/DEFRA Multiplier equations
function calculateCarbonMTCO2e(inputs: OnboardingAnswers): CarbonBreakdown {
  // 1. Home Electricity
  const annualElectricityKg = inputs.electricityKwh * 12 * 0.37;
  
  let annualHeatingKg = 0;
  switch (inputs.heatingFuel) {
    case "gas":
      annualHeatingKg = 2200;
      break;
    case "oil":
      annualHeatingKg = 3100;
      break;
    case "propane":
      annualHeatingKg = 1800;
      break;
    case "electric":
      annualHeatingKg = 800;
      break;
    case "none":
    default:
      annualHeatingKg = 0;
  }
  const housingMTCO2e = (annualElectricityKg + annualHeatingKg) / 1000;

  // 2. Transport Mileage Commute
  let engineFactor = 0.38;
  switch (inputs.carType) {
    case "gasoline":
      engineFactor = 0.38;
      break;
    case "diesel":
      engineFactor = 0.40;
      break;
    case "hybrid":
      engineFactor = 0.19;
      break;
    case "electric":
      engineFactor = 0.06;
      break;
    case "none":
    default:
      engineFactor = 0;
  }
  const carAnnualKg = inputs.weeklyCarMileage * 52 * engineFactor;
  const shortFlightsKg = inputs.shortFlights * 250;
  const longFlightsKg = inputs.longFlights * 850;
  
  const transportMTCO2e = (carAnnualKg + shortFlightsKg + longFlightsKg) / 1000;

  // 3. Diet Prefs
  let foodKg = 2200;
  switch (inputs.dietType) {
    case "vegan":
      foodKg = 900;
      break;
    case "vegetarian":
      foodKg = 1400;
      break;
    case "omnivore":
      foodKg = 2200;
      break;
    case "meat_heavy":
      foodKg = 3400;
      break;
  }
  const foodMTCO2e = foodKg / 1000;

  // 4. Retail Shopping Consumption
  const consumptionKg = inputs.monthlyShoppingSpend * 12 * 0.12;
  const consumptionMTCO2e = consumptionKg / 1000;

  const total = housingMTCO2e + transportMTCO2e + foodMTCO2e + consumptionMTCO2e;

  return {
    housing: parseFloat(housingMTCO2e.toFixed(3)),
    transport: parseFloat(transportMTCO2e.toFixed(3)),
    food: parseFloat(foodMTCO2e.toFixed(3)),
    consumption: parseFloat(consumptionMTCO2e.toFixed(3)),
    total: parseFloat(total.toFixed(3))
  };
}

// Compute a day-wise streak (starts at 0) from day history.
function computeDayStreakFromEventsDayRows(rows: Array<{ eventDate: string; addedCount: number }>, todayStr: string) {
  const map = new Map<string, number>();
  for (const r of rows) map.set(r.eventDate, r.addedCount);

  // Day is checked-in if addedCount > 0
  const isCheckedIn = (d: string) => (map.get(d) || 0) > 0;

  let streak = 0;
  if (!isCheckedIn(todayStr)) return { streak: 0, lastActiveDate: null as string | null };

  let cursor = todayStr;
  while (isCheckedIn(cursor)) {
    streak += 1;
    const nextDate = new Date(cursor + "T00:00:00.000Z");
    nextDate.setUTCDate(nextDate.getUTCDate() - 1);
    cursor = nextDate.toISOString().split("T")[0];
  }

  // last active date is the earliest date included in streak? or today if streak>0
  // For now: lastActiveDate = todayStr
  return { streak, lastActiveDate: todayStr };
}

async function refreshBadges(profile: UserProfile, dayStreak: number): Promise<string[]> {
//async function refreshBadges(profile: UserProfile, dayStreak: number = profile.streak): Promise<string[]> {
  const currentBadges = new Set<string>();
  const actions = profile.loggedActions;


  // 1. Energy Saver badge: Logged 3 or more housing actions
  const housingCount = actions.filter((a) => a.category === "housing").length;
  if (housingCount >= 3) currentBadges.add("Energy Saver");

  // 2. Transit Champion badge: Logged 3 or more transport actions
  const transportCount = actions.filter((a) => a.category === "transport").length;
  if (transportCount >= 3) currentBadges.add("Transit Champion");

  // 3. Green Chef badge: Logged 3 or more food actions
  const foodCount = actions.filter((a) => a.category === "food").length;
  if (foodCount >= 3) currentBadges.add("Green Chef");

  // 4. Consumption Crusader: Logged 2 or more retail checks
  const consumptionCount = actions.filter((a) => a.category === "consumption").length;
  if (consumptionCount >= 2) currentBadges.add("Consumption Crusader");

  // 5. Consistent Eco-Citizen: 3+ days streak
  if (profile.streak >= 3) currentBadges.add("Consistent Eco-Citizen");
  if (profile.streak >= 7) currentBadges.add("Eco Zealot");

  // Synchronize new badges into SQLite
  await runQuery("DELETE FROM user_badges");
  for (const match of currentBadges) {
    await runQuery("INSERT OR IGNORE INTO user_badges (badgeName) VALUES (?)", [match]);
  }

  return Array.from(currentBadges);
}

// Start backend Express server with solid SQLite connections
async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helpers for streak calendar/history
  const getDateFromIso = (iso: string): string => iso.split("T")[0];

  // Returns streak info based purely on unique check-in dates
  const computeStreakFromDates = (checkInDates: string[], todayStr: string) => {
    const unique = Array.from(new Set(checkInDates)).sort();
    const dateSet = new Set(unique);

    const hasToday = dateSet.has(todayStr);
    let streak = 0;

    // Streak is counted only if there's a check-in today
    if (!hasToday) return { streak: 0, uniqueDates: unique };

    // Walk backwards from today while dates exist
    let cursor = todayStr;
    while (dateSet.has(cursor)) {
      streak += 1;
      const d = new Date(cursor + "T00:00:00.000Z");
      d.setUTCDate(d.getUTCDate() - 1);
      cursor = d.toISOString().split("T")[0];
    }

    return { streak, uniqueDates: unique };
  };



  // Initialize DB tables and seed records first
  try {
    await initializeDb();
    console.log("SQLite database trace connection fully validated.");
  } catch (dbErr) {
    console.error("FATAL: Could not initialize SQLite database tables:", dbErr);
    process.exit(1);
  }

  // GET available Eco-habits
  app.get("/api/habits", (req, res) => {
    res.json(RECURRING_HABITS);
  });

  // Badge definitions (used for frontend display / completeness)
  const BADGE_DEFINITIONS = [
    { id: "Consistent Eco-Citizen", name: "Consistent Eco-Citizen", description: "Maintained a sustainable check-in streak of 3+ days.", icon: "🔥", color: "amber" },
    { id: "Energy Saver", name: "Energy Saver", description: "Logged at least 3 energy saving actions in the Home.", icon: "⚡", color: "orange" },
    { id: "Transit Champion", name: "Transit Champion", description: "Substituted car rides for public transit 3+ times.", icon: "🚌", color: "blue" },
    { id: "Green Chef", name: "Green Chef", description: "Chose plant-based nutrition meals 3+ times.", icon: "🥗", color: "emerald" },
    { id: "Consumption Crusader", name: "Consumption Crusader", description: "Purchased second-hand items or avoided packaging.", icon: "📦", color: "fuchsia" },
    { id: "Eco Zealot", name: "Eco Zealot", description: "Achieved a consecutive logging milestone of 7+ days.", icon: "⭐", color: "indigo" }
  ];

  // GET badge catalog/metadata
  app.get("/api/badges", async (req, res) => {

    try {
      const profile = await loadFullProfile();
      res.json({
        success: true,
        unlocked: profile.badges,
        badges: BADGE_DEFINITIONS
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET progress meta (counts + next unlock thresholds)
  app.get("/api/progress", async (req, res) => {
    try {
      const profile = await loadFullProfile();
      const actions = profile.loggedActions;

      const counts = {
        housing: actions.filter((a) => a.category === "housing").length,
        transport: actions.filter((a) => a.category === "transport").length,
        food: actions.filter((a) => a.category === "food").length,
        consumption: actions.filter((a) => a.category === "consumption").length
      };

      const streak = profile.streak;

      const next = {
        badges: {
          Energy_Saver: { unlockAt: 3, count: counts.housing, name: "Energy Saver" },
          Transit_Champion: { unlockAt: 3, count: counts.transport, name: "Transit Champion" },
          Green_Chef: { unlockAt: 3, count: counts.food, name: "Green Chef" },
          Consumption_Crusader: { unlockAt: 2, count: counts.consumption, name: "Consumption Crusader" },
          Consistent_Eco_Citizen: { unlockAt: 3, count: streak, name: "Consistent Eco-Citizen", type: "streak" },
          Eco_Zealot: { unlockAt: 7, count: streak, name: "Eco Zealot", type: "streak" }
        }
      };

      res.json({ success: true, counts, streak, next });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });


  // GET User dashboard metrics status and profile
  app.get("/api/dashboard", async (req, res) => {
    try {
      const profile = await loadFullProfile();
      res.json({
        success: true,
        profile,
        nationalAvgAnnual: 16.0,
        habits: RECURRING_HABITS
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST Reset/Restart back to empty onboarding wizard
  app.post("/api/reset", async (req, res) => {
    try {
      // Clear database logs completely
      await runQuery("DELETE FROM logged_actions");
      await runQuery("DELETE FROM user_badges");
      
      // Update the user profile back to non-onboarded blank settings
      await runQuery(`
        UPDATE user_profile SET
          onboarded = 0,
          electricityKwh = 0,
          heatingFuel = 'none',
          weeklyCarMileage = 0,
          carType = 'none',
          shortFlights = 0,
          longFlights = 0,
          dietType = 'omnivore',
          monthlyShoppingSpend = 0,
          housingBreakdown = 0,
          transportBreakdown = 0,
          foodBreakdown = 0,
          consumptionBreakdown = 0,
          totalBreakdown = 0,
          streak = 0,
          lastLoggedDate = NULL
        WHERE id = 1
      `);

      const profile = await loadFullProfile();
      res.json({ success: true, profile });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST Process onboarding outputs and save to DB
  app.post("/api/calculate", async (req, res) => {

    try {
      const answers: OnboardingAnswers = req.body;
      if (!answers) {
        return res.status(400).json({ success: false, error: "Missing onboarding configuration inputs." });
      }

      const breakdown = calculateCarbonMTCO2e(answers);

      // Save onboarding answers and calculated breakdown directly to SQL
      await runQuery(`
        UPDATE user_profile SET
          onboarded = 1,
          electricityKwh = ?,
          heatingFuel = ?,
          weeklyCarMileage = ?,
          carType = ?,
          shortFlights = ?,
          longFlights = ?,
          dietType = ?,
          monthlyShoppingSpend = ?,
          housingBreakdown = ?,
          transportBreakdown = ?,
          foodBreakdown = ?,
          consumptionBreakdown = ?,
          totalBreakdown = ?
        WHERE id = 1
      `, [
        answers.electricityKwh,
        answers.heatingFuel,
        answers.weeklyCarMileage,
        answers.carType,
        answers.shortFlights,
        answers.longFlights,
        answers.dietType,
        answers.monthlyShoppingSpend,
        breakdown.housing,
        breakdown.transport,
        breakdown.food,
        breakdown.consumption,
        breakdown.total
      ]);

      const profile = await loadFullProfile();
      res.json({ success: true, profile });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

// POST Record a daily eco-habit saving action
  app.post("/api/actions/log", async (req, res) => {

    try {
      const { actionId } = req.body;
      const habit = RECURRING_HABITS.find((h) => h.id === actionId);

      const ip = getRequestIp(req) || "unknown";
      const username = await resolveUsernameForIp(ip);

      const nowTs = new Date().toISOString();
      const todayStr = getTodayDateString();

      if (!habit) {
        return res.status(400).json({ success: false, error: "No such eco action found." });
      }

      // Duplicate guard: prevent logging the same habit more than once per day per IP-user
      const existingToday = await getQuery(
        `SELECT id FROM user_events_day
         WHERE username = ? AND actionId = ? AND eventDate = ?
         LIMIT 1`,
        [username, habit.id, todayStr]
      );


      if (existingToday) {
        // Still return profile so UI stays consistent; streak/badges won't change.
        const profile = await loadFullProfile();
        return res.json({ success: true, duplicate: true, profile });
      }

      const tempProfile = await loadFullProfile();

      // Implement streak arithmetic calculations
      let currentStreak = tempProfile.streak;
      if (tempProfile.lastLoggedDate) {
        if (tempProfile.lastLoggedDate === todayStr) {
          // Already logged on today's calendar date, maintain but don't add
        } else if (tempProfile.lastLoggedDate === getYesterdayDateString()) {
          // Continuous check-in from yesterday, increment streak
          currentStreak += 1;
        } else {
          // Day missed, reset streak to initial
          currentStreak = 1;
        }
      } else {
        // First log
        currentStreak = 1;
      }

      // Add checked action log to legacy table (existing UI)
      const actionUuID = "act-" + Math.random().toString(36).substring(2, 9);

      await runQuery(`
        INSERT INTO logged_actions (id, actionId, actionName, category, co2SavedKg, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [actionUuID, habit.id, habit.name, habit.category, habit.co2SavedKg, nowTs]);

      // Also append to per-user/day add/remove event stream
      const eventId = `evt-add-${actionUuID}`;
      await runQuery(`
        INSERT INTO user_events_day (
          id, username, eventDate, ip,
          actionId, actionName, category, co2SavedKg,
          op, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'add', ?)
      `, [
        eventId,
        username,
        todayStr,
        ip,
        habit.id,
        habit.name,
        habit.category,
        habit.co2SavedKg,
        nowTs
      ]);

      // Update last active date for this IP-user
      await runQuery(
        `UPDATE user_identities SET lastActiveDate = ? WHERE ip = ?`,
        [todayStr, ip]
      );


      // Read current actions checklist to compile reward thresholds
      const partialProfile = await loadFullProfile();
      partialProfile.streak = currentStreak;

      // Unlocks badge metrics in badges SQL table
      await refreshBadges(partialProfile);

      // Save user metrics updates
      await runQuery(`
        UPDATE user_profile SET
          streak = ?,
          lastLoggedDate = ?
        WHERE id = 1
      `, [currentStreak, todayStr]);

      const profile = await loadFullProfile();
      res.json({ success: true, duplicate: false, profile });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });


  // GET Day-wise reduction stream for a specific IP-user nickname
  // Response: newest -> oldest, with per-day added/removed counts + latest timestamp of each op
  app.get("/api/day-streak", async (req, res) => {
    try {
      const username = (req.query.username as string | undefined) || "default";


      const todayStr = getTodayDateString();
      const daysToShow = 30;

      // Fetch events for user
      const dateRows = await allQuery(
        `SELECT eventDate,
                SUM(CASE WHEN op='add' THEN 1 ELSE 0 END) AS addedCount,
                SUM(CASE WHEN op='remove' THEN 1 ELSE 0 END) AS removedCount,
                MAX(CASE WHEN op='add' THEN timestamp ELSE NULL END) AS lastAddTs,
                MAX(CASE WHEN op='remove' THEN timestamp ELSE NULL END) AS lastRemoveTs
           FROM user_events_day
          WHERE username = ?
          GROUP BY eventDate
          ORDER BY eventDate DESC
          LIMIT ?`,
        [username, daysToShow]
      );

      const eventMap = new Map<string, { addedCount: number; removedCount: number; lastAddTs: string | null; lastRemoveTs: string | null }>();
      for (const r of dateRows as any[]) {
        eventMap.set(r.eventDate, {
          addedCount: Number(r.addedCount || 0),
          removedCount: Number(r.removedCount || 0),
          lastAddTs: r.lastAddTs || null,
          lastRemoveTs: r.lastRemoveTs || null
        });
      }

      const days: Array<{
        date: string;
        checkedIn: boolean;
        addedCount: number;
        removedCount: number;
      }> = [];

      const d0 = new Date(todayStr + "T00:00:00.000Z");
      for (let i = 0; i < daysToShow; i++) {
        const d = new Date(d0);
        d.setUTCDate(d0.getUTCDate() - i);
        const date = d.toISOString().split("T")[0];
        const ev = eventMap.get(date) || { addedCount: 0, removedCount: 0, lastAddTs: null, lastRemoveTs: null };
        days.push({
          date,
          checkedIn: ev.addedCount > 0,
          addedCount: ev.addedCount,
          removedCount: ev.removedCount,
        });
      }

      // streak starting at 0, increments while checked-in; uses per-day addedCount>0
      let streak = 0;
      for (let i = 0; i < daysToShow; i++) {
        const day = days[i];
        if (!day.checkedIn) break;
        streak += 1;
      }

      const lastActiveDate = streak > 0 ? days[0].date : null;

      res.json({
        success: true,
        username,
        streak,
        lastActiveDate,
        days
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET Today's actions only (legacy for existing UI stream)
  app.get("/api/actions/today", async (req, res) => {
    try {
      const todayStr = getTodayDateString();
      const rows = await allQuery(
        `SELECT * FROM logged_actions WHERE timestamp IS NOT NULL AND substr(timestamp, 1, 10) = ? ORDER BY timestamp DESC`,
        [todayStr]
      );

      res.json({
        success: true,
        today: rows.map((row) => ({
          id: row.id,
          actionId: row.actionId,
          actionName: row.actionName,
          category: row.category,
          co2SavedKg: row.co2SavedKg,
          timestamp: row.timestamp
        }))
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET ALL USERS (IP-based) history overview
  app.get("/api/users", async (req, res) => {
    try {
      const rows = await allQuery(
        `SELECT ip, username, createdAt, lastActiveDate FROM user_identities ORDER BY createdAt DESC`
      );

      const todayStr = getTodayDateString();

      const users = [] as Array<{
        ip: string;
        username: string;
        lastActiveDate: string | null;
        streak: number;
        totalAdds: number;
        totalRemoves: number;
      }>;

      for (const r of rows as any[]) {
        const ip = r.ip as string;
        const username = r.username as string;

        const totals = await getQuery(
          `SELECT
              SUM(CASE WHEN op='add' THEN 1 ELSE 0 END) AS totalAdds,
              SUM(CASE WHEN op='remove' THEN 1 ELSE 0 END) AS totalRemoves
           FROM user_events_day
           WHERE username = ?`,
          [username]
        );

        const dayRows = await allQuery(
          `SELECT eventDate,
                  SUM(CASE WHEN op='add' THEN 1 ELSE 0 END) AS addedCount
             FROM user_events_day
            WHERE username = ?
            GROUP BY eventDate`,
          [username]
        );

        const dateRowsForStreak = (dayRows || []).map((x: any) => ({ eventDate: x.eventDate, addedCount: Number(x.addedCount || 0) }));
        const streakInfo = computeDayStreakFromEventsDayRows(dateRowsForStreak, todayStr);

        users.push({
          ip,
          username,
          lastActiveDate: r.lastActiveDate || null,
          streak: streakInfo.streak,
          totalAdds: Number(totals?.totalAdds || 0),
          totalRemoves: Number(totals?.totalRemoves || 0)
        });
      }

      res.json({ success: true, users });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // RENAME a user IP
  app.put("/api/users/:ip/rename", async (req, res) => {
    try {
      const ip = req.params.ip;
      const { username } = req.body || {};
      if (!ip || typeof username !== "string" || !username.trim()) {
        return res.status(400).json({ success: false, error: "Invalid ip or username." });
      }

      await runQuery(
        `UPDATE user_identities SET username = ? WHERE ip = ?`,
        [username.trim(), ip]
      );

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET per-user history details
  app.get("/api/users/:ip/history", async (req, res) => {
    try {

      const ip = req.params.ip;
      const days = Math.max(1, Math.min(60, Number(req.query.days || 30)));

      const username = await resolveUsernameForIp(ip);
      const todayStr = getTodayDateString();

      const dateRows = await allQuery(
        `SELECT eventDate,
                SUM(CASE WHEN op='add' THEN 1 ELSE 0 END) AS addedCount,
                SUM(CASE WHEN op='remove' THEN 1 ELSE 0 END) AS removedCount
           FROM user_events_day
          WHERE username = ?
          GROUP BY eventDate
          ORDER BY eventDate DESC
          LIMIT ?`,
        [username, days]
      );

      const eventMap = new Map<string, { addedCount: number; removedCount: number }>();
      for (const r of dateRows as any[]) {
        eventMap.set(r.eventDate, {
          addedCount: Number(r.addedCount || 0),
          removedCount: Number(r.removedCount || 0)
        });
      }

      const daysArr: Array<{ date: string; addedCount: number; removedCount: number; checkedIn: boolean }> = [];
      const d0 = new Date(todayStr + "T00:00:00.000Z");
      for (let i = 0; i < days; i++) {
        const d = new Date(d0);
        d.setUTCDate(d0.getUTCDate() - i);
        const date = d.toISOString().split("T")[0];
        const ev = eventMap.get(date) || { addedCount: 0, removedCount: 0 };
        daysArr.push({ date, addedCount: ev.addedCount, removedCount: ev.removedCount, checkedIn: ev.addedCount > 0 });
      }

      // Streak from day-wise addedCount>0
      const dayStreakRows = (dateRows || []).map((x: any) => ({ eventDate: x.eventDate, addedCount: Number(x.addedCount || 0) }));
      const streakInfo = computeDayStreakFromEventsDayRows(dayStreakRows, todayStr);

      // Completed tasks (habits) in this window, based on add events
      const habitRows = await allQuery(
        `SELECT actionId, actionName, category
           FROM user_events_day
          WHERE username = ? AND op='add'
          GROUP BY actionId, actionName, category
          ORDER BY MAX(timestamp) DESC
          `,
        [username]
      );

      res.json({
        success: true,
        username,
        ip,
        streak: streakInfo.streak,
        lastActiveDate: await getQuery(`SELECT lastActiveDate FROM user_identities WHERE ip = ?`, [ip]).then((r: any) => r?.lastActiveDate || null),
        days: daysArr,
        completedHabits: (habitRows as any[]).map((h) => ({
          actionId: h.actionId,
          actionName: h.actionName,
          category: h.category
        }))
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET active users leaderboard (last N days)
  app.get("/api/users/active", async (req, res) => {
    try {
      const days = Math.max(1, Math.min(60, Number(req.query.days || 14)));
      const fromDate = new Date();
      fromDate.setUTCDate(fromDate.getUTCDate() - (days - 1));
      const fromStr = fromDate.toISOString().split("T")[0];

      const rows = await allQuery(
        `SELECT ip, username, lastActiveDate
           FROM user_identities
          WHERE lastActiveDate IS NOT NULL AND lastActiveDate >= ?
          ORDER BY lastActiveDate DESC`,
        [fromStr]
      );

      const users = [] as any[];
      const todayStr = getTodayDateString();

      for (const r of rows as any[]) {
        const ip = r.ip as string;
        const username = r.username as string;

        const dayRows = await allQuery(
          `SELECT eventDate,
                  SUM(CASE WHEN op='add' THEN 1 ELSE 0 END) AS addedCount
             FROM user_events_day
            WHERE username = ? AND eventDate >= ?
            GROUP BY eventDate`,
          [username, fromStr]
        );

        const streakInfo = computeDayStreakFromEventsDayRows(
          (dayRows as any[]).map((x: any) => ({ eventDate: x.eventDate, addedCount: Number(x.addedCount || 0) })),
          todayStr
        );

        users.push({
          ip,
          username,
          lastActiveDate: r.lastActiveDate || null,
          streak: streakInfo.streak
        });
      }

      res.json({ success: true, users });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
+
+  // GET streak + last N days checklist
+  // Response includes:
+  // - streak: computed current consecutive days (requires a check-in today)
+  // - days: array of { date, checkedIn }
+  app.get("/api/streak", async (req, res) => {

    try {
      const todayStr = getTodayDateString();
      const rows = await allQuery(`SELECT timestamp FROM logged_actions`);
      const allCheckInDates = rows.map((r: any) => getDateFromIso(r.timestamp));

      const uniqueDates = Array.from(new Set(allCheckInDates));
      const streakInfo = computeStreakFromDates(uniqueDates, todayStr);

      // Build last 30 days calendar (or last 14 if you prefer; keeping 30)
      const daysToShow = 30;
      const days: Array<{ date: string; checkedIn: boolean }> = [];
      const dateSet = new Set(uniqueDates);

      // Create UTC dates to avoid local timezone edge issues
      const d0 = new Date(todayStr + "T00:00:00.000Z");
      for (let i = daysToShow - 1; i >= 0; i--) {
        const d = new Date(d0);
        d.setUTCDate(d0.getUTCDate() - i);
        const date = d.toISOString().split("T")[0];
        days.push({ date, checkedIn: dateSet.has(date) });
      }

      res.json({
        success: true,
        streak: streakInfo.streak,
        lastLoggedDate: todayStr,
        days
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE a logged eco action (also recompute streak + badges)
  app.delete("/api/actions/:id", async (req, res) => {
    try {
      const dbIdParam = req.params.id;

      // Determine target log row so we can write a remove-op event for the same IP-user stream
      const targetRow = await getQuery(`SELECT * FROM logged_actions WHERE id = ?`, [dbIdParam]);

      // Delete target action log line
      const queryInfo = await runQuery("DELETE FROM logged_actions WHERE id = ?", [dbIdParam]);


      if (queryInfo.changes > 0) {
        // Recompute streak from DB after deletion
        const todayStr = getTodayDateString();
        const rows = await allQuery(`SELECT timestamp FROM logged_actions`);
        const checkInDates = Array.from(new Set(rows.map((r: any) => getDateFromIso(r.timestamp))));
        const { streak } = computeStreakFromDates(checkInDates, todayStr);

        // Persist streak + lastLoggedDate
        await runQuery(
          `UPDATE user_profile SET streak = ?, lastLoggedDate = ? WHERE id = 1`,
          [streak, streak > 0 ? todayStr : null]
        );

        // Write remove-op event into per-user/day history stream (best-effort)
        // Note: legacy logged_actions is global (single profile). To keep stream consistency,
        // we use username resolution from IP of this delete request.
        const ip = getRequestIp(req) || "unknown";

        const username = await resolveUsernameForIp(ip);
        const todayStr2 = getTodayDateString();

        if (targetRow?.actionId) {
          const eventId = `evt-remove-${dbIdParam}-${Date.now()}`;
          await runQuery(`
            INSERT INTO user_events_day (
              id, username, eventDate, ip,
              actionId, actionName, category, co2SavedKg,
              op, timestamp
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'remove', ?)
          `, [
            eventId,
            username,
            todayStr2,
            ip,
            targetRow.actionId,
            targetRow.actionName,
            targetRow.category,
            targetRow.co2SavedKg,
            new Date().toISOString()
          ]);

          await runQuery(`UPDATE user_identities SET lastActiveDate = ? WHERE ip = ?`, [todayStr2, ip]);
        }

        // Recompute badges
        const partialProfile = await loadFullProfile();
        await refreshBadges(partialProfile);

        const profile = await loadFullProfile();
        res.json({ success: true, profile });

      } else {
        res.status(404).json({ success: false, error: "Action log element not found in SQLite DB." });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });


  // Setup Vite Dev server or Serve static files
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EcoTrace full-stack SQLite engine listening on http://localhost:${PORT}`);
  });
}

startServer();
