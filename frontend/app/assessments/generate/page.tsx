"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  FileUp,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

export default function GenerateAssessmentPage() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<number | "">("");
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [title, setTitle] = useState("");
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [topic, setTopic] = useState("");
  const [marksPerQ, setMarksPerQ] = useState(2);
  const [duration, setDuration] = useState(15);
  const [randomize, setRandomize] = useState(false);
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([
    "single_mcq",
    "true_false",
    "scenario",
  ]);
  const [generatedAssessment, setGeneratedAssessment] = useState<any>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  const loadDocuments = async () => {
    const res = await apiFetch<{ documents: any[] }>("/api/documents");
    setDocuments(res.documents || []);
    if (!selectedDocId && res.documents?.[0]) {
      setSelectedDocId(res.documents[0].id);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    setStatusMsg("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploaded = await apiFetch<any>("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      setSelectedDocId(uploaded.id);
      setStatusMsg(`Uploaded '${uploaded.filename}'. Extracting text and generating embeddings...`);
      // Poll briefly once for background extraction completion
      setTimeout(async () => {
        await loadDocuments();
      }, 900);
    } catch (err: any) {
      setError(err.message || "File upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const toggleType = (t: string) => {
    setSelectedTypes((prev) =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter((x) => x !== t) : prev) : [...prev, t]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocId) {
      setError("Please upload or select a learning material first.");
      return;
    }
    setGenerating(true);
    setError("");
    setStatusMsg("");
    try {
      const res = await apiFetch<any>("/api/ai/generate-assessment", {
        method: "POST",
        body: JSON.stringify({
          document_id: Number(selectedDocId),
          title: title.trim() || null,
          num_questions: numQuestions,
          difficulty,
          topic: topic.trim() || null,
          question_types: selectedTypes,
          marks_per_question: marksPerQ,
          duration_minutes: duration,
          randomize_questions: randomize,
          negative_marking: negativeMarking,
        }),
      });
      const detail = await apiFetch<any>(
        `/api/assessments/${res.assessment_id}?include_answers=true`
      );
      setGeneratedAssessment(detail);
      setStatusMsg(res.review_required_notice);
      await loadDocuments();
    } catch (err: any) {
      setError(err.message || "Assessment generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleQuestionEdit = (idx: number, field: string, value: any) => {
    setGeneratedAssessment((prev: any) => {
      const updatedQs = [...prev.questions];
      updatedQs[idx] = { ...updatedQs[idx], [field]: value };
      return { ...prev, questions: updatedQs };
    });
  };

  const handleSaveAndPublish = async (publish: boolean) => {
    if (!generatedAssessment) return;
    setError("");
    try {
      const updated = await apiFetch<any>(`/api/assessments/${generatedAssessment.id}/review`, {
        method: "PUT",
        body: JSON.stringify({
          title: generatedAssessment.title,
          status: publish ? "published" : "pending_review",
          questions: generatedAssessment.questions,
        }),
      });
      setGeneratedAssessment({ ...generatedAssessment, status: updated.status });
      setStatusMsg(
        publish
          ? "Assessment reviewed and published! Learners can now attempt it."
          : "Draft edits saved in pending_review status."
      );
    } catch (err: any) {
      setError(err.message || "Failed to update assessment.");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-purple-600">
            Grounded AI Authoring Workspace
          </span>
          <h1 className="text-2xl font-bold mt-1">Automated AI Assessment Generator</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Upload PDF, PPTX, DOCX, TXT, or training media. Questions are strictly grounded in extracted text and require human review before publishing.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}
        {statusMsg && (
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 font-medium flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Upload + Configuration Left Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="algox-card rounded-2xl p-6 space-y-4">
              <h2 className="font-bold text-base flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-blue-600" />
                <span>1. Upload or Select Material</span>
              </h2>

              <label className="block border-2 border-dashed border-blue-300 dark:border-blue-800 rounded-2xl p-5 text-center cursor-pointer hover:bg-blue-50/40 transition">
                <FileUp className="w-7 h-7 text-blue-600 mx-auto mb-2" />
                <div className="text-xs font-semibold">
                  {uploading ? "Uploading material..." : "Click to upload PDF, PPTX, DOCX, TXT, or MP4"}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                  Max 25 MB • Extracted & indexed for RAG grounding
                </div>
                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.csv,.mp4,.mov,.webm,.mp3,.wav"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Select Processed Source</label>
                <select
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs outline-none focus:border-blue-600"
                >
                  <option value="">-- Choose a document --</option>
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.filename} ({d.status} • {d.chunk_count} chunks)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <form onSubmit={handleGenerate} className="algox-card rounded-2xl p-6 space-y-4 text-xs">
              <h2 className="font-bold text-base">2. Generation Parameters</h2>

              <div>
                <label className="block font-semibold mb-1">Assessment Title (optional)</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. NSSO Sampling Methodology Check"
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Questions ({numQuestions})</label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={numQuestions}
                    onChange={(e) => setNumQuestions(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Marks / Question</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={marksPerQ}
                    onChange={(e) => setMarksPerQ(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Time Limit (mins)</label>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Topic Focus (optional)</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Statistical Disclosure Control"
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-transparent"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Question Types</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "single_mcq", label: "Single MCQ" },
                    { key: "multi_select", label: "Multi-Select" },
                    { key: "true_false", label: "True/False" },
                    { key: "short_answer", label: "Short Answer" },
                    { key: "scenario", label: "Scenario" },
                  ].map((qt) => (
                    <button
                      type="button"
                      key={qt.key}
                      onClick={() => toggleType(qt.key)}
                      className={`px-3 py-1 rounded-full border font-semibold transition ${
                        selectedTypes.includes(qt.key)
                          ? "bg-purple-600 text-white border-purple-600"
                          : "border-[var(--border-subtle)]"
                      }`}
                    >
                      {qt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={randomize}
                    onChange={(e) => setRandomize(e.target.checked)}
                  />
                  <span>Randomize order</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={negativeMarking}
                    onChange={(e) => setNegativeMarking(e.target.checked)}
                  />
                  <span>Negative marking (-0.25)</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={generating}
                className="w-full py-3 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-700 transition inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{generating ? "Generating Grounded Questions..." : "Generate Assessment"}</span>
              </button>
            </form>
          </div>

          {/* Review & Preview Right Column */}
          <div className="lg:col-span-7">
            {!generatedAssessment ? (
              <div className="algox-card rounded-3xl p-10 text-center space-y-3 h-full flex flex-col items-center justify-center">
                <FileText className="w-12 h-12 text-purple-400" />
                <h3 className="font-bold text-base">No Generated Draft Selected</h3>
                <p className="text-xs text-[var(--text-secondary)] max-w-md">
                  Upload or select a document on the left and click <strong>Generate Assessment</strong> to review grounded AI questions, edit prompts, preview, and publish.
                </p>
              </div>
            ) : (
              <div className="algox-card rounded-3xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {generatedAssessment.status}
                      </span>
                      <span className="text-xs text-[var(--text-secondary)]">
                        {generatedAssessment.questions.length} Questions
                      </span>
                    </div>
                    <input
                      type="text"
                      value={generatedAssessment.title}
                      onChange={(e) =>
                        setGeneratedAssessment({ ...generatedAssessment, title: e.target.value })
                      }
                      className="font-bold text-lg mt-1 bg-transparent border-b border-transparent focus:border-blue-500 outline-none w-full"
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewMode((p) => !p)}
                      className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{previewMode ? "Edit Mode" : "Preview"}</span>
                    </button>
                    {generatedAssessment.status !== "published" ? (
                      <button
                        type="button"
                        onClick={() => handleSaveAndPublish(true)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve & Publish</span>
                      </button>
                    ) : (
                      <Link
                        href={`/assessments/${generatedAssessment.id}`}
                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                      >
                        Attempt Assessment →
                      </Link>
                    )}
                  </div>
                </div>

                <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
                  {generatedAssessment.questions.map((q: any, idx: number) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-blue-600">
                          Q{idx + 1} • {q.question_type} • {q.topic}
                        </span>
                        {q.needs_review && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            Flagged for Review
                          </span>
                        )}
                      </div>

                      {q.review_flag_reason && (
                        <div className="p-2 rounded-lg bg-amber-50 text-amber-900">
                          {q.review_flag_reason}
                        </div>
                      )}

                      {previewMode ? (
                        <>
                          <p className="text-sm font-semibold">{q.prompt}</p>
                          <div className="space-y-1">
                            {(q.options || []).map((o: string) => (
                              <div key={o} className="px-3 py-1.5 rounded-lg bg-[var(--bg-subtle)]">
                                {o}
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <>
                          <textarea
                            rows={2}
                            value={q.prompt}
                            onChange={(e) => handleQuestionEdit(idx, "prompt", e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-sm font-medium"
                          />
                          <div className="grid sm:grid-cols-2 gap-2">
                            <div>
                              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                Correct Answer
                              </span>
                              <input
                                type="text"
                                value={
                                  typeof q.correct_answer === "string"
                                    ? q.correct_answer
                                    : JSON.stringify(q.correct_answer)
                                }
                                onChange={(e) =>
                                  handleQuestionEdit(idx, "correct_answer", e.target.value)
                                }
                                className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-transparent"
                              />
                            </div>
                            <div>
                              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                                Source Reference
                              </span>
                              <div className="mt-0.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] truncate">
                                {q.source_reference}
                              </div>
                            </div>
                          </div>
                        </>
                      )}

                      <p className="text-[11px] text-[var(--text-secondary)]">
                        <strong>Explanation:</strong> {q.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

