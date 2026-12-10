"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BookOpen, Calendar, CheckCircle2, Clock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

export default function MyLearningPage() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [tab, setTab] = useState<"all" | "in_progress" | "completed" | "saved" | "certificates">("all");

  const load = async () => {
    const [enr, certs] = await Promise.all([
      apiFetch<{ enrollments: any[] }>("/api/enrollments"),
      apiFetch<{ certificates: any[] }>("/api/certificates"),
    ]);
    setEnrollments(enr.enrollments || []);
    setCertificates(certs.certificates || []);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = enrollments.filter((e) => (tab === "all" ? true : e.status === tab));

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">My Learning Workspace</h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Track enrolled iGOT Karmayogi & NSSTA courses, milestones, calendar deadlines, and certificates.
            </p>
          </div>
          <Link
            href="/recommendations"
            className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 self-start"
          >
            Browse Recommended Courses
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { key: "all", label: `My Courses (${enrollments.length})` },
            { key: "in_progress", label: "In Progress" },
            { key: "completed", label: "Completed" },
            { key: "saved", label: "Saved" },
            { key: "certificates", label: `Certificates (${certificates.length})` },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as any)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                tab === t.key
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-[var(--bg-card)] border-[var(--border-subtle)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "certificates" ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {certificates.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Complete a course to earn your completion certificate.
              </p>
            ) : (
              certificates.map((c) => (
                <div key={c.id} className="algox-card rounded-2xl p-6 space-y-2 border-t-4 border-t-emerald-500">
                  <Award className="w-8 h-8 text-emerald-600" />
                  <h3 className="font-bold text-base">{c.title}</h3>
                  <div className="text-xs text-[var(--text-secondary)]">{c.issuer}</div>
                  <div className="text-[11px] font-mono bg-[var(--bg-subtle)] px-2.5 py-1 rounded inline-block">
                    {c.certificate_code}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-4">
              {filtered.length === 0 ? (
                <div className="algox-card rounded-2xl p-8 text-center text-xs text-[var(--text-secondary)]">
                  No courses in this view yet.
                </div>
              ) : (
                filtered.map((item) => (
                  <div key={item.id} className="algox-card rounded-2xl p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                            {item.provider}
                          </span>
                          <span className="text-[11px] uppercase font-semibold text-[var(--text-secondary)]">
                            {item.status.replace("_", " ")}
                          </span>
                        </div>
                        <h3 className="font-bold text-base mt-1">{item.title}</h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Current Milestone: {item.current_module}
                        </p>
                      </div>
                      <Link
                        href={`/learning/${item.course_id}`}
                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shrink-0 text-center"
                      >
                        {item.status === "completed" ? "Review Course" : "Continue →"}
                      </Link>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full"
                          style={{ width: `${item.progress_percent}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold">{item.progress_percent}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="algox-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span>Learning Calendar</span>
                </div>
                <div className="space-y-2.5 text-xs">
                  {enrollments
                    .filter((e) => e.status === "in_progress")
                    .map((e) => (
                      <div key={e.id} className="p-3 rounded-xl bg-[var(--bg-subtle)] flex items-center justify-between">
                        <div>
                          <div className="font-semibold">{e.title}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">{e.current_module}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-[11px] font-semibold">
                          {e.due_date_label || "This Week"}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="algox-card rounded-2xl p-5 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  <span>Re-evaluation Tip</span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  After finishing a course module, head to Skill Assessments and mark your attempt as a re-evaluation to quantify your gap reduction.
                </p>
                <Link href="/skills" className="text-blue-600 font-semibold hover:underline inline-block pt-1">
                  Check Skill Gap Progress →
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

