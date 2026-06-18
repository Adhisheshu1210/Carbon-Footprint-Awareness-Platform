import React, { useEffect, useMemo, useState } from "react";
import { Award, CalendarDays, Flame, Pencil, Users, TrendingDown, CheckCircle2 } from "lucide-react";

type DayRow = {
  date: string;
  addedCount: number;
  removedCount: number;
  checkedIn: boolean;
};

type CompletedHabit = {
  actionId: string;
  actionName: string;
  category: string;
};

type UserSummary = {
  ip: string;
  username: string;
  lastActiveDate: string | null;
  streak: number;
  totalAdds?: number;
  totalRemoves?: number;
};

type UserHistory = {
  success: boolean;
  username: string;
  ip: string;
  streak: number;
  lastActiveDate: string | null;
  days: DayRow[];
  completedHabits: CompletedHabit[];
};

type Props = {
  onError?: (msg: string) => void;
};

export default function History({ onError }: Props) {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [activeUsers, setActiveUsers] = useState<UserSummary[]>([]);
  const [daysWindow, setDaysWindow] = useState(30);
  const [activeDaysWindow, setActiveDaysWindow] = useState(14);

  const [selectedIp, setSelectedIp] = useState<string | null>(null);
  const [history, setHistory] = useState<UserHistory | null>(null);

  const [renamingIp, setRenamingIp] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>("");

  const selectedUsername = useMemo(() => {
    if (!selectedIp) return "";
    return users.find((u) => u.ip === selectedIp)?.username || selectedIp;
  }, [selectedIp, users]);

  const showError = (msg: string) => {
    if (onError) onError(msg);
    else console.error(msg);
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [uRes, aRes] = await Promise.all([
        fetch("/api/users"),
        fetch(`/api/users/active?days=${activeDaysWindow}`)
      ]);
      const uData = await uRes.json();
      const aData = await aRes.json();

      if (!uData?.success && uData?.success !== undefined) {
        // allow backend response variants
      }

      setUsers(uData.users || []);
      setActiveUsers(aData.users || []);

      if (!selectedIp) {
        const first = (uData.users || [])[0]?.ip;
        setSelectedIp(first || null);
      }
    } catch (e: any) {
      showError(e?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async (ip: string) => {
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(ip)}/history?days=${daysWindow}`);
      const data = await res.json();
      if (!data?.success) {
        showError(data?.error || "Failed to load user history");
        return;
      }
      setHistory(data);
    } catch (e: any) {
      showError(e?.message || "Failed to load user history");
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDaysWindow]);

  useEffect(() => {
    if (selectedIp) fetchHistory(selectedIp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIp, daysWindow]);

  const startRename = (ip: string, current: string) => {
    setRenamingIp(ip);
    setRenameDraft(current);
  };

  const commitRename = async () => {
    if (!renamingIp) return;
    const next = renameDraft.trim();
    if (!next) return;

    try {
      const res = await fetch(`/api/users/${encodeURIComponent(renamingIp)}/rename`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: next })
      });
      const data = await res.json();
      if (!data?.success) {
        showError(data?.error || "Rename failed");
        return;
      }

      // Refresh lists
      await fetchAll();
      // Refresh history for selected
      if (selectedIp) await fetchHistory(selectedIp);

      setRenamingIp(null);
      setRenameDraft("");
    } catch (e: any) {
      showError(e?.message || "Rename failed");
    }
  };

  const habitSet = useMemo(() => {
    const set = new Set<string>();
    if (history?.completedHabits) {
      for (const h of history.completedHabits) set.add(h.actionId);
    }
    return set;
  }, [history]);

  const reducedNet = useMemo(() => {
    if (!history) return { adds: 0, removes: 0, netDaysCheckedIn: 0 };
    const adds = history.days.reduce((a, d) => a + (d.addedCount || 0), 0);
    const removes = history.days.reduce((a, d) => a + (d.removedCount || 0), 0);
    const netDaysCheckedIn = history.days.filter((d) => d.checkedIn).length;
    return { adds, removes, netDaysCheckedIn };
  }, [history]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <div>
            <div className="text-sm font-bold text-slate-800">Loading history…</div>
            <div className="text-xs text-slate-500">Fetching users and streak streams</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-200/60">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">History</h2>
          <p className="text-xs text-slate-500 mt-1">All added/removed reduction streams per IP-user + streaks + task completion.</p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <div className="flex items-center gap-2 bg-white border border-slate-100 rounded-xl px-3 py-2">
            <CalendarDays className="w-4 h-4 text-slate-400" />
            <label className="text-xs font-semibold text-slate-600">Window (days)</label>
            <select
              className="text-xs bg-transparent outline-none"
              value={daysWindow}
              onChange={(e) => setDaysWindow(Number(e.target.value))}
            >
              {[14, 30, 45, 60].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-white border border-slate-100 rounded-xl px-3 py-2">
            <Users className="w-4 h-4 text-slate-400" />
            <label className="text-xs font-semibold text-slate-600">Active (days)</label>
            <select
              className="text-xs bg-transparent outline-none"
              value={activeDaysWindow}
              onChange={(e) => setActiveDaysWindow(Number(e.target.value))}
            >
              {[7, 14, 21, 30].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800">All Users</h3>
                <p className="text-xs text-slate-500 mt-1">Select an IP-user to view their added/removed stream.</p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-slate-50 border border-slate-100 px-2 py-1 rounded-xl">
                {users.length} users
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {users.map((u) => {
                const isSelected = u.ip === selectedIp;
                return (
                  <button
                    key={u.ip}
                    onClick={() => setSelectedIp(u.ip)}
                    className={`text-left p-4 rounded-xl border transition-all duration-150 ${
                      isSelected
                        ? "bg-emerald-50/30 border-emerald-200"
                        : "bg-white hover:bg-slate-50 border-slate-100"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{u.username}</div>
                        <div className="text-[10px] font-semibold text-slate-400 mt-1 break-all">{u.ip}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Flame className="w-4 h-4 text-amber-600" />
                        <div className="text-xs font-bold text-amber-700">{u.streak}d</div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                      <div className="flex items-center gap-1">
                        <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                        <span>+{u.totalAdds ?? 0} / -{u.totalRemoves ?? 0}</span>
                      </div>
                      <div>{u.lastActiveDate ? `Active: ${u.lastActiveDate}` : "Never active"}</div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      {renamingIp === u.ip ? (
                        <div className="flex-1 flex gap-2">
                          <input
                            className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                          />
                          <button
                            className="text-xs px-2 py-1 bg-emerald-600 text-white rounded-lg font-semibold"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); commitRename(); }}
                          >
                            Save
                          </button>
                          <button
                            className="text-xs px-2 py-1 bg-slate-100 text-slate-700 rounded-lg font-semibold"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setRenamingIp(null); }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          className="flex items-center gap-1 text-xs text-slate-600 hover:text-emerald-700 font-semibold"
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); startRename(u.ip, u.username); }}
                          title="Edit nickname"
                        >
                          <Pencil className="w-4 h-4" />
                          Rename
                        </button>
                      )}
                    </div>
                  </button>
                );
              })}

              {users.length === 0 && (
                <div className="col-span-full text-center py-12">
                  <div className="text-sm font-bold text-slate-700">No users yet</div>
                  <div className="text-xs text-slate-500 mt-1">Log actions from different clients/IPs to populate history.</div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800">Active Users (last {activeDaysWindow} days)</h3>
                <p className="text-xs text-slate-500 mt-1">Users with recent activity.</p>
              </div>
            </div>

            {activeUsers.length === 0 ? (
              <div className="text-center py-10">
                <div className="text-sm font-bold text-slate-700">No active users</div>
                <div className="text-xs text-slate-500 mt-1">Try logging actions first.</div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {activeUsers.map((u) => (
                  <button
                    key={u.ip}
                    onClick={() => setSelectedIp(u.ip)}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      u.ip === selectedIp ? "border-emerald-200 bg-emerald-50/30" : "border-slate-100 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{u.username}</div>
                        <div className="text-[10px] font-semibold text-slate-400 break-all">{u.ip}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-amber-600" />
                        <div className="text-xs font-bold text-amber-700">{u.streak}d</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Detail */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800">Selected User</h3>
                <p className="text-xs text-slate-500 mt-1">{selectedUsername || "None"}</p>
              </div>
              {history ? (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  <Flame className="w-4 h-4 text-amber-600" />
                  <div className="text-xs font-bold text-amber-800">{history.streak} day streak</div>
                </div>
              ) : (
                <div />
              )}
            </div>

            {!history ? (
              <div className="text-center py-10">
                <div className="text-sm font-bold text-slate-700">Pick a user</div>
                <div className="text-xs text-slate-500 mt-1">Select an IP-user from the left.</div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Net Events</div>
                    <div className="text-lg font-extrabold text-slate-900 mt-1">{reducedNet.adds - reducedNet.removes}</div>
                    <div className="text-xs text-slate-500">(+{reducedNet.adds}/-{reducedNet.removes})</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Checked-In Days</div>
                    <div className="text-lg font-extrabold text-slate-900 mt-1">{reducedNet.netDaysCheckedIn}</div>
                    <div className="text-xs text-slate-500">in window</div>
                  </div>
                </div>

                <div className="bg-slate-50/60 border border-slate-100 rounded-xl p-3">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-slate-500" />
                    <div className="text-xs font-bold text-slate-700">Added / Removed Reduction Stream</div>
                  </div>

                  <div className="mt-3 max-h-[280px] overflow-y-auto pr-1 space-y-2">
                    {history.days
                      .slice()
                      .sort((a, b) => (a.date < b.date ? 1 : -1))
                      .map((d) => (
                        <div
                          key={d.date}
                          className="flex items-center justify-between gap-3 p-2 rounded-lg border border-slate-100 bg-white"
                        >
                          <div className="text-[11px] font-bold text-slate-700">{d.date}</div>
                          <div className="flex items-center gap-2">
                            <div className="text-[11px] font-bold text-emerald-700">+{d.addedCount}</div>
                            <div className="text-[11px] text-slate-300">/</div>
                            <div className="text-[11px] font-bold text-rose-700">-{d.removedCount}</div>
                            <div className={`ml-2 text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                              d.checkedIn
                                ? "bg-amber-50 border-amber-200 text-amber-800"
                                : "bg-slate-50 border-slate-200 text-slate-400"
                            }`}>
                              {d.checkedIn ? "Checked" : "—"}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <div className="text-xs font-bold text-slate-700">Completed Tasks (habit adds)</div>
                    </div>
                    <div className="text-[11px] font-bold text-slate-500">{history.completedHabits.length} habits</div>
                  </div>

                  {history.completedHabits.length === 0 ? (
                    <div className="text-center py-8 text-xs text-slate-500">No completed habits in window</div>
                  ) : (
                    <div className="mt-3 flex flex-col gap-2">
                      {history.completedHabits.map((h) => (
                        <div key={h.actionId} className="flex items-center justify-between gap-3 p-2 rounded-lg border border-slate-100">
                          <div>
                            <div className="text-[11px] font-bold text-slate-800">{h.actionName}</div>
                            <div className="text-[10px] text-slate-500">{h.category}</div>
                          </div>
                          <span className="text-[10px] font-extrabold px-2 py-1 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800">Done</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

