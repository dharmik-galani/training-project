"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

const SkillIntelligenceScene = dynamic(
  () =>
    import("@/components/three/SkillIntelligenceScene").then(
      (mod) => mod.SkillIntelligenceScene
    ),
  { ssr: false }
);

export default function RegisterPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleSlug, setRoleSlug] = useState("statistical_officer");
  const [departmentId, setDepartmentId] = useState<number | "">("");
  const [designationId, setDesignationId] = useState<number | "">("");
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch<{ departments: any[]; designations: any[] }>("/api/auth/meta")
      .then((res) => {
        setDepartments(res.departments || []);
        setDesignations(res.designations || []);
        if (res.departments?.[0]) setDepartmentId(res.departments[0].id);
        if (res.designations?.[1]) setDesignationId(res.designations[1].id);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await apiFetch<{ access_token: string; user: any }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role_slug: roleSlug,
          department_id: departmentId || null,
          designation_id: designationId || null,
        }),
      });
      setSession(res.access_token, res.user);
      router.push(res.user.role === "statistical_officer" ? "/profile" : "/admin");
    } catch (err: any) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f8fc] flex items-center justify-center py-8 px-4">
      <div className="max-w-5xl w-full grid lg:grid-cols-12 gap-7 items-stretch">
        {/* Left Light Corporate 3D Onboarding Panel */}
        <div className="lg:col-span-5 algox-executive-panel rounded-3xl p-7 text-[#0f233e] flex flex-col justify-between">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#16325b] to-[#1d4ed8] text-white flex items-center justify-center algox-bevel-badge">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-bold text-lg text-[#0f233e]">ALGOX</span>
            </Link>
            <h2 className="text-xl font-bold leading-snug">
              Onboard to India&apos;s Statistical Skill Intelligence Platform
            </h2>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Map your designation competencies, complete diagnostic assessments, and receive tailored iGOT Karmayogi &amp; NSSTA learning pathways.
            </p>
          </div>

          <div className="h-52 w-full rounded-2xl bg-gradient-to-br from-[#f8faff] via-[#eff4fc] to-[#e6eef9] border border-slate-200/80 overflow-hidden my-5">
            <SkillIntelligenceScene compact />
          </div>

          <div className="space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1d4ed8] shrink-0" />
              <span>Zero fabricated scores — assessments drive real metrics</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1d4ed8] shrink-0" />
              <span>Role-scoped access control and security audit trail</span>
            </div>
          </div>
        </div>

        {/* Right Registration Form */}
        <div className="lg:col-span-7 algox-card rounded-3xl p-7 sm:p-9">
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#1d4ed8]">
            Officer Onboarding
          </span>
          <h1 className="text-2xl font-bold text-[#0f233e] mt-1">Create Your ALGOX Account</h1>
          <p className="text-sm text-slate-600 mt-1 mb-6">
            Start your baseline skill assessment and adaptive learning pathway.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Priya Nair"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#1d4ed8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya.nair@example.org"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#1d4ed8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#1d4ed8]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={roleSlug}
                  onChange={(e) => setRoleSlug(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white outline-none focus:border-[#1d4ed8]"
                >
                  <option value="statistical_officer">Statistical Officer</option>
                  <option value="department_admin">Department Administrator</option>
                  <option value="training_admin">Training Administrator</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Designation</label>
                <select
                  value={designationId}
                  onChange={(e) => setDesignationId(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white outline-none focus:border-[#1d4ed8]"
                >
                  {designations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department / Division</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white outline-none focus:border-[#1d4ed8]"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#16325b] text-white font-semibold hover:bg-[#1e4278] shadow-sm transition inline-flex items-center justify-center gap-2"
            >
              <span>{submitting ? "Creating Account..." : "Create Account & Continue"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="text-xs text-center text-slate-600 mt-5">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-[#1d4ed8] hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
