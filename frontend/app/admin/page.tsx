"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Download, Search, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { apiFetch, getStoredToken, getApiBase } from "@/lib/api";

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [deptFilter, setDeptFilter] = useState(0);
  const [desigFilter, setDesigFilter] = useState(0);
  const [search, setSearch] = useState("");
  const [framework, setFramework] = useState<any>(null);
  const [editingReq, setEditingReq] = useState<{
    designation_id: number;
    competency_id: number;
    required_level: number;
    priority: string;
  } | null>(null);

  const loadData = async () => {
    const [ana, usr, fw] = await Promise.all([
      apiFetch<any>(
        `/api/admin/analytics?department_id=${deptFilter}&designation_id=${desigFilter}`
      ),
      apiFetch<any>(
        `/api/admin/users?department_id=${deptFilter}&search=${encodeURIComponent(search)}`
      ),
      apiFetch<any>("/api/skills/framework"),
    ]);
    setAnalytics(ana);
    setUsers(usr.users || []);
    setFramework(fw);
  };

  useEffect(() => {
    loadData();
  }, [deptFilter, desigFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleDownloadCsv = async () => {
    const token = getStoredToken();
    const res = await fetch(`${getApiBase()}/api/admin/reports/csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const text = await res.text();
    const blob = new Blob([text], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "algox_workforce_skill_report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpdateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReq) return;
    await apiFetch("/api/skills/framework", {
      method: "PUT",
      body: JSON.stringify(editingReq),
    });
    setEditingReq(null);
    await loadData();
  };

  return (
    <AppShell allowedRoles={["department_admin", "training_admin", "super_admin"]}>
      {!analytics ? (
        <div className="h-96 rounded-3xl bg-slate-200/70 animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                MoSPI / NSSTA Workforce Intelligence
              </span>
              <h1 className="text-2xl font-bold mt-1">Administrator Workforce Analytics</h1>
            </div>
            <button
              onClick={handleDownloadCsv}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-2 self-start"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV Report</span>
            </button>
          </div>

          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Registered Officers", value: analytics.summary.total_registered_officers },
              { label: "Avg Competency Score", value: `${analytics.summary.average_competency_score}%` },
              { label: "Course Completion Rate", value: `${analytics.summary.course_completion_rate}%` },
              { label: "Avg Assessment Score", value: `${analytics.summary.average_assessment_score}%` },
            ].map((k) => (
              <div key={k.label} className="algox-card rounded-2xl p-5">
                <div className="text-xs text-[var(--text-secondary)]">{k.label}</div>
                <div className="text-2xl font-bold mt-1">{k.value}</div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="algox-card rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
            >
              <option value={0}>All Departments</option>
              {analytics.departments.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
            <select
              value={desigFilter}
              onChange={(e) => setDesigFilter(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
            >
              <option value={0}>All Designations</option>
              {analytics.designations.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
            <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 min-w-[200px]">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search officers by name or email..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold"
              >
                Filter
              </button>
            </form>
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="algox-card rounded-2xl p-6">
              <div className="flex items-center gap-2 font-bold text-base mb-4">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                <span>Department-wise Competency vs Skill Gap</span>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.department_overview}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="avg_competency" name="Avg Competency %" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="avg_gap" name="Avg Gap %" fill="#f97316" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="algox-card rounded-2xl p-6 space-y-3">
              <h2 className="font-bold text-base">Major Organization-Wide Skill Gaps</h2>
              <div className="space-y-2.5">
                {analytics.major_skill_gaps.map((g: any) => (
                  <div key={g.competency} className="p-3 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold">{g.competency}</div>
                      <div className="text-[var(--text-secondary)]">
                        {g.affected_officers} officers evaluated
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-orange-100 text-orange-800 font-bold">
                      Avg Gap: {g.avg_gap}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Officer Workforce Table */}
          <div className="algox-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-base">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Workforce Directory ({users.length})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase">
                    <th className="py-2 pr-4">Officer</th>
                    <th className="py-2 px-4">Role</th>
                    <th className="py-2 px-4">Department</th>
                    <th className="py-2 px-4">Designation</th>
                    <th className="py-2 pl-4 text-right">Learning Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold">{u.full_name}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">{u.email}</div>
                      </td>
                      <td className="py-3 px-4">{u.role_name}</td>
                      <td className="py-3 px-4">{u.department_code || "—"}</td>
                      <td className="py-3 px-4">{u.designation_title || "—"}</td>
                      <td className="py-3 pl-4 text-right font-semibold">{u.learning_hours}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Configurable Competency Framework Manager */}
          {framework && (
            <div className="algox-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base">Configurable Competency Framework</h2>
                  <p className="text-xs text-[var(--text-secondary)]">{framework.notice}</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase">
                      <th className="py-2 pr-4">Designation</th>
                      <th className="py-2 px-4">Competency</th>
                      <th className="py-2 px-4">Required Level</th>
                      <th className="py-2 px-4">Priority</th>
                      <th className="py-2 pl-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {framework.requirements.slice(0, 12).map((r: any) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-4 font-semibold">{r.designation_title}</td>
                        <td className="py-2.5 px-4">{r.competency_name}</td>
                        <td className="py-2.5 px-4 font-bold text-blue-600">{r.required_level}%</td>
                        <td className="py-2.5 px-4">{r.priority}</td>
                        <td className="py-2.5 pl-4 text-right">
                          <button
                            onClick={() =>
                              setEditingReq({
                                designation_id: r.designation_id,
                                competency_id: r.competency_id,
                                required_level: r.required_level,
                                priority: r.priority,
                              })
                            }
                            className="text-blue-600 font-semibold hover:underline"
                          >
                            Edit Threshold
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {editingReq && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
              <form
                onSubmit={handleUpdateRequirement}
                className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 space-y-4 text-xs"
              >
                <h3 className="font-bold text-base">Update Competency Requirement</h3>
                <div>
                  <label className="block font-semibold mb-1">Required Level (%)</label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={editingReq.required_level}
                    onChange={(e) =>
                      setEditingReq({ ...editingReq, required_level: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Priority</label>
                  <select
                    value={editingReq.priority}
                    onChange={(e) => setEditingReq({ ...editingReq, priority: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
                  >
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingReq(null)}
                    className="px-4 py-2 rounded-xl border border-[var(--border-subtle)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold"
                  >
                    Save
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}

