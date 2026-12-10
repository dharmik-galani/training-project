"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Info, RefreshCw, ShieldAlert, Target } from "lucide-react";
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
import { apiFetch } from "@/lib/api";

export default function SkillGapPage() {
  const [gapData, setGapData] = useState<any>(null);
  const [reEvalData, setReEvalData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch("/api/skills/gaps"),
      apiFetch("/api/skills/re-evaluate", { method: "POST" }),
    ])
      .then(([g, r]) => {
        setGapData(g);
        setReEvalData(r);
      })
      .finally(() => setLoading(false));
  }, []);

  const badgeClass = (priority: string) => {
    if (priority === "High") return "bg-red-50 text-red-700 border-red-200";
    if (priority === "Medium") return "bg-amber-50 text-amber-700 border-amber-200";
    if (priority === "Low") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    return "bg-slate-100 text-slate-600 border-slate-200";
  };

  return (
    <AppShell>
      {loading || !gapData ? (
        <div className="h-96 rounded-3xl bg-slate-200/70 animate-pulse" />
      ) : (
        <div className="space-y-6">
          {/* Header matching PDF Page 6 Mockup #2 */}
          <div className="algox-card rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  ALGOX • Skill Intelligence Engine
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold mt-1">Skill Gap Overview</h1>
                <p className="text-sm text-[var(--text-secondary)] mt-0.5">
                  {gapData.designation} – Current vs Required Skill Levels ({gapData.department})
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/assessments"
                  className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Take Assessment / Re-evaluate</span>
                </Link>
                <Link
                  href="/recommendations"
                  className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-subtle)] transition inline-flex items-center gap-1.5"
                >
                  <span>View Bridging Courses</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900 flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
              <span>{gapData.framework_disclaimer}</span>
            </div>

            {/* Structured Table matching PDF Page 6 Mockup #2 */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                    <th className="py-3 pr-4">Competency Areas</th>
                    <th className="py-3 px-4">Current Skill Level</th>
                    <th className="py-3 px-4">Required Skill Level</th>
                    <th className="py-3 pl-4 text-right">Skill Gap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {gapData.gaps.map((g: any) => (
                    <tr key={g.id} className="hover:bg-[var(--bg-subtle)]/40 transition">
                      <td className="py-4 pr-4 max-w-md">
                        <div className="font-bold flex items-center gap-2">
                          <Target className="w-4 h-4 text-blue-600 shrink-0" />
                          <span>{g.competency_name}</span>
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] mt-1">
                          {(g.sub_skills || []).join(", ")}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {g.calculation_explanation}
                        </div>
                      </td>
                      <td className="py-4 px-4 align-top">
                        {g.current_score !== null ? (
                          <div>
                            <div className="text-xl font-bold text-[#0f2942] dark:text-white">
                              {g.current_score}%
                            </div>
                            <div className="text-xs text-[var(--text-secondary)]">
                              {g.current_level_label} •{" "}
                              <span className="italic">
                                {g.data_sufficiency === "assessed" ? "Assessed" : "Sample"}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs font-medium text-slate-500 flex items-center gap-1">
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                            <span>Not Assessed Yet</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top">
                        <div className="text-xl font-bold text-blue-600">{g.required_score}%</div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {g.required_level_label}
                        </div>
                      </td>
                      <td className="py-4 pl-4 align-top text-right">
                        {g.gap_score !== null ? (
                          <div className="inline-flex flex-col items-end gap-1">
                            <span className="text-xl font-extrabold text-orange-600">
                              {g.gap_score}%
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badgeClass(
                                g.priority
                              )}`}
                            >
                              {g.priority}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                            Pending Assessment
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Gap Level Guide Legend */}
            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-center gap-6 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">Gap Level Guide:</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                High (&gt; 20%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                Medium (10% - 20%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Low (&lt; 10%)
              </span>
            </div>
          </div>

          {/* Analytics & Re-evaluation Improvement Comparison */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="algox-card rounded-2xl p-6">
              <h2 className="font-bold text-base mb-4">Competency Comparison Chart</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={gapData.gaps.map((g: any) => ({
                      name: g.competency_name.split(" ").slice(0, 2).join(" "),
                      Current: g.current_score ?? 0,
                      Required: g.required_score,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="Current" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Required" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="algox-card rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="font-bold text-base">Re-evaluation & Improvement Report</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Tracks initial baseline vs current assessed proficiency
                </p>
              </div>
              {(!reEvalData?.comparisons || reEvalData.comparisons.length === 0) ? (
                <p className="text-xs text-[var(--text-secondary)] py-6">
                  Complete an assessment to view baseline vs re-evaluation improvements.
                </p>
              ) : (
                <div className="space-y-3">
                  {reEvalData.comparisons.map((c: any) => (
                    <div
                      key={c.competency_name}
                      className="p-3.5 rounded-xl border border-[var(--border-subtle)] flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-semibold text-sm">{c.competency_name}</div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          Initial: {c.initial_score}% → Current: {c.current_score}% (Target: {c.required_score}%)
                        </div>
                      </div>
                      <div className="text-right">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            c.improvement_points > 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {c.improvement_points >= 0 ? `+${c.improvement_points}` : c.improvement_points} pts
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

