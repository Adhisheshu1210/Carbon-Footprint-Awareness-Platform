import React, { useState } from "react";
import { HabitDefinition, LoggedAction } from "../types";
import { 
  Bus, 
  Leaf, 
  Plug, 
  Sun, 
  Users, 
  Bike, 
  Thermometer, 
  Package, 
  RefreshCw,
  Plus,
  Trash2,
  Calendar,
  Sparkles,
  Award
} from "lucide-react";

// Helper to resolve icon by key to avoid inline code-splitting issues
export function getHabitIcon(iconName: string, className: string = "w-5 h-5") {
  switch (iconName) {
    case "Bus": return <Bus className={className} />;
    case "Leaf": return <Leaf className={className} />;
    case "Plug": return <Plug className={className} />;
    case "Sun": return <Sun className={className} />;
    case "Users": return <Users className={className} />;
    case "Bike": return <Bike className={className} />;
    case "Thermometer": return <Thermometer className={className} />;
    case "Package": return <Package className={className} />;
    case "RefreshCw": return <RefreshCw className={className} />;
    default: return <Sparkles className={className} />;
  }
}

interface ActionLogProps {
  habits: HabitDefinition[];
  loggedActions: LoggedAction[];
  onActionLogged: (profile: any) => void;
  onActionDeleted: (profile: any) => void;
}

export default function ActionLog({ habits, loggedActions, onActionLogged, onActionDeleted }: ActionLogProps) {
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Group habits by category to offer structured user experience
  const categories = [
    { id: "all", label: "All Actions" },
    { id: "housing", label: "Home Energy" },
    { id: "transport", label: "Transit & Travel" },
    { id: "food", label: "Food & Diet" },
    { id: "consumption", label: "Retail & Shopping" }
  ];

  const filteredHabits = activeCategory === "all" 
    ? habits 
    : habits.filter((h) => h.category === activeCategory);

  const handleLogAction = async (habitId: string) => {
    setLoggingId(habitId);
    try {
      const response = await fetch("/api/actions/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actionId: habitId }),
      });
      const data = await response.json();
      if (data.success) {
        onActionLogged(data.profile);
      }
    } catch (err) {
      console.error("Unable to log carbon mitigation habit", err);
    } finally {
      setLoggingId(null);
    }
  };

  const handleDeleteAction = async (dbId: string) => {
    setDeletingId(dbId);
    try {
      const response = await fetch(`/api/actions/${dbId}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (data.success) {
        onActionDeleted(data.profile);
      }
    } catch (err) {
      console.error("Unable to remove checked action", err);
    } finally {
      setDeletingId(null);
    }
  };

  // Group timestamp nicely for the stream
  const formatActionTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatActionDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* LEFT & CENTER PANEL: AVAILABLE HABITS */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-800 tracking-tight">Daily Impact Habit Tracker</h3>
              <p className="text-xs text-slate-500 mt-1">
                Perform these sustainable actions today nearby and click to instantaneously deduct kilograms from your monthly score.
              </p>
            </div>
          </div>

          {/* Styled Filter Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-50 rounded-xl mb-6 border border-slate-200/50">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-150 ${
                  activeCategory === cat.id
                    ? "bg-white text-emerald-800 shadow-sm border border-slate-150"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Filtered Habit Grid cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredHabits.map((habit) => {
              const isLogging = loggingId === habit.id;
              
              // Resolve category specific coloring
              const catConfig = {
                housing: "bg-orange-50 text-orange-700 border-orange-100",
                transport: "bg-blue-50 text-blue-700 border-blue-100",
                food: "bg-emerald-50 text-emerald-700 border-emerald-100",
                consumption: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100",
              }[habit.category] || "bg-slate-50 text-slate-700 border-slate-100";

              return (
                <div
                  key={habit.id}
                  className="flex flex-col justify-between p-4 rounded-xl border border-slate-100 bg-white hover:border-emerald-300 hover:shadow-md transition-all duration-200 group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`p-2.5 rounded-lg border ${catConfig}`}>
                        {getHabitIcon(habit.icon, "w-5 h-5")}
                      </div>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100/50">
                        -{habit.co2SavedKg} kg CO₂
                      </span>
                    </div>
                    <h4 className="font-semibold text-slate-800 text-sm leading-snug group-hover:text-emerald-700 transition-colors">
                      {habit.name}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {habit.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-50 flex justify-between items-center">
                    <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                      {habit.category === "housing" ? "Home Energy" : habit.category}
                    </span>
                    <button
                      type="button"
                      disabled={isLogging}
                      onClick={() => handleLogAction(habit.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold shadow-sm transition-all duration-200 disabled:opacity-50"
                    >
                      {isLogging ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Logging
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          Log Action
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL: RECENT CO2 REDUCTION STREAM */}
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Today's Reduction Stream</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Your live history logs for this period</p>
            </div>
            <span className="text-xs font-bold text-slate-500 bg-slate-150 px-2 py-0.5 rounded-full">
              {loggedActions.length} log{loggedActions.length !== 1 && "s"}
            </span>
          </div>

          {loggedActions.length === 0 ? (
            <div className="text-center py-12 px-4 border-2 border-dashed border-slate-100 rounded-xl">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-500">No actions recorded today yet</p>
              <p className="text-xs text-slate-400 mt-1">Select an eco-action from the choices to seed emissions reductions.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {loggedActions.map((log) => {
                const isDeleting = deletingId === log.id;
                
                // Colors corresponding to category
                const catBulletColor = {
                  housing: "bg-orange-500",
                  transport: "bg-blue-500",
                  food: "bg-emerald-500",
                  consumption: "bg-fuchsia-500",
                }[log.category] || "bg-slate-500";

                return (
                  <div
                    key={log.id}
                    className="flex items-start justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-white hover:shadow-sm transition-all duration-150"
                  >
                    <div className="flex gap-2.5">
                      <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${catBulletColor}`} />
                      <div>
                        <span className="block text-xs font-semibold text-slate-800 leading-snug">
                          {log.actionName}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-[10px] text-emerald-600 font-bold">
                            -{log.co2SavedKg} kg CO₂
                          </span>
                          <span className="text-[10px] text-slate-300">•</span>
                          <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                            {formatActionDate(log.timestamp)}, {formatActionTime(log.timestamp)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDeleteAction(log.id)}
                      className="text-slate-400 hover:text-red-500 p-1 rounded-md hover:bg-slate-100 transition-colors shrink-0 outline-none"
                      title="Delete action"
                    >
                      {isDeleting ? (
                        <div className="w-3.5 h-3.5 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {loggedActions.length > 0 && (
            <div className="bg-emerald-50/50 rounded-xl p-3 border border-emerald-100/30 mt-4 text-center">
              <span className="text-xs font-bold text-emerald-800">
                Total Saved Today:{" "}
                {loggedActions.reduce((acc, curr) => acc + curr.co2SavedKg, 0).toFixed(1)} kg CO₂
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
