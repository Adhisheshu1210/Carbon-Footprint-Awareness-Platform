import React, { useEffect, useState } from "react";
import { UserProfile, HabitDefinition } from "./types";
import Calculator from "./components/Calculator";
import Dashboard from "./components/Dashboard";
import ActionLog from "./components/ActionLog";
import History from "./components/History";
import { 

  Leaf, 
  Flame, 
  Sparkles, 
  BarChart3, 
  CheckSquare, 
  BrainCircuit, 
  Award,
  BookOpen
} from "lucide-react";

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [nationalAvg, setNationalAvg] = useState<number>(16.0);
  const [habits, setHabits] = useState<HabitDefinition[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"dashboard" | "action-log" | "education" | "history">("dashboard");

  const [editingAnswers, setEditingAnswers] = useState<boolean>(false);

  // Load profile data on mount
  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/dashboard");
      const data = await res.json();
      if (data.success) {
        setProfile(data.profile);
        setNationalAvg(data.nationalAvgAnnual || 16.0);
        setHabits(data.habits || []);
      }
    } catch (err) {
      console.error("Failed to load user profile metrics:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOnboardingComplete = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
    setEditingAnswers(false);
    setActiveTab("dashboard");
  };

  const handleActionLogged = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
  };

  const handleActionDeleted = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
  };

  const handleResetDemo = async () => {
    if (window.confirm("Are you sure you want to restore the prototype database to a clean, non-onboarded state?")) {
      try {
        const res = await fetch("/api/reset", { method: "POST" });
        const data = await res.json();
        if (data.success) {
          setProfile(data.profile);
          setEditingAnswers(false); // Make them go through onboarding
          setActiveTab("dashboard");
        }
      } catch (err) {
        console.error("Failed to reset DB:", err);
      }
    }
  };

  if (loading && !profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-semibold text-slate-500 mt-4 leading-relaxed">
          Retrieving sustainable records...
        </span>
      </div>
    );
  }

  // Check if onboarding is required
  const showOnboarding = !profile?.onboarded || editingAnswers;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans select-none selection:bg-emerald-100">
      {/* GLOBAL HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-100">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600 rounded-xl text-white shadow-md shadow-emerald-600/15">
              <Leaf className="w-6 h-6 fill-emerald-100" />
            </div>
            <div>
              <span className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-1">
                EcoTrace
                <span className="text-xs font-semibold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200/50">
                  Concept Pro
                </span>
              </span>
              <p className="text-[10px] text-slate-400 font-medium">Carbon Footprint Awareness & Gamification</p>
            </div>
          </div>

          {/* Header Actions & Quick Information (Streak, Badges) */}
          {profile?.onboarded && !showOnboarding && (
            <div className="flex items-center gap-4">
              {/* Daily Streak indicator */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-lg border border-amber-200/30 text-amber-800">
                <Flame className="w-4 h-4 text-amber-600 fill-current animate-bounce" />
                <span className="text-xs font-bold leading-none">
                  {profile.streak} Day Streak
                </span>
              </div>

              {/* Badges Count */}
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 rounded-lg border border-emerald-200/30 text-emerald-900">
                <Award className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold leading-none">
                  {profile.badges.length} Badges
                </span>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* WORKSPACE AREA */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Onboarding View if not onboarded or editing inputs */}
        {showOnboarding ? (
          <div className="py-6">
            <Calculator
              initialAnswers={profile?.answers}
              onCalculationComplete={handleOnboardingComplete}
              onCancel={profile?.onboarded ? () => setEditingAnswers(false) : undefined}
            />
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* STYLED WORKSPACES NAVIGATION */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/60">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  Welcome to your Eco Workspace
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Trace downstream emissions, log check-in actions, and monitor sustainable badge certifications.
                </p>
              </div>

              {/* Navigation Action tabs */}
              <div className="flex gap-2 p-1 bg-white border border-slate-100 rounded-xl shadow-sm w-full sm:w-auto self-stretch sm:self-auto justify-around sm:justify-start">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all duration-150 ${
                    activeTab === "dashboard"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10"
                      : "text-slate-500 hover:text-slate-800 bg-transparent"
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  Analytics Hub
                </button>
                <button
                  onClick={() => setActiveTab("action-log")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all duration-150 ${
                    activeTab === "action-log"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10"
                      : "text-slate-500 hover:text-slate-800 bg-transparent"
                  }`}
                >
                  <CheckSquare className="w-4 h-4" />
                  Log Daily Actions
                </button>
                <button
                  onClick={() => setActiveTab("history")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all duration-150 ${
                    activeTab === "history"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10"
                      : "text-slate-500 hover:text-slate-800 bg-transparent"
                  }`}
                >
                  <Flame className="w-4 h-4" />
                  History
                </button>
                <button
                  onClick={() => setActiveTab("education")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all duration-150 ${
                    activeTab === "education"
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/10"
                      : "text-slate-500 hover:text-slate-800 bg-transparent"
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  Eco-Education
                </button>
              </div>

            </div>

            {/* TAB CONTENT SPACES */}
            <div>
              {activeTab === "dashboard" && profile && (
                <Dashboard
                  profile={profile}
                  nationalAvgAnnual={nationalAvg}
                  onRetakeQuiz={() => setEditingAnswers(true)}
                  onResetDemo={handleResetDemo}
                />
              )}

              {activeTab === "action-log" && profile && (
                <ActionLog
                  habits={habits}
                  loggedActions={profile.loggedActions}
                  onActionLogged={handleActionLogged}
                  onActionDeleted={handleActionDeleted}
                />
              )}

              {activeTab === "history" && (
                <History />
              )}

              {activeTab === "education" && (
                <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm max-w-4xl mx-auto space-y-6">

                  <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                      <BrainCircuit className="w-6 h-6 text-emerald-600" />
                      Climate Science Primer: EPA & DEFRA Methodologies
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      How global entities calculate individual emissions, and why daily actions carry outsized compounding impacts.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="space-y-3.5">
                      <h3 className="font-bold text-slate-800 text-sm">A. Carbon Equivalents (MTCO₂e)</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        To simplify trace evaluations, greenhouse compounds (including carbon dioxide, methane, nitrous oxide, and industrial F-gases) are consolidated under one universal baseline measurement: <strong>Metric Tons of Carbon Dioxide Equivalent (MTCO₂e)</strong>. This multiplier represents the volume of heating effect created relative to standard carbon gas.
                      </p>
                      <h3 className="font-bold text-slate-800 text-sm">B. Standard Electricity Rates</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        EcoTrace applies a standard localized multi-region formula averaging <strong>0.37 kg CO₂ per kilowatt hour (kWh)</strong> of power consumption. This matches standard modern grid operations, combining high-efficiency renewable inputs, natural gas generation, and peak-load fossil fuels.
                      </p>
                    </div>

                    <div className="space-y-3.5">
                      <h3 className="font-bold text-slate-800 text-sm">C. Transportation Carbon Mass</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Conventional internal combustion engines release large masses of carbon on roads. A standard gasoline sedan burns approximately <strong>0.38 kg of carbon per mile travelled</strong>, alongside nitrous combustion. Public transit buses and trains divide passenger masses to lower per-capita loads under <strong>0.08 kg per seat-mile</strong>.
                      </p>
                      <h3 className="font-bold text-slate-800 text-sm">D. Diet & Agricultural Logistics</h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Agriculture is heavy. Beef production creates over <strong>30x the greenhouse footprint</strong> of wheat because ruminant livestock emit significant methane during biological digestion. Opting for plant-based nutrition meals cuts food production land and transport demands, slashing individual carbon output to less than 1.0 MTCO₂e annually.
                      </p>
                    </div>
                  </div>

                  <div className="bg-emerald-50 text-emerald-950 p-5 rounded-xl border border-emerald-100 mt-4">
                    <h4 className="font-bold text-sm text-emerald-900 flex items-center gap-1.5 mb-1">
                      <Sparkles className="w-4 h-4" />
                      Take Charge of Compounding Impact
                    </h4>
                    <p className="text-xs leading-relaxed">
                      Trimming 5 Kilograms of emissions a day via small changes accumulates to <strong>1.8 Metric Tons of CO₂ annually</strong>! That is enough oxygen to keep dozens of long-lived pine trees thriving while making the local electrical and transportation grids cleaner for of all of us.
                    </p>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-100 py-6 mt-16 text-center text-xs text-slate-400">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p>© 2026 EcoTrace Carbon Awareness Platform. Dedicated to a Sustainable Future.</p>
        </div>
      </footer>
    </div>
  );
}
