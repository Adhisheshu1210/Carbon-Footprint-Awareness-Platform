import React from "react";
import { UserProfile, CarbonBreakdown } from "../types";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { 
  Award, 
  Flame, 
  TrendingDown, 
  Info, 
  RotateCcw, 
  Zap, 
  Car, 
  Heart, 
  ShoppingBag, 
  ChevronRight, 
  Sparkles,
  Globe,
  Plus
} from "lucide-react";

interface DashboardProps {
  profile: UserProfile;
  nationalAvgAnnual: number;
  onRetakeQuiz: () => void;
  onResetDemo: () => void;
}

// Map Badges with descriptive colors and metadata
const BADGES_METADATA: Record<string, { desc: string; icon: string; color: string; ringColor: string }> = {
  "Consistent Eco-Citizen": {
    desc: "Maintained a sustainable check-in streak of 3+ days.",
    icon: "🔥",
    color: "bg-amber-500 text-white",
    ringColor: "ring-amber-500/20"
  },
  "Energy Saver": {
    desc: "Logged at least 3 energy saving actions in the Home.",
    icon: "⚡",
    color: "bg-orange-500 text-white",
    ringColor: "ring-orange-500/20"
  },
  "Transit Champion": {
    desc: "Substituted car rides for public transit 3+ times.",
    icon: "🚌",
    color: "bg-blue-500 text-white",
    ringColor: "ring-blue-500/20"
  },
  "Green Chef": {
    desc: "Chose plant-based nutrition meals 3+ times.",
    icon: "🥗",
    color: "bg-emerald-500 text-white",
    ringColor: "ring-emerald-500/20"
  },
  "Consumption Crusader": {
    desc: "Purchased second-hand items or avoided packaging.",
    icon: "📦",
    color: "bg-fuchsia-500 text-white",
    ringColor: "ring-fuchsia-500/20"
  },
  "Eco Zealot": {
    desc: "Achieved a consecutive logging milestone of 7+ days.",
    icon: "⭐",
    color: "bg-indigo-500 text-white",
    ringColor: "ring-indigo-500/20"
  }
};

const ALL_MOCK_BADGES = [
  { id: "Consistent Eco-Citizen", icon: "🔥", category: "Streak Tracker", label: "Consistent Eco-Citizen" },
  { id: "Energy Saver", icon: "⚡", category: "Home Energy", label: "Energy Saver" },
  { id: "Transit Champion", icon: "🚌", category: "Transit Custom", label: "Transit Champion" },
  { id: "Green Chef", icon: "🥗", category: "Low-Carbon Meals", label: "Green Chef" },
  { id: "Consumption Crusader", icon: "📦", category: "Materials Use", label: "Consumption Crusader" }
];

