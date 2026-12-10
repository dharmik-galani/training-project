"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Compass, ExternalLink, Plus, RefreshCw, Sparkles, Star } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

function RecommendationsInner() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const [recs, setRecs] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [pathway, setPathway] = useState<any>(null);
  const [notice, setNotice] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [category, setCategory] = useState("");
  const [provider, setProvider] = useState("");
  const [search, setSearch] = useState(initialSearch);
  const [regenerating, setRegenerating] = useState(false);

  const loadAll = async () => {
    const [recRes, courseRes] = await Promise.all([
      apiFetch<any>("/api/recommendations"),
      apiFetch<any>("/api/courses"),
    ]);
    setRecs(recRes.recommendations || []);
    setPathway(recRes.pathway);
    setNotice(recRes.catalog_notice || "");
    setCourses(courseRes.courses || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRegeneratePathway = async () => {
    setRegenerating(true);
    try {
      const res = await apiFetch<any>("/api/recommendations/generate", { method: "POST" });
      setPathway(res.pathway);
      setRecs(res.recommendations || []);
    } finally {
      setRegenerating(false);
    }
  };

  const handleEnroll = async (courseId: number) => {
    await apiFetch("/api/enrollments", {
      method: "POST",
      body: JSON.stringify({ course_id: courseId, status: "in_progress", is_in_plan: true }),
    });
    await loadAll();
  };

  const displayList = (recs.length ? recs : courses).filter((c) => {
    if (difficulty && c.difficulty !== difficulty) return false;
    if (category && c.skill_category !== category) return false;
    if (provider && c.provider !== provider) return false;
    if (
      search &&
      !`${c.title} ${c.description} ${c.skill_category}`.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Personalized Learning Recommendations</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Tailored iGOT Karmayogi, NSSTA, and TPAC courses mapped to your skill gaps.
          </p>
        </div>
        <button
          onClick={handleRegeneratePathway}
          disabled={regenerating}
          className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition inline-flex items-center gap-2 self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? "animate-spin" : ""}`} />
          <span>{regenerating ? "Generating Pathway..." : "Regenerate Adaptive Pathway"}</span>
        </button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200">
          {notice}
        </div>
      )}

      {/* Adaptive Week-by-Week Pathway */}
      {pathway && (
        <div className="algox-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-purple-600 text-xs font-bold uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Adaptive Learning Pathway</span>
              </div>
              <h2 className="font-bold text-lg mt-0.5">{pathway.title}</h2>
              <p className="text-xs text-[var(--text-secondary)]">{pathway.summary}</p>
            </div>
            <Link
              href="/assessments"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
            >
              Post-Module Assessments →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(pathway.weeks_plan || []).map((wk: any) => (
              <div
                key={wk.week}
                className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-600">Week {wk.week}</span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-[var(--border-subtle)]">
                    {wk.provider}
                  </span>
                </div>
                <div className="font-bold text-sm">{wk.focus}</div>
                <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                  {wk.course_title}
                </div>
                <p className="text-[11px] text-[var(--text-secondary)]">{wk.action}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="algox-card rounded-2xl p-4 flex flex-wrap items-center gap-3 text-xs">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by keyword..."
          className="px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600 min-w-[200px]"
        />
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
        >
          <option value="">All Difficulties</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
        >
          <option value="">All Categories</option>
          <option value="Statistical Competencies">Statistical</option>
          <option value="Technical Competencies">Technical</option>
          <option value="Digital Governance">Governance</option>
          <option value="Behavioural & Managerial Competencies">Management</option>
        </select>
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
        >
          <option value="">All Providers</option>
          <option value="iGOT Karmayogi">iGOT Karmayogi</option>
          <option value="NSSTA">NSSTA</option>
          <option value="TPAC">TPAC</option>
        </select>
      </div>

      {/* Course Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayList.map((course) => (
          <div key={course.id} className="algox-card rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  {course.provider}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {course.rating}
                </span>
              </div>
              <Link href={`/learning/${course.id}`} className="block font-bold text-base hover:text-blue-600">
                {course.title}
              </Link>
              <p className="text-xs text-[var(--text-secondary)]">{course.description}</p>
              {course.relevance_reason && (
                <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] text-[11px] font-medium">
                  <Compass className="w-3.5 h-3.5 inline mr-1 text-blue-600" />
                  {course.relevance_reason}
                </div>
              )}
              <div className="flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
                <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)]">{course.difficulty}</span>
                <span className="px-2 py-0.5 rounded bg-[var(--bg-subtle)]">{course.skill_category}</span>
                <span>{course.duration_hours}h • {course.weeks} weeks</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              {course.completion_status === "in_progress" || course.enrollment_status === "in_progress" ? (
                <Link
                  href={`/learning/${course.id}`}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold text-center"
                >
                  Continue Learning
                </Link>
              ) : (
                <button
                  onClick={() => handleEnroll(course.id)}
                  className="flex-1 py-2.5 rounded-xl border border-blue-200 text-blue-700 text-xs font-semibold hover:bg-blue-50 inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Enroll / Add to Plan</span>
                </button>
              )}
              <a
                href={course.external_url}
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                title="Open external portal"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RecommendationsPage() {
  return (
    <AppShell>
      <React.Suspense fallback={<div className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />}>
        <RecommendationsInner />
      </React.Suspense>
    </AppShell>
  );
}

