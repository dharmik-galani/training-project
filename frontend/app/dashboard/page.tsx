"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Calendar,
  Clock,
  Flame,
  Plus,
  Sparkles,
  Star,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { TiltCard3D } from "@/components/ui/TiltCard3D";
import { apiFetch } from "@/lib/api";

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addingCourseId, setAddingCourseId] = useState<number | null>(null);
  const [greeting, setGreeting] = useState("Good morning");

  const loadDashboard = async () => {
    try {
      const res = await apiFetch("/api/dashboard/overview");
      setData(res);
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
    loadDashboard();
  }, []);

  const handleAddToPlan = async (courseId: number) => {
    setAddingCourseId(courseId);
    try {
      await apiFetch("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({ course_id: courseId, status: "in_progress", is_in_plan: true }),
      });
      await loadDashboard();
    } finally {
      setAddingCourseId(null);
    }
  };

  return (
    <AppShell>
      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
          <div className="h-44 rounded-3xl bg-slate-200/70 dark:bg-slate-800" />
          <div className="grid md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="algox-card rounded-2xl p-6 text-sm text-red-600">{error}</div>
      ) : (
        <div className="space-y-6">
          {/* Welcome Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {greeting}, {data.officer.full_name}
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {data.officer.designation} • {data.officer.department} •{" "}
                {data.officer.experience_years} yrs experience
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {data.metrics.has_sample_data && (
                <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Includes Sample Baseline Data (Take assessment for live scores)
                </span>
              )}
              <Link
                href="/assessments"
                className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition inline-flex items-center gap-1.5"
              >
                <Award className="w-4 h-4" />
                <span>Take Skill Assessment</span>
              </Link>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                label: "Competency Score",
                value:
                  data.metrics.overall_competency_score !== null
                    ? `${data.metrics.overall_competency_score}%`
                    : "Unassessed",
                sub: data.metrics.has_actual_assessments ? "From actual assessments" : "Sample baseline",
                icon: Target,
                tone: "text-blue-600 bg-blue-50 dark:bg-blue-950/50",
              },
              {
                label: "Courses Completed",
                value: `${data.metrics.courses_completed} / ${data.metrics.courses_in_plan}`,
                sub: "Learning plan progress",
                icon: BookOpen,
                tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50",
              },
              {
                label: "Learning Hours",
                value: `${data.metrics.learning_hours}h`,
                sub: `Target: ${data.metrics.weekly_target_hours}h / week`,
                icon: Clock,
                tone: "text-cyan-600 bg-cyan-50 dark:bg-cyan-950/50",
              },
              {
                label: "Assessment Avg",
                value:
                  data.metrics.assessment_performance !== null
                    ? `${data.metrics.assessment_performance}%`
                    : "N/A",
                sub: `${data.recent_attempts.length} recorded attempts`,
                icon: Award,
                tone: "text-purple-600 bg-purple-50 dark:bg-purple-950/50",
              },
              {
                label: "Learning Streak",
                value: `${data.metrics.learning_streak_days} Days`,
                sub: `${data.metrics.certificates_earned} certificates`,
                icon: Flame,
                tone: "text-orange-600 bg-orange-50 dark:bg-orange-950/50",
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <TiltCard3D key={kpi.label} className="algox-card algox-card-hover rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {kpi.label}
                    </span>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${kpi.tone}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-xl font-bold">{kpi.value}</div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{kpi.sub}</div>
                </TiltCard3D>
              );
            })}
          </div>

          {/* Light Corporate Telemetry Banner: "Your Skill Gap" */}
          <div className="algox-executive-panel rounded-3xl p-6 text-[var(--text-primary)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-[#1d4ed8] border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800">
                  Skill Gap Overview
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  Based on your current skills and {data.officer.designation} targets
                </span>
              </div>
              <h2 className="text-xl font-bold">Your Priority Skill Gaps</h2>
              <div className="flex flex-wrap gap-2">
                {data.skill_gaps.slice(0, 6).map((gap: any) => {
                  const isHigh = gap.priority === "High";
                  const isMed = gap.priority === "Medium";
                  return (
                    <Link
                      key={gap.id}
                      href="/skills"
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border bg-[var(--bg-card)] shadow-2xs transition hover:scale-[1.02] ${
                        isHigh
                          ? "border-orange-200 text-orange-700 dark:border-orange-800 dark:text-orange-300"
                          : isMed
                          ? "border-amber-200 text-amber-700 dark:border-amber-800 dark:text-amber-300"
                          : "border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300"
                      }`}
                    >
                      <span>{gap.competency_name}</span>
                      <span className="font-bold">
                        {gap.gap_score !== null ? `-${gap.gap_score}%` : "Unassessed"}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-4 bg-[var(--bg-card)] rounded-2xl p-4 border border-[var(--border-subtle)] shadow-sm shrink-0 max-w-xs">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#16325b] to-[#1d4ed8] text-white flex items-center justify-center shrink-0 algox-bevel-badge">
                <Target className="w-7 h-7" />
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--text-secondary)] leading-snug">
                  Fill these skill gaps with recommended iGOT &amp; NSSTA courses and become role-ready!
                </p>
                <Link
                  href="/skills"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8] dark:text-blue-400 mt-1.5 hover:underline"
                >
                  <span>Inspect Full Gap Matrix</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Recommended Courses Row (matching PDF Page 6 Mockup #1) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-bold">Recommended Courses to Fill Your Skill Gap</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Curated from iGOT Karmayogi, NSSTA, and TPAC based on your gap priorities
                </p>
              </div>
              <Link
                href="/recommendations"
                className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {data.recommended_courses.map((course: any) => (
                <div key={course.id} className="algox-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {course.provider}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        {course.rating}
                      </span>
                    </div>
                    <Link href={`/learning/${course.id}`} className="block font-bold text-sm hover:text-blue-600 leading-snug">
                      {course.title}
                    </Link>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                      {course.relevance_reason}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--text-secondary)]">
                      <span className="px-2 py-0.5 rounded-md bg-[var(--bg-subtle)]">
                        {course.difficulty}
                      </span>
                      <span>
                        {course.weeks} Weeks • {course.duration_hours}h
                      </span>
                    </div>
                  </div>

                  {course.completion_status === "in_progress" ? (
                    <Link
                      href={`/learning/${course.id}`}
                      className="w-full py-2 rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-semibold text-center hover:bg-blue-100 transition"
                    >
                      Continue ({course.progress_percent}%)
                    </Link>
                  ) : course.completion_status === "completed" ? (
                    <span className="w-full py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold text-center">
                      Completed
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={addingCourseId === course.id}
                      onClick={() => handleAddToPlan(course.id)}
                      className="w-full py-2 rounded-xl border border-blue-200 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 transition inline-flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{addingCourseId === course.id ? "Adding..." : "Add to Plan"}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Lower Split Grid: Ongoing Courses + Chart (left) & Overall Progress + Deadlines + AI Mentor (right) */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Left 8 cols */}
            <div className="lg:col-span-8 space-y-6">
              {/* My Ongoing Courses */}
              <div className="algox-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-base">My Ongoing Courses</h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Track your progress and keep going!
                    </p>
                  </div>
                  <Link href="/learning" className="text-xs font-semibold text-blue-600 hover:underline">
                    View All →
                  </Link>
                </div>

                {data.ongoing_courses.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)] py-4">
                    No active courses yet. Add a recommended course above to begin.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.ongoing_courses.map((item: any) => (
                      <div
                        key={item.enrollment_id}
                        className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{item.title}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-[var(--border-subtle)]">
                              {item.provider}
                            </span>
                          </div>
                          <div className="text-xs text-[var(--text-secondary)]">{item.current_module}</div>
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-blue-600"
                                style={{ width: `${item.progress_percent}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold w-10 text-right">
                              {item.progress_percent}%
                            </span>
                          </div>
                        </div>
                        <Link
                          href={`/learning/${item.course_id}`}
                          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0 text-center"
                        >
                          Continue →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Competency Comparison Chart */}
              <div className="algox-card rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-bold text-base">Current vs Required Competency Levels</h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Visualizing competency readiness across your core areas
                    </p>
                  </div>
                  <Link href="/skills" className="text-xs font-semibold text-blue-600 hover:underline">
                    Detailed Report →
                  </Link>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.skill_gaps.slice(0, 6).map((g: any) => ({
                        name: g.competency_name.split(" ").slice(0, 2).join(" "),
                        Current: g.current_score ?? 0,
                        Required: g.required_score,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="Current" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Required" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Right 4 cols */}
            <div className="lg:col-span-4 space-y-6">
              {/* Overall Progress Donut Card */}
              <div className="algox-card rounded-2xl p-6 space-y-4">
                <h2 className="font-bold text-base">Overall Progress</h2>
                {(() => {
                  const pct =
                    data.metrics.courses_in_plan > 0
                      ? Math.round(
                          (data.metrics.courses_completed / data.metrics.courses_in_plan) * 100
                        )
                      : 0;
                  const donutData = [
                    { name: "Completed", value: pct || 1 },
                    { name: "Remaining", value: Math.max(0, 100 - (pct || 1)) },
                  ];
                  return (
                    <div className="flex flex-col items-center">
                      <div className="h-36 w-36 relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={donutData}
                              innerRadius={46}
                              outerRadius={62}
                              dataKey="value"
                              startAngle={90}
                              endAngle={-270}
                            >
                              <Cell fill="#2563eb" />
                              <Cell fill="#e2e8f0" />
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-2xl font-bold">{pct}%</span>
                          <span className="text-[10px] text-[var(--text-secondary)]">Complete</span>
                        </div>
                      </div>
                      <div className="w-full space-y-2 text-xs mt-2">
                        <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                          <span className="text-[var(--text-secondary)]">Courses Completed</span>
                          <span className="font-bold">
                            {data.metrics.courses_completed} / {data.metrics.courses_in_plan}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                          <span className="text-[var(--text-secondary)]">Total Learning Hours</span>
                          <span className="font-bold">{data.metrics.learning_hours}h</span>
                        </div>
                        <div className="flex justify-between py-1">
                          <span className="text-[var(--text-secondary)]">Current Streak</span>
                          <span className="font-bold">{data.metrics.learning_streak_days} Days</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Upcoming Assessments */}
              <div className="algox-card rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-base">Upcoming Assessments</h2>
                  <Link href="/assessments" className="text-xs font-semibold text-blue-600 hover:underline">
                    View All
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {data.upcoming_assessments.slice(0, 3).map((a: any) => (
                    <Link
                      key={a.id}
                      href={`/assessments/${a.id}`}
                      className="flex items-start gap-3 p-3 rounded-xl border border-[var(--border-subtle)] hover:border-blue-400 transition"
                    >
                      <Calendar className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-semibold leading-snug">{a.title}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {a.question_count} Questions • {a.duration_minutes} mins
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* AI Mentor Quick Access & Future Skill Preview */}
              <div className="algox-executive-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#16325b] dark:text-blue-300">
                  <Bot className="w-5 h-5" />
                  <span className="font-bold text-sm">ALGOX AI Mentor</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Need help with survey sampling, Python data cleaning, or explaining your skill gap?
                </p>
                <Link
                  href="/ai-mentor"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#16325b] text-white text-xs font-bold hover:bg-[#1e4278] transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Open AI Mentor</span>
                </Link>
              </div>

              <div className="algox-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <TrendingUp className="w-4 h-4 text-cyan-600" />
                    <span>Future Skill Estimates</span>
                  </div>
                  <Link href="/predictions" className="text-xs font-semibold text-blue-600 hover:underline">
                    Explore
                  </Link>
                </div>
                <div className="space-y-2">
                  {data.future_predictions_preview.map((p: any) => (
                    <div key={p.id} className="text-xs flex items-center justify-between py-1 border-b border-[var(--border-subtle)] last:border-0">
                      <span className="font-medium truncate pr-2">{p.skill_name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700 font-semibold shrink-0">
                        Est. {p.estimated_demand_score}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