export default function Dashboard({ profile, nationalAvgAnnual, onRetakeQuiz, onResetDemo }: DashboardProps) {
  const breakdown = profile.breakdown;

  // Chart data formatting: Pie Chart breakdown
  const pieData = [
    { name: "Home Energy", value: breakdown.housing, color: "#f97316" }, // Orange
    { name: "Transit & Flights", value: breakdown.transport, color: "#3b82f6" }, // Blue
    { name: "Food & Nutrition", value: breakdown.food, color: "#10b981" }, // Emerald
    { name: "Shopping & Goods", value: breakdown.consumption, color: "#d946ef" } // Fuchsia
  ];

  // Chart data formatting: Comparison vs National Average Bar Chart
  const compareData = [
    {
      name: "Your Score",
      MTCO2e: breakdown.total,
      fill: "#10b981" // Emerald
    },
    {
      name: "US Capita Average",
      MTCO2e: nationalAvgAnnual,
      fill: "#64748b" // Slate
    },
    {
      name: "Global Capita Average",
      MTCO2e: 4.7,
      fill: "#94a3b8" // Slate light
    }
  ];

  // Calculate dynamic monthly values for user awareness
  const totalAnnualMTCO2e = breakdown.total;
  const currentMonthTargetKg = (totalAnnualMTCO2e * 1000) / 12; // Monthly average target
  
  // Calculate monthly savings based on loggedActions
  const totalSavedKg = profile.loggedActions.reduce((acc, curr) => acc + curr.co2SavedKg, 0);
  const netMonthEmissionKg = Math.max(0, currentMonthTargetKg - totalSavedKg);

  // Dynamic recommendations based on highest emitting industry
  const getPersonalizedRecommendations = () => {
    const categories = [
      { key: "housing", name: "Housing Energy", value: breakdown.housing, bg: "bg-orange-50", text: "text-orange-900" },
      { key: "transport", name: "Transport Commuting", value: breakdown.transport, bg: "bg-blue-50", text: "text-blue-900" },
      { key: "food", name: "Diet Choices", value: breakdown.food, bg: "bg-emerald-50", text: "text-emerald-950" },
      { key: "consumption", name: "Household Shopping", value: breakdown.consumption, bg: "bg-fuchsia-50", text: "text-fuchsia-950" }
    ];

    // Find custom highest emitting sector
    const highest = [...categories].sort((a, b) => b.value - a.value)[0];

    switch (highest?.key) {
      case "housing":
        return {
          categoryName: "Housing & Utilities",
          value: highest.value,
          recs: [
            {
              title: "Tackle Standby Vampire Draw",
              desc: "Electronics plugged into sockets leak up to 0.4 MTCO2e per year in standby sleep. Switch off master power strips.",
              impact: "0.4 Tons saved / year"
            },
            {
              title: "Lower Your Ambient Thermostat by 2°F",
              desc: "Adjusting heaters in winter or air-conditioning in summers trims natural gas or electric utilities usage by roughly 10%.",
              impact: "1.1 kg CO2 / logged day"
            },
            {
              title: "Adopt Smart LED Outlets",
              desc: "Upgrade standard utility bulbs. High-efficiency smart LED bulbs scale down house carbon footprints by another 12%.",
              impact: "150 kg saved / year"
            }
          ]
        };
      case "transport":
        return {
          categoryName: "Transit & Travel",
          value: highest.value,
          recs: [
            {
              title: "Substitute Single Journeys with Transit",
              desc: "Leave your car at home two days a week. Buses and urban trains save upwards of 2.4 kilograms of emissions each trip.",
              impact: "2.4 kg CO2 / logged day"
            },
            {
              title: "Avoid Direct Fly Short-haul Climbs",
              desc: "Take local high-speed trains or carpool for nearby travel. Short regional flight takeoffs dump a high ratio of CO2 per seat.",
              impact: "250 kg per travel flight"
            },
            {
              title: "Transition to Hybrid or Electric EV Cars",
              desc: "When shopping for cars, EV models emit roughly 80% fewer lifetime tailpipe emissions, depending on native power grids.",
              impact: "Up to 3.2 Tons saved / year"
            }
          ]
        };
      case "food":
        return {
          categoryName: "Dietary Choices",
          value: highest.value,
          recs: [
            {
              title: "Integrate 'Meatless Mondays' and Plant Milks",
              desc: "Passing on red meats such as beef or lamb just once a week saves almost half a metric ton of atmospheric CO2 each year.",
              impact: "450 kg saved / year"
            },
            {
              title: "Swap Traditional Dairy with Oat/Almond",
              desc: "Dairy livestock is highly carbon and methane intensive. Swapping milk lowers nutrition greenhouse factors by half.",
              impact: "1.2 kg CO2 / logged day"
            },
            {
              title: "Compost Organic Food Scraps",
              desc: "Decomposing kitchen leftovers locally prevents landfill organic trash decays which emit hazardous methane gases.",
              impact: "120 kg saved / year"
            }
          ]
        };
      case "consumption":
        return {
          categoryName: "Household Goods & Shopping",
          value: highest.value,
          recs: [
            {
              title: "Choose Second-hand Vintage Clothes",
              desc: "Fast fashion is intensive. Buying thrift or vintage skips upstream textile crops, factories, and heavy bulk freight logistics.",
              impact: "2.0 kg CO2 / logged day"
            },
            {
              title: "Repair and Extend Electronic Lifespans",
              desc: "Consumer tech manufacturing represents 85% of its total footprint. Avoid frequent upgrades and repair active gadgets.",
              impact: "180 kg saved / device"
            },
            {
              title: "Avoid Single-use Package Materials",
              desc: "Pick products containing loose bulk items rather than custom plastic wrappers to curb landfill chemical processes.",
              impact: "0.5 kg CO2 / logged day"
            }
          ]
        };
      default:
        return {
          categoryName: "General Footprint",
          value: 0,
          recs: [
            {
              title: "Maintain Daily Logging Check-ins",
              desc: "Keeping a conscious habit stream helps form long-term neural connections and permanent eco-friendly instincts.",
              impact: "Highly recommended"
            }
          ]
        };
    }
  };

  const adviceList = getPersonalizedRecommendations();

  return (
    <div className="space-y-8">
      {/* 3-COLUMN METRICS HIGHLIGHT BOARD */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        
        {/* Metric 1: Annual Score Card */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Annual Emission Rate</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-4xl font-extrabold text-slate-900 tracking-tight">{totalAnnualMTCO2e.toFixed(1)}</span>
              <span className="text-sm font-semibold text-slate-500">MTCO2e</span>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Your overall forecasted footprint based on onboarding questionnaire answers.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400">Target US average: 16.0</span>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
              {totalAnnualMTCO2e < 16.0 ? "Eco-Efficient" : "Needs Trimming"}
            </span>
          </div>
        </div>

        {/* Metric 2: Today's Streak Tracker */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Eco-Habit Streak</span>
            <div className="flex items-center gap-2.5 mt-2">
              <div className="p-2 bg-amber-50 rounded-xl text-amber-600 ring-4 ring-amber-500/10">
                <Flame className="w-6 h-6 fill-current animate-pulse" />
              </div>
              <div>
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{profile.streak}</span>
                <span className="text-sm font-semibold text-slate-500 ml-1">consecutive days</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Maintain daily eco check-ins to unlock status rewards.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between text-xs text-slate-400">
            <span>Last checked-in:</span>
            <span className="font-semibold text-slate-600">{profile.lastLoggedDate || "Never"}</span>
          </div>
        </div>

        {/* Metric 3: Current Monthly Ledger Net score */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Net Monthly Footprint</span>
            <div className="flex items-baseline gap-1 mt-2">
              <span className="text-4xl font-extrabold text-slate-900 tracking-tight">
                {netMonthEmissionKg.toFixed(0)}
              </span>
              <span className="text-sm font-semibold text-slate-500">kg CO₂e</span>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Base target for the month: {currentMonthTargetKg.toFixed(0)} kg. Deductions applied in real-time.
            </p>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-400">Deduction points logged:</span>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1">
              <TrendingDown className="w-3 h-3" />
              -{totalSavedKg.toFixed(1)} kg
            </span>
          </div>
        </div>

        {/* Metric 4: Badges Awarded Milestone count */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Badge Rewards</span>
            <div className="flex items-center gap-2.5 mt-2">
              <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600 ring-4 ring-emerald-500/10">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{profile.badges.length}</span>
                <span className="text-sm font-semibold text-slate-500 ml-1">Unlocked</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Milestones achieved through sustained habit completion.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between text-xs">
            <span className="text-slate-400">Next milestone:</span>
            <span className="font-semibold text-emerald-700">Earn {5 - (profile.badges.length % 5)} badges</span>
          </div>
        </div>

      </div>

      {/* CHARTS INTEGRATION: 2-COLUMN GRAPH ANALYSIS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Chart A: Pie Chart Category Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-800">CO₂e Category Distribution</h3>
              <p className="text-xs text-slate-400 mt-0.5">Where your annual emissions are allocated</p>
            </div>
            <span className="text-xs text-emerald-700 bg-emerald-50 font-semibold px-2 py-1 rounded">
              Tons / Year
            </span>
          </div>

          <div className="h-64 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="w-full md:w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    formatter={(value: any) => [`${value.toFixed(2)} MTCO₂e`, "Emissions"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Custom Interactive Legend with values */}
            <div className="w-full md:w-1/2 space-y-3">
              {pieData.map((item) => {
                const percentage = totalAnnualMTCO2e > 0 
                  ? ((item.value / totalAnnualMTCO2e) * 100).toFixed(0) 
                  : "0";
                return (
                  <div key={item.name} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100/50 transition-all border border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-xs font-semibold text-slate-700">{item.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-850 block">{item.value.toFixed(1)} MT</span>
                      <span className="text-[10px] text-slate-400 block">{percentage}% of total</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Chart B: Bar Chart comparative view vs National Averages */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-800">Comparative Standing</h3>
              <p className="text-xs text-slate-400 mt-0.5">Your annual metric allocation compared against regional standard metrics</p>
            </div>
            <div className="p-1 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-blue-500" />
              Global Target: 2.0 MTCO₂e
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis unit=" MT" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <RechartsTooltip formatter={(value: any) => [`${value.toFixed(1)} MTCO₂e`, "Emissions Rate"]} />
                <Bar dataKey="MTCO2e" radius={[8, 8, 0, 0]} barSize={40}>
                  {compareData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* DOWNSTREAM INSIGHTS BOARD: RECOMMENDATIONS & BADGES MILESTONES */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Col 1-2: Automated Custom Recommendations Action items */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-50 mb-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600 animate-pulse" />
                Your Recommended Action Plan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Calculated based on your peak emissions source: <strong className="text-slate-700">{adviceList.categoryName}</strong> ({adviceList.value.toFixed(1)} MT).
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {adviceList.recs.map((rec, i) => (
              <div key={i} className="group p-4 rounded-xl border border-slate-100 hover:border-emerald-200 hover:bg-emerald-50/10 transition-all duration-150 flex items-start gap-4">
                <div className="w-7 h-7 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center font-bold text-sm shrink-0 mt-0.5 border border-emerald-100 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-200">
                  {i + 1}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <h4 className="font-bold text-slate-800 text-sm group-hover:text-emerald-800 transition-colors">
                      {rec.title}
                    </h4>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/50 px-2 py-0.5 rounded-full shrink-0 w-fit">
                      {rec.impact}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {rec.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Col 3: Gamification Badge awards catalog/checklist */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="pb-4 border-b border-slate-50 mb-5">
            <h3 className="text-base font-bold text-slate-800">Badge Milestones</h3>
            <p className="text-xs text-slate-400 mt-0.5">Unlock rewards through consistent sustainable actions</p>
          </div>

          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
            {ALL_MOCK_BADGES.map((badge) => {
              const isUnlocked = profile.badges.includes(badge.id);
              const meta = BADGES_METADATA[badge.id] || {
                desc: "Complete related daily actions to unlock.",
                icon: badge.icon,
                color: "bg-slate-100 text-slate-400",
                ringColor: "ring-slate-100"
              };

              return (
                <div 
                  key={badge.id}
                  className={`flex items-center gap-3.5 p-3 rounded-xl border transition-all duration-200 ${
                    isUnlocked 
                      ? "border-emerald-100 bg-emerald-50/20 shadow-sm" 
                      : "border-slate-50 bg-slate-50/50 opacity-60 hover:opacity-100"
                  }`}
                >
                  <div className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center text-xl font-semibold ring-4 ${
                    isUnlocked ? meta.color + " " + meta.ringColor : "bg-slate-200 text-slate-400 ring-slate-100/30"
                  }`}>
                    {meta.icon}
                  </div>
                  <div className="space-y-0.5 leading-snug">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-bold ${isUnlocked ? "text-slate-900" : "text-slate-400"}`}>
                        {badge.label}
                      </span>
                      {isUnlocked ? (
                        <span className="text-[9px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-md">
                          Unlocked
                        </span>
                      ) : (
                        <span className="text-[9px] font-semibold uppercase bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded-md">
                          Locked
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 leading-normal">
                      {isUnlocked ? meta.desc : `Log relevant ecological actions to unlock the ${badge.label} badge.`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* UTILITY FOOTER: CONTROLS RESET OR RECALC */}
      <div className="bg-slate-50/50 rounded-2xl border border-slate-100 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="text-xs text-slate-500">
            Calculated under standardized EPA climate models. Results are indicative targets to aid tracking.
          </span>
        </div>
        <div className="flex gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetDemo}
            className="flex items-center gap-1.5 px-3.5 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-500 hover:text-red-500 hover:bg-slate-100/50 transition-all duration-150"
            title="Starts fresh with clean database state for simulation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset DB
          </button>
          <button
            type="button"
            onClick={onRetakeQuiz}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all duration-150"
          >
            Adjust Footprint Onboarding
          </button>
        </div>
      </div>
    </div>
  );
}
