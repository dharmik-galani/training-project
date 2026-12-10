"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, CheckCircle2, Clock, FilePlus2, History, Play } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

export default function AssessmentsCatalogPage() {
  const [assessments, setAssessments] = useState<any[]>([]);
  const [myGenerated, setMyGenerated] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pubRes, genRes, histRes] = await Promise.all([
        apiFetch<{ assessments: any[] }>("/api/assessments?status_filter=published"),
        apiFetch<{ assessments: any[] }>("/api/assessments?status_filter=my_generated"),
        apiFetch<{ attempts: any[] }>("/api/assessments/attempts/history"),
      ]);
      setAssessments(pubRes.assessments || []);
      setMyGenerated(genRes.assessments || []);
      setHistory(histRes.attempts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePublish = async (id: number) => {
    await apiFetch(`/api/assessments/${id}/review`, {
      method: "PUT",
      body: JSON.stringify({ status: "published" }),
    });
    await loadData();
  };

  const filtered = assessments.filter(
    (a) => !categoryFilter || a.category === categoryFilter
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">AI-Powered Skill Assessments</h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Evaluate current competencies, attempt scenario MCQs, and update your skill-gap scores.
            </p>
          </div>
          <Link
            href="/assessments/generate"
            className="px-4 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition inline-flex items-center gap-2 self-start"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Generate Assessment from Material</span>
          </Link>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2">
          {[
            "",
            "Statistical Competencies",
            "Technical Competencies",
            "Digital Governance",
            "Behavioural & Managerial Competencies",
          ].map((cat) => (
            <button
              key={cat || "all"}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                categoryFilter === cat
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-[var(--bg-card)] border-[var(--border-subtle)] hover:border-blue-400"
              }`}
            >
              {cat || "All Categories"}
            </button>
          ))}
        </div>

        {/* Published Assessments */}
        {loading ? (
          <div className="grid md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((a) => (
              <div key={a.id} className="algox-card rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                      {a.category}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      {a.difficulty}
                    </span>
                  </div>
                  <h3 className="font-bold text-base">{a.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{a.description}</p>
                  <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)] pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-blue-600" />
                      {a.question_count} Questions
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-cyan-600" />
                      {a.is_timed ? `${a.duration_minutes} mins` : "Untimed"}
                    </span>
                  </div>
                </div>
                <Link
                  href={`/assessments/${a.id}`}
                  className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition inline-flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Assessment</span>
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* Pending Review / User Generated */}
        {myGenerated.length > 0 && (
          <div className="algox-card rounded-2xl p-6 space-y-3">
            <h2 className="font-bold text-base">Your AI-Generated Assessments</h2>
            <div className="space-y-2.5">
              {myGenerated.map((a) => (
                <div
                  key={a.id}
                  className="p-4 rounded-xl border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm">{a.title}</div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      Status: <strong className="uppercase">{a.status}</strong> • {a.question_count} questions
                      {a.flagged_review_count > 0 && ` • ${a.flagged_review_count} flagged for review`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.status !== "published" ? (
                      <button
                        onClick={() => handlePublish(a.id)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        Approve & Publish
                      </button>
                    ) : (
                      <Link
                        href={`/assessments/${a.id}`}
                        className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                      >
                        Attempt Quiz
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Attempt History */}
        <div className="algox-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-blue-600" />
            <h2 className="font-bold text-base">Assessment History</h2>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] py-3">
              You have not submitted any assessments yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase">
                    <th className="py-2 pr-4">Assessment</th>
                    <th className="py-2 px-4">Score</th>
                    <th className="py-2 px-4">Type</th>
                    <th className="py-2 pl-4">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {history.map((att) => (
                    <tr key={att.id}>
                      <td className="py-3 pr-4 font-semibold">{att.assessment_title}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {att.score_percent}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {att.is_re_evaluation ? "Re-evaluation" : "Baseline"}
                      </td>
                      <td className="py-3 pl-4">
                        {att.is_sample_seed ? "Sample Seed" : "Live Attempt"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

