var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_vite = require("vite");
var import_sqlite3 = __toESM(require("sqlite3"), 1);
var DB_FILE = import_path.default.join(process.cwd(), "eco_trace.db");
var db = new import_sqlite3.default.Database(DB_FILE);
var RECURRING_HABITS = [
  { id: "habit-transit", name: "Took public transit instead of driving", category: "transport", co2SavedKg: 2.4, description: "Substituted car travel with subway, train, or bus transit.", icon: "Bus" },
  { id: "habit-plant-based", name: "Ate a 100% plant-based meal", category: "food", co2SavedKg: 1.2, description: "Ate completely vegan or vegetarian, cutting resource-heavy diet factors.", icon: "Leaf" },
  { id: "habit-vampire", name: "Unplugged standby electronics", category: "housing", co2SavedKg: 0.4, description: "Eliminated phantom energy loads on unused appliances.", icon: "Plug" },
  { id: "habit-dryer", name: "Line-dried laundry", category: "housing", co2SavedKg: 0.8, description: "Bypassed electricity-hungry tumble dryer cycle.", icon: "Sun" },
  { id: "habit-carpool", name: "Shared a ride / Carpooled", category: "transport", co2SavedKg: 1.8, description: "Halved individual travel footprint by sharing with a friend.", icon: "Users" },
  { id: "habit-bike", name: "Walked or biked for short trip", category: "transport", co2SavedKg: 1.5, description: "Zero-tailpipe emissions for basic utility trips.", icon: "Bike" },
  { id: "habit-thermostat", name: "Adjusted thermostat by 2\xB0F", category: "housing", co2SavedKg: 1.1, description: "Programmed furnace/AC lower in winter or higher in summer.", icon: "Thermometer" },
  { id: "habit-reusable", name: "Avoided single-use packaging", category: "consumption", co2SavedKg: 0.5, description: "Brought personal coffee mug, bottle, or fabric shopping bag.", icon: "Package" },
  { id: "habit-secondhand", name: "Purchased second-hand or repaired key item", category: "consumption", co2SavedKg: 2, description: "Skipped high-upstream carbon supply chains through thrift.", icon: "RefreshCw" }
];
function runQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}
function getQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}
function allQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}
function getYesterdayDateString() {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
}
function getTodayDateString() {
  return (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
}
function initializeDb() {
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
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          createdAt TEXT NOT NULL
        )
      `, (err) => {
        if (err) return reject(err);
      });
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
          `, [yesterdayString], (err2) => {
            if (err2) return reject(err2);
            db.run(
              `INSERT OR IGNORE INTO logged_actions (id, actionId, actionName, category, co2SavedKg, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
              ["act-1", "habit-plant-based", "Ate a 100% plant-based meal", "food", 1.2, new Date(Date.now() - 48 * 3600 * 1e3).toISOString()]
            );
            db.run(
              `INSERT OR IGNORE INTO logged_actions (id, actionId, actionName, category, co2SavedKg, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
              ["act-2", "habit-transit", "Took public transit instead of driving", "transport", 2.4, new Date(Date.now() - 24 * 3600 * 1e3).toISOString()]
            );
            db.run(
              `INSERT OR IGNORE INTO logged_actions (id, actionId, actionName, category, co2SavedKg, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
              ["act-3", "habit-vampire", "Unplugged standby electronics", "housing", 0.4, new Date(Date.now() - 20 * 3600 * 1e3).toISOString()]
            );
            db.run(`INSERT OR IGNORE INTO user_badges (badgeName) VALUES ('Energy Saver')`);
            db.run(`INSERT OR IGNORE INTO user_badges (badgeName) VALUES ('Consistent Eco-Citizen')`, (err3) => {
              if (err3) return reject(err3);
              try {
                const oldDb = import_path.default.join(process.cwd(), "eco_trace_db.json");
                if (import_fs.default.existsSync(oldDb)) {
                  import_fs.default.unlinkSync(oldDb);
                }
              } catch (e) {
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
async function loadFullProfile() {
  const profileRow = await getQuery("SELECT * FROM user_profile WHERE id = 1");
  if (!profileRow) {
    throw new Error("Missing user profile template in SQLite.");
  }
  const actionRows = await allQuery("SELECT * FROM logged_actions ORDER BY timestamp DESC");
  const badgeRows = await allQuery("SELECT * FROM user_badges");
  const formattedProfile = {
    onboarded: profileRow.onboarded === 1,
    answers: {
      electricityKwh: profileRow.electricityKwh,
      heatingFuel: profileRow.heatingFuel,
      weeklyCarMileage: profileRow.weeklyCarMileage,
      carType: profileRow.carType,
      shortFlights: profileRow.shortFlights,
      longFlights: profileRow.longFlights,
      dietType: profileRow.dietType,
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
      category: row.category,
      co2SavedKg: row.co2SavedKg,
      timestamp: row.timestamp
    })),
    badges: badgeRows.map((badge) => badge.badgeName)
  };
  return formattedProfile;
}
function calculateCarbonMTCO2e(inputs) {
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
  const housingMTCO2e = (annualElectricityKg + annualHeatingKg) / 1e3;
  let engineFactor = 0.38;
  switch (inputs.carType) {
    case "gasoline":
      engineFactor = 0.38;
      break;
    case "diesel":
      engineFactor = 0.4;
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
  const transportMTCO2e = (carAnnualKg + shortFlightsKg + longFlightsKg) / 1e3;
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
  const foodMTCO2e = foodKg / 1e3;
  const consumptionKg = inputs.monthlyShoppingSpend * 12 * 0.12;
  const consumptionMTCO2e = consumptionKg / 1e3;
  const total = housingMTCO2e + transportMTCO2e + foodMTCO2e + consumptionMTCO2e;
  return {
    housing: parseFloat(housingMTCO2e.toFixed(3)),
    transport: parseFloat(transportMTCO2e.toFixed(3)),
    food: parseFloat(foodMTCO2e.toFixed(3)),
    consumption: parseFloat(consumptionMTCO2e.toFixed(3)),
    total: parseFloat(total.toFixed(3))
  };
}
async function refreshBadges(profile, dayStreak) {
  const currentBadges = /* @__PURE__ */ new Set();
  const actions = profile.loggedActions;
  const housingCount = actions.filter((a) => a.category === "housing").length;
  if (housingCount >= 3) currentBadges.add("Energy Saver");
  const transportCount = actions.filter((a) => a.category === "transport").length;
  if (transportCount >= 3) currentBadges.add("Transit Champion");
  const foodCount = actions.filter((a) => a.category === "food").length;
  if (foodCount >= 3) currentBadges.add("Green Chef");
  const consumptionCount = actions.filter((a) => a.category === "consumption").length;
  if (consumptionCount >= 2) currentBadges.add("Consumption Crusader");
  if (profile.streak >= 3) currentBadges.add("Consistent Eco-Citizen");
  if (profile.streak >= 7) currentBadges.add("Eco Zealot");
  await runQuery("DELETE FROM user_badges");
  for (const match of currentBadges) {
    await runQuery("INSERT OR IGNORE INTO user_badges (badgeName) VALUES (?)", [match]);
  }
  return Array.from(currentBadges);
}
async function startServer() {
  const app = (0, import_express.default)();
  const PORT = 3e3;
  app.use(import_express.default.json());
  const getDateFromIso = (iso) => iso.split("T")[0];
  const computeStreakFromDates = (checkInDates, todayStr) => {
    const unique = Array.from(new Set(checkInDates)).sort();
    const dateSet = new Set(unique);
    const hasToday = dateSet.has(todayStr);
    let streak = 0;
    if (!hasToday) return { streak: 0, uniqueDates: unique };
    let cursor = todayStr;
    while (dateSet.has(cursor)) {
      streak += 1;
      const d = /* @__PURE__ */ new Date(cursor + "T00:00:00.000Z");
      d.setUTCDate(d.getUTCDate() - 1);
      cursor = d.toISOString().split("T")[0];
    }
    return { streak, uniqueDates: unique };
  };
  try {
    await initializeDb();
    console.log("SQLite database trace connection fully validated.");
  } catch (dbErr) {
    console.error("FATAL: Could not initialize SQLite database tables:", dbErr);
    process.exit(1);
  }
  app.get("/api/habits", (req, res) => {
    res.json(RECURRING_HABITS);
  });
  const BADGE_DEFINITIONS = [
    { id: "Consistent Eco-Citizen", name: "Consistent Eco-Citizen", description: "Maintained a sustainable check-in streak of 3+ days.", icon: "\u{1F525}", color: "amber" },
    { id: "Energy Saver", name: "Energy Saver", description: "Logged at least 3 energy saving actions in the Home.", icon: "\u26A1", color: "orange" },
    { id: "Transit Champion", name: "Transit Champion", description: "Substituted car rides for public transit 3+ times.", icon: "\u{1F68C}", color: "blue" },
    { id: "Green Chef", name: "Green Chef", description: "Chose plant-based nutrition meals 3+ times.", icon: "\u{1F957}", color: "emerald" },
    { id: "Consumption Crusader", name: "Consumption Crusader", description: "Purchased second-hand items or avoided packaging.", icon: "\u{1F4E6}", color: "fuchsia" },
    { id: "Eco Zealot", name: "Eco Zealot", description: "Achieved a consecutive logging milestone of 7+ days.", icon: "\u2B50", color: "indigo" }
  ];
  app.get("/api/badges", async (req, res) => {
    try {
      const profile = await loadFullProfile();
      res.json({
        success: true,
        unlocked: profile.badges,
        badges: BADGE_DEFINITIONS
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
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
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/dashboard", async (req, res) => {
    try {
      const profile = await loadFullProfile();
      res.json({
        success: true,
        profile,
        nationalAvgAnnual: 16,
        habits: RECURRING_HABITS
      });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app.post("/api/reset", async (req, res) => {
    try {
      await runQuery("DELETE FROM logged_actions");
      await runQuery("DELETE FROM user_badges");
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
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app.post("/api/calculate", async (req, res) => {
    try {
      const answers = req.body;
      if (!answers) {
        return res.status(400).json({ success: false, error: "Missing onboarding configuration inputs." });
      }
      const breakdown = calculateCarbonMTCO2e(answers);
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
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app.post("/api/actions/log", async (req, res) => {
    try {
      const { actionId } = req.body;
      const habit = RECURRING_HABITS.find((h) => h.id === actionId);
      if (!habit) {
        return res.status(400).json({ success: false, error: "No such eco action found." });
      }
      const todayStr = getTodayDateString();
      const existingToday = await getQuery(
        `SELECT id FROM logged_actions
         WHERE actionId = ? AND substr(timestamp, 1, 10) = ?
         LIMIT 1`,
        [habit.id, todayStr]
      );
      if (existingToday) {
        const profile2 = await loadFullProfile();
        return res.json({ success: true, duplicate: true, profile: profile2 });
      }
      const tempProfile = await loadFullProfile();
      let currentStreak = tempProfile.streak;
      if (tempProfile.lastLoggedDate) {
        if (tempProfile.lastLoggedDate === todayStr) {
        } else if (tempProfile.lastLoggedDate === getYesterdayDateString()) {
          currentStreak += 1;
        } else {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }
      const actionUuID = "act-" + Math.random().toString(36).substring(2, 9);
      const timestampString = (/* @__PURE__ */ new Date()).toISOString();
      await runQuery(`
        INSERT INTO logged_actions (id, actionId, actionName, category, co2SavedKg, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [actionUuID, habit.id, habit.name, habit.category, habit.co2SavedKg, timestampString]);
      const partialProfile = await loadFullProfile();
      partialProfile.streak = currentStreak;
      await refreshBadges(partialProfile);
      await runQuery(`
        UPDATE user_profile SET
          streak = ?,
          lastLoggedDate = ?
        WHERE id = 1
      `, [currentStreak, todayStr]);
      const profile = await loadFullProfile();
      res.json({ success: true, duplicate: false, profile });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/day-streak", async (req, res) => {
    try {
      const username = req.query.username || "default";
      const todayStr = getTodayDateString();
      const daysToShow = 30;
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
      const eventMap = /* @__PURE__ */ new Map();
      for (const r of dateRows) {
        eventMap.set(r.eventDate, {
          addedCount: Number(r.addedCount || 0),
          removedCount: Number(r.removedCount || 0),
          lastAddTs: r.lastAddTs || null,
          lastRemoveTs: r.lastRemoveTs || null
        });
      }
      const days = [];
      const d0 = /* @__PURE__ */ new Date(todayStr + "T00:00:00.000Z");
      for (let i = 0; i < daysToShow; i++) {
        const d = new Date(d0);
        d.setUTCDate(d0.getUTCDate() - i);
        const date = d.toISOString().split("T")[0];
        const ev = eventMap.get(date) || { addedCount: 0, removedCount: 0, lastAddTs: null, lastRemoveTs: null };
        days.push({
          date,
          checkedIn: ev.addedCount > 0,
          addedCount: ev.addedCount,
          removedCount: ev.removedCount
        });
      }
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
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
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
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app.get("/api/streak", async (req, res) => {
    try {
      const todayStr = getTodayDateString();
      const rows = await allQuery(`SELECT timestamp FROM logged_actions`);
      const allCheckInDates = rows.map((r) => getDateFromIso(r.timestamp));
      const uniqueDates = Array.from(new Set(allCheckInDates));
      const streakInfo = computeStreakFromDates(uniqueDates, todayStr);
      const daysToShow = 30;
      const days = [];
      const dateSet = new Set(uniqueDates);
      const d0 = /* @__PURE__ */ new Date(todayStr + "T00:00:00.000Z");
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
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  app.delete("/api/actions/:id", async (req, res) => {
    try {
      const dbIdParam = req.params.id;
      const queryInfo = await runQuery("DELETE FROM logged_actions WHERE id = ?", [dbIdParam]);
      if (queryInfo.changes > 0) {
        const todayStr = getTodayDateString();
        const rows = await allQuery(`SELECT timestamp FROM logged_actions`);
        const checkInDates = Array.from(new Set(rows.map((r) => getDateFromIso(r.timestamp))));
        const { streak } = computeStreakFromDates(checkInDates, todayStr);
        await runQuery(
          `UPDATE user_profile SET streak = ?, lastLoggedDate = ? WHERE id = 1`,
          [streak, streak > 0 ? todayStr : null]
        );
        const partialProfile = await loadFullProfile();
        await refreshBadges(partialProfile);
        const profile = await loadFullProfile();
        res.json({ success: true, profile });
      } else {
        res.status(404).json({ success: false, error: "Action log element not found in SQLite DB." });
      }
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EcoTrace full-stack SQLite engine listening on http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
