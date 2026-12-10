"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Save, UserCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [meta, setMeta] = useState<{ departments: any[]; designations: any[] }>({
    departments: [],
    designations: [],
  });
  const [skillsInput, setSkillsInput] = useState("");
  const [trainingInput, setTrainingInput] = useState("");
  const [coursesInput, setCoursesInput] = useState("");
  const [certsInput, setCertsInput] = useState("");
  const [interestsInput, setInterestsInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    Promise.all([apiFetch("/api/profile"), apiFetch("/api/auth/meta")]).then(
      ([prof, authMeta]) => {
        setProfile(prof);
        setMeta(authMeta);
        setSkillsInput((prof.technical_skills || []).join(", "));
        setTrainingInput((prof.previous_training || []).join(", "));
        setCoursesInput((prof.completed_courses_text || []).join(", "));
        setCertsInput((prof.certifications || []).join(", "));
        setInterestsInput((prof.areas_of_interest || []).join(", "));
      }
    );
  }, []);

  const splitCsv = (val: string) =>
    val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const updated = await apiFetch("/api/profile", {
        method: "PUT",
        body: JSON.stringify({
          full_name: profile.full_name,
          department_id: profile.department_id,
          designation_id: profile.designation_id,
          employee_id: profile.employee_id,
          organization: profile.organization,
          experience_years: Number(profile.experience_years) || 0,
          educational_background: profile.educational_background,
          technical_skills: splitCsv(skillsInput),
          previous_training: splitCsv(trainingInput),
          completed_courses_text: splitCsv(coursesInput),
          certifications: splitCsv(certsInput),
          areas_of_interest: splitCsv(interestsInput),
        }),
      });
      setProfile(updated);
      setSavedMsg("Profile updated and competency framework synchronized.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      {!profile ? (
        <div className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : (
        <div className="space-y-6 max-w-4xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center">
                <UserCircle className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Professional Competency Profile</h1>
                <p className="text-xs text-[var(--text-secondary)]">
                  Keep your cadre, skills, and training history current for accurate gap mapping.
                </p>
              </div>
            </div>

            <div className="algox-card rounded-2xl px-4 py-3 min-w-[200px]">
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span>Profile Completion</span>
                <span className="text-blue-600">{profile.completion_percent}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${profile.completion_percent}%` }}
                />
              </div>
            </div>
          </div>

          {savedMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{savedMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="algox-card rounded-3xl p-6 sm:p-8 space-y-5 text-sm">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Employee ID (Demo-Safe)
                </label>
                <input
                  type="text"
                  value={profile.employee_id}
                  onChange={(e) => setProfile({ ...profile, employee_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Designation</label>
                <select
                  value={profile.designation_id || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, designation_id: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] outline-none focus:border-blue-600"
                >
                  {meta.designations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Department</label>
                <select
                  value={profile.department_id || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, department_id: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] outline-none focus:border-blue-600"
                >
                  {meta.departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Organization</label>
                <input
                  type="text"
                  value={profile.organization}
                  onChange={(e) => setProfile({ ...profile, organization: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Years of Experience</label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={60}
                  value={profile.experience_years}
                  onChange={(e) =>
                    setProfile({ ...profile, experience_years: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Educational Background</label>
              <input
                type="text"
                value={profile.educational_background}
                onChange={(e) =>
                  setProfile({ ...profile, educational_background: e.target.value })
                }
                placeholder="e.g. M.Sc. Statistics, University of Delhi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Technical Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="Python, R, SQL, Survey Sampling, SPSS"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Previous Training Programmes (comma-separated)
                </label>
                <input
                  type="text"
                  value={trainingInput}
                  onChange={(e) => setTrainingInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Completed Courses (comma-separated)
                </label>
                <input
                  type="text"
                  value={coursesInput}
                  onChange={(e) => setCoursesInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Certifications (comma-separated)
                </label>
                <input
                  type="text"
                  value={certsInput}
                  onChange={(e) => setCertsInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Areas of Interest (comma-separated)
                </label>
                <input
                  type="text"
                  value={interestsInput}
                  onChange={(e) => setInterestsInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-transparent outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? "Saving..." : "Save Professional Profile"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

