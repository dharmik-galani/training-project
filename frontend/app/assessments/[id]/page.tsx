"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Lightbulb,
  Send,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

function TakeAssessmentInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [assessment, setAssessment] = useState<any>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [bookmarked, setBookmarked] = useState<Record<number, boolean>>({});
  const [showHint, setShowHint] = useState(false);
  const [isReEval, setIsReEval] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch(`/api/assessments/${params.id}`)
      .then((res) => {
        setAssessment(res);
        if (res.is_timed && res.duration_minutes) {
          setSecondsLeft(res.duration_minutes * 60);
        }
      })
      .catch((err) => setError(err.message || "Could not load assessment."));
  }, [params.id]);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0 || result) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, result]);

  const handleSelectOption = (question: any, opt: string) => {
    if (question.question_type === "multi_select") {
      const existing: string[] = Array.isArray(answers[question.id]) ? answers[question.id] : [];
      const next = existing.includes(opt)
        ? existing.filter((x) => x !== opt)
        : [...existing, opt];
      setAnswers({ ...answers, [question.id]: next });
    } else {
      setAnswers({ ...answers, [question.id]: opt });
    }
  };

  const handleSubmit = async () => {
    if (!assessment) return;
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        is_re_evaluation: isReEval,
        answers: assessment.questions.map((q: any) => ({
          question_id: q.id,
          selected_answer: answers[q.id] ?? null,
        })),
      };
      const res = await apiFetch(`/api/assessments/${assessment.id}/submit`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setResult(res);
    } catch (err: any) {
      setError(err.message || "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const letters = ["A", "B", "C", "D", "E"];

  return (
    <AppShell>
      {error && (
        <div className="algox-card rounded-2xl p-6 text-sm text-red-600 mb-4">{error}</div>
      )}

      {!assessment ? (
        <div className="h-80 rounded-3xl bg-slate-200/70 animate-pulse" />
      ) : result ? (
        /* Assessment Results & Re-evaluation View */
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="algox-card rounded-3xl p-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center text-xl font-extrabold">
              {result.score_percent}%
            </div>
            <h1 className="text-2xl font-bold">{result.assessment_title} — Completed</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Marks obtained: <strong>{result.obtained_marks}</strong> / {result.total_marks} • Your skill-gap matrix has been updated with actual assessment results.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/skills"
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                View Updated Skill Gap Report
              </Link>
              <Link
                href="/recommendations"
                className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
              >
                Explore Recommended Courses
              </Link>
            </div>
          </div>

          {result.re_evaluation_comparison?.length > 0 && (
            <div className="algox-card rounded-2xl p-6 space-y-3">
              <h2 className="font-bold text-base">Competency Score Impact</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {result.re_evaluation_comparison.map((c: any) => (
                  <div key={c.competency_id} className="p-3.5 rounded-xl bg-[var(--bg-subtle)] text-xs">
                    <div className="font-bold">{c.competency_name}</div>
                    <div className="mt-1">
                      Current: <strong>{c.current_score}%</strong> / Target: {c.required_score}% (Gap:{" "}
                      {c.remaining_gap}%)
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="algox-card rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-base">Answer Review & Explanations</h2>
            {result.detailed_feedback.map((item: any, idx: number) => (
              <div key={item.question_id} className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Question {idx + 1}</span>
                  {item.is_correct ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                      <CheckCircle2 className="w-4 h-4" /> Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-red-600 font-bold">
                      <XCircle className="w-4 h-4" /> Incorrect
                    </span>
                  )}
                </div>
                <p className="font-medium text-sm">{item.prompt}</p>
                <p className="text-[var(--text-secondary)]">
                  Your answer: <strong>{JSON.stringify(item.selected_answer)}</strong> • Correct:{" "}
                  <strong className="text-emerald-700">{JSON.stringify(item.correct_answer)}</strong>
                </p>
                {item.explanation && (
                  <p className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200 mt-1">
                    {item.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* PDF Page 6 Mockup #3: MCQ Assessment Runner */
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Top Runner Header */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.push("/assessments")}
              className="p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
              aria-label="Back to assessments"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="text-center">
              <div className="font-bold text-base">MCQ Assessment</div>
              <div className="text-xs text-[var(--text-secondary)]">Test your knowledge & improve</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-semibold inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              <span>{secondsLeft !== null ? formatTimer(secondsLeft) : "Untimed"}</span>
            </div>
          </div>

          {/* Topic Banner Card */}
          <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-5 flex items-center justify-between gap-4 shadow-md">
            <div>
              <div className="text-xs text-blue-100 font-medium">{assessment.category}</div>
              <h1 className="font-bold text-lg mt-0.5">{assessment.title}</h1>
              <label className="inline-flex items-center gap-2 text-xs text-blue-100 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isReEval}
                  onChange={(e) => setIsReEval(e.target.checked)}
                  className="rounded"
                />
                <span>Mark attempt as post-learning re-evaluation</span>
              </label>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl font-extrabold">{assessment.questions.length}</div>
              <div className="text-[11px] text-blue-100">Questions</div>
            </div>
          </div>

          {/* Progress Bar */}
          {assessment.questions.length > 0 && (() => {
            const q = assessment.questions[currentIndex];
            const progressPct = Math.round(((currentIndex + 1) / assessment.questions.length) * 100);
            return (
              <>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>
                      Question {currentIndex + 1} of {assessment.questions.length}
                    </span>
                    <span className="text-blue-600">{progressPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Question Card */}
                <div className="algox-card rounded-3xl p-6 sm:p-7 space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                        Q{currentIndex + 1}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                        {q.topic} • {q.difficulty} ({q.marks} pts)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBookmarked({ ...bookmarked, [q.id]: !bookmarked[q.id] })
                      }
                      className={`p-1.5 rounded-lg border transition ${
                        bookmarked[q.id]
                          ? "border-amber-400 bg-amber-50 text-amber-600"
                          : "border-[var(--border-subtle)] text-slate-400"
                      }`}
                      aria-label="Bookmark question"
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-base font-semibold leading-relaxed">{q.prompt}</p>

                  {q.question_type === "short_answer" ? (
                    <textarea
                      rows={4}
                      value={answers[q.id] || ""}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      placeholder="Type your grounded explanation here..."
                      className="w-full p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-transparent text-sm outline-none focus:border-blue-600"
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {(q.options || []).map((opt: string, idx: number) => {
                        const isSelected =
                          q.question_type === "multi_select"
                            ? Array.isArray(answers[q.id]) && answers[q.id].includes(opt)
                            : answers[q.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleSelectOption(q, opt)}
                            className={`w-full text-left p-4 rounded-2xl border transition flex items-center gap-3.5 ${
                              isSelected
                                ? "border-blue-600 bg-blue-50/80 dark:bg-blue-950/50 shadow-sm"
                                : "border-[var(--border-subtle)] hover:border-blue-300"
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                isSelected
                                  ? "bg-blue-600 text-white"
                                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                              }`}
                            >
                              {letters[idx] || idx + 1}
                            </span>
                            <span className="text-sm font-medium">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {showHint && q.hint && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                      <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                      <span>{q.hint}</span>
                    </div>
                  )}
                </div>

                {/* Bottom Action Bar */}
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => {
                      setShowHint(false);
                      setCurrentIndex((i) => Math.max(0, i - 1));
                    }}
                    className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Hint</span>
                  </button>

                  {currentIndex < assessment.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowHint(false);
                        setCurrentIndex((i) => i + 1);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 inline-flex items-center gap-1.5"
                    >
                      <span>Next</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmit}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submitting ? "Evaluating..." : "Submit Assessment"}</span>
                    </button>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      )}
    </AppShell>
  );
}

export default function TakeAssessmentPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <TakeAssessmentInner />
    </React.Suspense>
  );
}

