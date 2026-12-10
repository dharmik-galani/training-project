"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Award, CheckCircle2, ExternalLink, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

function CourseDetailInner() {
  const params = useParams<{ id: string }>();
  const [course, setCourse] = useState<any>(null);
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  const loadCourse = async () => {
    const res = await apiFetch<any>(`/api/courses/${params.id}`);
    setCourse(res);
    setProgress(res.enrollment?.progress_percent || 0);
  };

  useEffect(() => {
    loadCourse();
  }, [params.id]);

  const handleUpdateProgress = async (nextPct: number, moduleName?: string) => {
    setSaving(true);
    try {
      if (!course.enrollment) {
        await apiFetch("/api/enrollments", {
          method: "POST",
          body: JSON.stringify({ course_id: course.id, status: "in_progress", is_in_plan: true }),
        });
      }
      await apiFetch(`/api/enrollments/${course.id}`, {
        method: "PUT",
        body: JSON.stringify({
          progress_percent: nextPct,
          current_module: moduleName || (nextPct >= 100 ? "Completed" : course.modules?.[0]),
          status: nextPct >= 100 ? "completed" : "in_progress",
        }),
      });
      await loadCourse();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      {!course ? (
        <div className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : (
        <div className="max-w-4xl space-y-6">
          <Link href="/learning" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to My Learning</span>
          </Link>

          <div className="algox-card rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                  {course.provider}
                </span>
                <span className="px-3 py-1 rounded-full bg-[var(--bg-subtle)] text-xs font-semibold">
                  {course.difficulty} • {course.duration_hours}h
                </span>
              </div>
              <a
                href={course.external_url}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--bg-subtle)]"
              >
                <span>Open on {course.provider}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <h1 className="text-2xl font-bold">{course.title}</h1>
            <p className="text-sm text-[var(--text-secondary)]">{course.description}</p>

            {/* Progress Tracker */}
            <div className="p-4 rounded-2xl bg-[var(--bg-subtle)] space-y-3">
              <div className="flex justify-between text-xs font-semibold">
                <span>Course Completion Progress</span>
                <span className="text-blue-600">{progress}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={10}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex flex-wrap gap-2.5">
                <button
                  disabled={saving}
                  onClick={() => handleUpdateProgress(progress)}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                >
                  {saving ? "Updating..." : "Save Progress"}
                </button>
                <button
                  disabled={saving}
                  onClick={() => handleUpdateProgress(100, "Completed")}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Course Completed</span>
                </button>
                <Link
                  href="/assessments"
                  className="px-4 py-2 rounded-xl border border-blue-200 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Take Post-Course Assessment</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="algox-card rounded-2xl p-6 space-y-3">
              <h2 className="font-bold text-base">Learning Objectives</h2>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                {(course.learning_objectives || []).map((obj: string) => (
                  <li key={obj} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="algox-card rounded-2xl p-6 space-y-3">
              <h2 className="font-bold text-base">Course Modules</h2>
              <div className="space-y-2">
                {(course.modules || []).map((mod: string, idx: number) => (
                  <button
                    key={mod}
                    onClick={() =>
                      handleUpdateProgress(
                        Math.min(100, Math.round(((idx + 1) / course.modules.length) * 100)),
                        mod
                      )
                    }
                    className="w-full text-left p-3 rounded-xl border border-[var(--border-subtle)] hover:border-blue-400 text-xs font-medium flex items-center justify-between"
                  >
                    <span>{mod}</span>
                    <Award className="w-3.5 h-3.5 text-blue-600" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function CourseDetailPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <CourseDetailInner />
    </React.Suspense>
  );
}

