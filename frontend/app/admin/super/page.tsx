"use client";

import React, { useEffect, useState } from "react";
import { Activity, AlertTriangle, Plus, Server, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

export default function SuperAdminPanelPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [feedbackSummary, setFeedbackSummary] = useState<any>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<any>(null);
  const [newCourse, setNewCourse] = useState({
    code: "",
    title: "",
    provider: "Internal",
    skill_category: "Statistical Competencies",
    difficulty: "Intermediate",
    duration_hours: 10,
  });
  const [statusMsg, setStatusMsg] = useState("");

  const loadAll = async () => {
    const [usr, logs, intg] = await Promise.all([
      apiFetch<any>("/api/admin/users"),
      apiFetch<any>("/api/admin/audit-logs?limit=30"),
      apiFetch<any>("/api/admin/integrations"),
    ]);
    setUsers(usr.users || []);
    setAuditLogs(logs.logs || []);
    setIntegrations(intg.integrations || []);
    setFeedbackSummary(intg.ai_feedback_summary);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRoleChange = async (userId: number, roleSlug: string) => {
    await apiFetch(`/api/admin/users/${userId}`, {
      method: "PUT",
      body: JSON.stringify({ role_slug: roleSlug }),
    });
    setStatusMsg("User role updated and recorded in audit log.");
    await loadAll();
  };

  const handleConfirmToggleActive = async () => {
    if (!confirmDeactivate) return;
    await apiFetch(`/api/admin/users/${confirmDeactivate.id}`, {
      method: "PUT",
      body: JSON.stringify({ is_active: !confirmDeactivate.is_active }),
    });
    setConfirmDeactivate(null);
    setStatusMsg("User account status updated.");
    await loadAll();
  };

  const handleToggleIntegration = async (item: any) => {
    await apiFetch(`/api/admin/integrations/${item.key}`, {
      method: "PUT",
      body: JSON.stringify({
        mode: item.mode,
        endpoint_url: item.endpoint_url,
        is_enabled: !item.is_enabled,
        config_json: item.config_json,
      }),
    });
    await loadAll();
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/courses", {
      method: "POST",
      body: JSON.stringify(newCourse),
    });
    setNewCourse({
      code: "",
      title: "",
      provider: "Internal",
      skill_category: "Statistical Competencies",
      difficulty: "Intermediate",
      duration_hours: 10,
    });
    setStatusMsg("Internal course added to catalog.");
  };

  return (
    <AppShell allowedRoles={["super_admin"]}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Super Admin Control Panel</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Manage RBAC permissions, integrations, internal courses, AI feedback, and security audit logs.
            </p>
          </div>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
            {statusMsg}
          </div>
        )}

        {/* Integrations & AI Monitoring */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 algox-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-base">
              <Server className="w-4 h-4 text-blue-600" />
              <span>AI & Institutional Integration Adapters</span>
            </div>
            <div className="space-y-3">
              {integrations.map((item) => (
                <div
                  key={item.key}
                  className="p-4 rounded-xl border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-sm">{item.name}</div>
                    <div className="text-[var(--text-secondary)]">
                      Mode: <strong className="uppercase">{item.mode}</strong> • {item.endpoint_url}
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleIntegration(item)}
                    className={`px-3.5 py-1.5 rounded-full font-semibold ${
                      item.is_enabled
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {item.is_enabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="algox-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-base">
              <Activity className="w-4 h-4 text-purple-600" />
              <span>AI Mentor Feedback Telemetry</span>
            </div>
            {feedbackSummary && (
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-[var(--bg-subtle)] flex justify-between">
                  <span>Total Rated Replies</span>
                  <strong>{feedbackSummary.total_rated}</strong>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 flex justify-between">
                  <span>Marked Helpful</span>
                  <strong>{feedbackSummary.helpful}</strong>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 text-amber-800 flex justify-between">
                  <span>Needs Improvement</span>
                  <strong>{feedbackSummary.needs_improvement}</strong>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RBAC User Management */}
        <div className="algox-card rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-base">User & Role Management (RBAC)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase">
                  <th className="py-2 pr-4">User</th>
                  <th className="py-2 px-4">Role Assignment</th>
                  <th className="py-2 px-4">Status</th>
                  <th className="py-2 pl-4 text-right">Security Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <div className="font-semibold">{u.full_name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)]">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]"
                      >
                        <option value="statistical_officer">Statistical Officer</option>
                        <option value="department_admin">Department Administrator</option>
                        <option value="training_admin">Training Administrator</option>
                        <option value="super_admin">Super Administrator</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          u.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {u.is_active ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        onClick={() => setConfirmDeactivate(u)}
                        className="text-red-600 font-semibold hover:underline"
                      >
                        {u.is_active ? "Suspend" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Course + Audit Logs */}
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddCourse} className="lg:col-span-5 algox-card rounded-2xl p-6 space-y-3 text-xs">
            <h2 className="font-bold text-base">Course Catalog Management</h2>
            <input
              required
              placeholder="Course Code (e.g. NSSTA-305)"
              value={newCourse.code}
              onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent"
            />
            <input
              required
              placeholder="Course Title"
              value={newCourse.title}
              onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newCourse.provider}
                onChange={(e) => setNewCourse({ ...newCourse, provider: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
              >
                <option>Internal</option>
                <option>iGOT Karmayogi</option>
                <option>NSSTA</option>
                <option>TPAC</option>
              </select>
              <select
                value={newCourse.difficulty}
                onChange={(e) => setNewCourse({ ...newCourse, difficulty: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Course</span>
            </button>
          </form>

          <div className="lg:col-span-7 algox-card rounded-2xl p-6 space-y-3">
            <h2 className="font-bold text-base">Security & Governance Audit Logs</h2>
            <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
              {auditLogs.map((l) => (
                <div key={l.id} className="p-3 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-blue-600">{l.action}</span>
                    <span className="text-[var(--text-secondary)]">
                      {" "}
                      • {l.resource_type} #{l.resource_id || "—"}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)] shrink-0">
                    {l.created_at ? new Date(l.created_at).toLocaleString() : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Destructive Action Confirmation Dialog */}
        {confirmDeactivate && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4">
              <div className="flex items-center gap-2 text-amber-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                <span>Confirm Account Status Change</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Are you sure you want to {confirmDeactivate.is_active ? "suspend" : "reactivate"}{" "}
                <strong>{confirmDeactivate.full_name}</strong> ({confirmDeactivate.email})? This action is logged.
              </p>
              <div className="flex justify-end gap-2 text-xs">
                <button
                  onClick={() => setConfirmDeactivate(null)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-subtle)]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmToggleActive}
                  className="px-4 py-2 rounded-xl bg-red-600 text-white font-semibold"
                >
                  Confirm Action
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

