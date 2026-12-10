"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

const SkillIntelligenceScene = dynamic(
  () =>
    import("@/components/three/SkillIntelligenceScene").then(
      (mod) => mod.SkillIntelligenceScene
    ),
  { ssr: false }
);

interface DemoAccount {
  email: string;
  full_name: string;
  role: string;
  role_name: string;
  designation: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { user, setSession } = useAuth();
  const [email, setEmail] = useState("officer@algox.demo");
  const [password, setPassword] = useState("AlgoX@2026");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetMsg, setResetMsg] = useState("");

  useEffect(() => {
    if (user) {
      router.replace(user.role === "statistical_officer" ? "/dashboard" : "/admin");
    }
  }, [user, router]);

  useEffect(() => {
    apiFetch<{ demo_accounts: DemoAccount[] }>("/api/auth/meta")
      .then((res) => setDemoAccounts(res.demo_accounts || []))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await apiFetch<{ access_token: string; user: any }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setSession(res.access_token, res.user);
      router.push(res.user.role === "statistical_officer" ? "/dashboard" : "/admin");
    } catch (err: any) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSSO = async (demoEmail: string) => {
    setError("");
    setSubmitting(true);
    try {
      const res = await apiFetch<{ access_token: string; user: any }>("/api/auth/igot-sso-mock", {
        method: "POST",
        body: JSON.stringify({ demo_email: demoEmail }),
      });
      setSession(res.access_token, res.user);
      router.push(res.user.role === "statistical_officer" ? "/dashboard" : "/admin");
    } catch (err: any) {
      setError(err.message || "Demo SSO failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const requestResetToken = async () => {
    setResetMsg("");
    try {
      const res = await apiFetch<{ message: string; demo_reset_token?: string }>(
        "/api/auth/forgot-password",
        { method: "POST", body: JSON.stringify({ email: resetEmail }) }
      );
      if (res.demo_reset_token) {
        setResetToken(res.demo_reset_token);
      }
      setResetMsg(res.message);
    } catch (err: any) {
      setResetMsg(err.message);
    }
  };

  const confirmResetPassword = async () => {
    setResetMsg("");
    try {
      const res = await apiFetch<{ message: string }>("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token: resetToken, new_password: newPassword }),
      });
      setResetMsg(res.message);
    } catch (err: any) {
      setResetMsg(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f2f5fa] flex flex-col justify-center py-8 px-4">
      <div className="max-w-6xl w-full mx-auto grid lg:grid-cols-12 gap-7 items-stretch">
        {/* Left Executive 3D Portal & Demo Role Selector */}
        <div className="lg:col-span-6 space-y-5 flex flex-col">
          <div className="algox-executive-panel rounded-3xl p-6 text-white relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 text-white flex items-center justify-center algox-bevel-badge">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-lg text-white">ALGOX</span>
                  <span className="ml-2 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-cyan-300">
                    Enterprise Portal
                  </span>
                </div>
              </Link>
              <span className="text-[11px] font-semibold text-slate-300">SIH 2026 • PS 26101</span>
            </div>

            <div className="h-44 w-full rounded-2xl bg-[#050f1e]/80 border border-blue-400/15 overflow-hidden mb-4">
              <SkillIntelligenceScene compact />
            </div>

            <h2 className="text-lg font-bold text-white">
              Workforce Skill Intelligence &amp; Adaptive Learning
            </h2>
            <div className="grid grid-cols-2 gap-2.5 mt-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                4-Tier RBAC Governance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                RAG Grounded AI Mentor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                Explainable Gap Scoring
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                iGOT Sandbox SSO Adapter
              </span>
            </div>
          </div>

          <div className="algox-card rounded-3xl p-6 flex-1">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-3 mb-4">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11px] text-amber-900 leading-relaxed">
                <strong>Demo Notice:</strong> Seeded <strong>demonstration accounts</strong>{" "}
                (password: <code>AlgoX@2026</code>). Mock iGOT SSO does not represent live
                government authentication.
              </div>
            </div>

            <h2 className="font-bold text-sm text-[#091e3a] mb-1">
              One-Click Demo Role Access
            </h2>
            <p className="text-xs text-slate-500 mb-3">
              Evaluate every RBAC perspective for SIH 2026 judges.
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => handleDemoSSO(acc.email)}
                  className="w-full text-left p-3 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-[#091e3a]">{acc.full_name}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Demo • {acc.role_name}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {acc.email} • {acc.designation}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-blue-600 shrink-0">Sign in →</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="lg:col-span-6 algox-card rounded-3xl p-7 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <span className="text-[11px] font-bold uppercase tracking-widest text-blue-700">
              Authorized Access
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#091e3a] mt-1">
              Sign in to ALGOX
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Access your competency profile, adaptive pathways, and AI Mentor.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Official / Demo Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">Password</label>
                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0d2344] to-blue-600 text-white font-semibold text-sm hover:brightness-110 shadow-md shadow-blue-900/15 transition disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <span>{submitting ? "Signing in..." : "Sign In to Workspace"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            <span>OR SANDBOX ADAPTER</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleDemoSSO("officer@algox.demo")}
            className="w-full py-2.5 rounded-xl border border-blue-200 bg-blue-50/70 text-blue-800 text-sm font-semibold hover:bg-blue-100 transition inline-flex items-center justify-center gap-2"
          >
            <KeyRound className="w-4 h-4" />
            <span>Continue with iGOT Karmayogi SSO (Mock Sandbox)</span>
          </button>

          <p className="text-xs text-center text-slate-600 mt-6">
            New officer or administrator?{" "}
            <Link href="/register" className="font-semibold text-blue-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>

      {/* Password Reset Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="algox-card rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">Reset Password (Demo)</h3>
              <button
                onClick={() => setShowResetModal(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <input
                type="email"
                placeholder="Enter your account email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
              />
              <button
                type="button"
                onClick={requestResetToken}
                className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Generate Demo Reset Token
              </button>
              <input
                type="text"
                placeholder="Reset token"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
              />
              <input
                type="password"
                placeholder="New password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
              />
              <button
                type="button"
                onClick={confirmResetPassword}
                className="w-full py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Confirm Password Reset
              </button>
              {resetMsg && <p className="text-xs text-blue-700 bg-blue-50 p-2.5 rounded-xl">{resetMsg}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
