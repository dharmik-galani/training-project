"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  FileText,
  Globe,
  Layers,
  Lock,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { TiltCard3D } from "@/components/ui/TiltCard3D";
import { MobileQrButton } from "@/components/ui/MobileQrModal";

const SkillIntelligenceScene = dynamic(
  () =>
    import("@/components/three/SkillIntelligenceScene").then(
      (mod) => mod.SkillIntelligenceScene
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-24 h-24 rounded-full border-2 border-cyan-400/30 border-t-cyan-400 animate-spin" />
      </div>
    ),
  }
);

const WORKFLOW_STEPS = [
  { step: "01", title: "SSO Login", desc: "Secure RBAC login with iGOT Karmayogi SSO adapter.", icon: Lock },
  { step: "02", title: "Profile Creation", desc: "Capture designation, department, experience & prior training.", icon: UserCheck },
  { step: "03", title: "Skill Assessment", desc: "Interactive MCQs & scenario tests evaluate real proficiency.", icon: Award },
  { step: "04", title: "Gap Identification", desc: "Compare current vs required levels with transparent scoring.", icon: Target },
  { step: "05", title: "Personalized Learning", desc: "Curated iGOT Karmayogi & NSSTA TPAC pathways.", icon: Compass },
  { step: "06", title: "AI Assessment", desc: "Generate quizzes from PDF, PPTX, DOCX & video materials.", icon: FileText },
  { step: "07", title: "Re-evaluation", desc: "Measure post-learning improvement & gap closure.", icon: RefreshCw },
];

export default function LandingPage() {
  const [contactSent, setContactSent] = useState(false);

  return (
    <div className="min-h-screen bg-[#f2f5fa] text-[#091e3a] flex flex-col">
      {/* Executive Corporate Header */}
      <header className="sticky top-0 z-40 bg-[#071426]/92 backdrop-blur-xl border-b border-white/10 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-500 flex items-center justify-center text-white algox-bevel-badge">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-lg tracking-tight text-white">ALGOX</span>
              <span className="hidden sm:inline-block text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/15 text-cyan-300 border border-cyan-400/30">
                SIH 2026 • PS 26101
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <a href="#home" className="hover:text-cyan-300 transition">Home</a>
            <a href="#features" className="hover:text-cyan-300 transition">Capabilities</a>
            <a href="#how-it-works" className="hover:text-cyan-300 transition">Architecture</a>
            <a href="#about" className="hover:text-cyan-300 transition">Stakeholders</a>
            <a href="#contact" className="hover:text-cyan-300 transition">Contact</a>
          </nav>

          <div className="flex items-center gap-3">
            <MobileQrButton />
            <Link
              href="/login"
              className="px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white transition"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:brightness-110 shadow-lg shadow-blue-600/25 transition inline-flex items-center gap-1.5"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Executive 3D Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden bg-[#071426] text-white pt-12 pb-20 lg:pt-16 lg:pb-24 border-b border-slate-800"
      >
        <div className="absolute inset-0 algox-grid-pattern opacity-60 pointer-events-none" />
        <div
          className="absolute -top-32 right-0 w-[620px] h-[620px] rounded-full pointer-events-none opacity-35"
          style={{
            background:
              "radial-gradient(circle, rgba(37,99,235,0.45) 0%, rgba(14,165,233,0.16) 45%, transparent 72%)",
          }}
        />
        <div
          className="absolute -bottom-40 -left-24 w-[480px] h-[480px] rounded-full pointer-events-none opacity-25"
          style={{
            background:
              "radial-gradient(circle, rgba(79,70,229,0.45) 0%, transparent 70%)",
          }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-cyan-400/25 backdrop-blur-md text-[11px] font-semibold tracking-wide text-cyan-200">
              <BrainCircuit className="w-4 h-4 text-cyan-400" />
              <span>ENTERPRISE SKILL INTELLIGENCE • INDIA&apos;S STATISTICAL SYSTEM</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
              Transforming India&apos;s Statistical Workforce{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-indigo-300 bg-clip-text text-transparent">
                Through AI.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Identify competency gaps with deterministic precision, curate personalized iGOT Karmayogi &amp; NSSTA pathways, and validate workforce readiness with source-grounded AI assessments.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href="/login"
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold text-sm hover:brightness-110 shadow-xl shadow-blue-600/30 transition inline-flex items-center gap-2"
              >
                <span>Explore Live Platform</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/register"
                className="px-6 py-3.5 rounded-xl bg-white/8 text-white font-semibold text-sm border border-white/15 hover:bg-white/15 backdrop-blur-md transition"
              >
                Create Officer Account
              </Link>
            </div>

            {/* Corporate Metric Strip */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10">
              {[
                { val: "4 Pillars", lbl: "Competency Matrix" },
                { val: "7 Stages", lbl: "Adaptive Lifecycle" },
                { val: "100%", lbl: "Explainable Scoring" },
              ].map((stat) => (
                <div
                  key={stat.lbl}
                  className="rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5"
                >
                  <div className="text-base sm:text-lg font-bold text-white">{stat.val}</div>
                  <div className="text-[11px] text-slate-400">{stat.lbl}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* 3D Interactive WebGL Skill Intelligence Telemetry Console */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="algox-executive-panel rounded-3xl p-5 sm:p-6 space-y-4 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                    3D Competency Network • Illustrative Telemetry
                  </div>
                  <div className="font-semibold text-sm sm:text-base text-white mt-0.5">
                    Statistical Officer Skill Intelligence Core
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold">
                  Interactive 3D
                </span>
              </div>

              {/* Three.js Canvas */}
              <div className="relative h-64 sm:h-72 w-full rounded-2xl bg-[#050f1e]/80 border border-blue-400/15 overflow-hidden">
                <SkillIntelligenceScene />
                <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 border border-white/10 text-[10px] font-semibold text-cyan-300 backdrop-blur-md">
                    Move cursor to inspect 3D competency graph
                  </span>
                </div>
                <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 border border-white/10 text-[10px] font-medium text-slate-300 backdrop-blur-md">
                    RAG + Gap Engine Active
                  </span>
                </div>
              </div>

              {/* Layered 3D Telemetry Bars */}
              <div className="grid sm:grid-cols-2 gap-2.5">
                {[
                  { name: "Statistical Methods", cur: 56, req: 85, gap: 29, tone: "text-amber-300" },
                  { name: "Python & Survey SQL", cur: 48, req: 80, gap: 32, tone: "text-orange-300" },
                  { name: "Digital Governance", cur: 62, req: 75, gap: 13, tone: "text-cyan-300" },
                  { name: "Cadre Leadership", cur: 70, req: 80, gap: 10, tone: "text-emerald-300" },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="p-3 rounded-xl bg-white/[0.04] border border-white/10"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
                      <span className="text-slate-200 truncate pr-2">{row.name}</span>
                      <span className={`${row.tone} shrink-0`}>Gap {row.gap}%</span>
                    </div>
                    <div className="relative h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                        style={{ width: `${row.cur}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                      <span>Current {row.cur}%</span>
                      <span>Target {row.req}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Institutional Alignment Strip */}
      <div className="bg-white border-b border-slate-200/80 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs font-semibold text-slate-500">
          <span className="uppercase tracking-wider text-slate-400">Enterprise Alignment</span>
          <div className="flex flex-wrap items-center gap-6">
            <span className="inline-flex items-center gap-1.5 text-[#091e3a]">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              iGOT Karmayogi Adapter Ready
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#091e3a]">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              NSSTA &amp; TPAC Course Mapping
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#091e3a]">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              Role-Based Access &amp; Audit Logs
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#091e3a]">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              Human-Reviewed AI Assessments
            </span>
          </div>
        </div>
      </div>

      {/* Problem Overview */}
      <section className="py-16 bg-white border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-700">
              Diagnostic Challenge
            </span>
            <h2 className="text-3xl font-bold mt-2 tracking-tight">
              Why Traditional Workforce Training Falls Short
            </h2>
            <p className="text-slate-600 mt-2 text-sm">
              Statistical cadres require role-calibrated upskilling and measurable gap closure rather than static course catalogs.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: "Unidentified Competency Gaps",
                desc: "Officials often lack clear, evidence-based visibility between current proficiency and role requirements.",
                icon: Search,
                tone: "bg-orange-50 text-orange-600 border-orange-200",
              },
              {
                title: "Fragmented Course Discovery",
                desc: "iGOT Karmayogi and NSSTA host vast programmes, making it difficult to pinpoint the right module.",
                icon: BookOpen,
                tone: "bg-blue-50 text-blue-600 border-blue-200",
              },
              {
                title: "Manual Assessment Authoring",
                desc: "Creating quizzes and scenario MCQs manually from manuals, slides, and videos is slow and inconsistent.",
                icon: FileText,
                tone: "bg-emerald-50 text-emerald-600 border-emerald-200",
              },
              {
                title: "Limited Cadre Forecasting",
                desc: "Administrators lack division-wide heatmaps to forecast emerging AI, GIS, and data governance needs.",
                icon: BarChart3,
                tone: "bg-indigo-50 text-indigo-600 border-indigo-200",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <TiltCard3D
                  key={item.title}
                  className="algox-card algox-card-hover rounded-2xl p-6 bg-white"
                >
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${item.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </TiltCard3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* Solution & Capabilities */}
      <section id="features" className="py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-700">
              Platform Capabilities
            </span>
            <h2 className="text-3xl font-bold mt-2 tracking-tight">
              Core Intelligence Modules of ALGOX
            </h2>
            <p className="text-slate-600 mt-2 text-sm">
              ALGOX identifies competency gaps, builds adaptive pathways, verifies mastery, and forecasts future readiness.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                title: "AI Skill Gap Engine",
                desc: "Maps designation requirements against actual assessment outcomes with deterministic, explainable gap scoring and heatmaps.",
                icon: Target,
                badge: "Deterministic Scoring",
              },
              {
                title: "Adaptive Pathway Recommender",
                desc: "Generates week-by-week pathways combining iGOT Karmayogi, NSSTA, and TPAC courses prioritized by gap severity.",
                icon: Compass,
                badge: "iGOT + NSSTA + TPAC",
              },
              {
                title: "Automated Assessment Generator",
                desc: "Upload PDF, PPTX, DOCX, TXT, or training videos to generate grounded MCQs, scenario questions, and quizzes with mandatory human review.",
                icon: Sparkles,
                badge: "Source-Grounded AI",
              },
              {
                title: "24×7 RAG AI Mentor",
                desc: "Assists officers with Python, R, SQL, sampling methods, and study guidance grounded in approved institutional documents.",
                icon: Bot,
                badge: "RAG Grounded",
              },
            ].map((sol) => {
              const Icon = sol.icon;
              return (
                <TiltCard3D
                  key={sol.title}
                  className="algox-card algox-card-hover rounded-2xl p-7 bg-white"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0d2344] to-blue-600 text-white flex items-center justify-center algox-bevel-badge">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80">
                      {sol.badge}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold mb-2">{sol.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{sol.desc}</p>
                </TiltCard3D>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7-Stage Workflow Architecture */}
      <section id="how-it-works" className="py-16 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-700">
              End-to-End Lifecycle
            </span>
            <h2 className="text-3xl font-bold mt-2 tracking-tight">How ALGOX Operates</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-4">
            {WORKFLOW_STEPS.map((st) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.step}
                  className="algox-card algox-card-hover rounded-2xl p-4 bg-[#f8faff] flex flex-col"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-md bg-blue-600 text-white">
                      {st.step}
                    </span>
                    <Icon className="w-4 h-4 text-slate-500" />
                  </div>
                  <h3 className="font-bold text-sm mb-1">{st.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{st.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Stakeholders & Enterprise Architecture */}
      <section id="about" className="py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                Institutional Value
              </span>
              <h2 className="text-3xl font-bold mt-2 tracking-tight">Built for Every Stakeholder</h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  title: "Statistical Officers",
                  points: ["Personalized learning path", "Targeted upskilling", "Instant self-assessment"],
                  icon: Users,
                  border: "border-t-blue-600",
                },
                {
                  title: "MoSPI & NSSTA",
                  points: ["Workforce gap visibility", "Higher iGOT utilization", "Predictive training plans"],
                  icon: Building2,
                  border: "border-t-emerald-600",
                },
                {
                  title: "Statistical Cadres",
                  points: ["Readiness in AI & GIS", "Stronger survey data quality", "Scalable across divisions"],
                  icon: TrendingUp,
                  border: "border-t-amber-500",
                },
                {
                  title: "Digital Governance",
                  points: ["Mission Karmayogi aligned", "Automated quiz authoring", "RBAC & audit accountability"],
                  icon: ShieldCheck,
                  border: "border-t-indigo-600",
                },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <TiltCard3D
                    key={b.title}
                    className={`algox-card algox-card-hover bg-white rounded-2xl border-t-4 ${b.border} p-6`}
                  >
                    <Icon className="w-6 h-6 text-[#091e3a] mb-3" />
                    <h3 className="font-bold text-base mb-3">{b.title}</h3>
                    <ul className="space-y-2 text-xs text-slate-600">
                      {b.points.map((pt) => (
                        <li key={pt} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </TiltCard3D>
                );
              })}
            </div>
          </div>

          <div className="algox-executive-panel rounded-3xl p-8 text-white">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-cyan-300">
                  Enterprise Architecture
                </span>
                <h3 className="text-2xl font-bold mt-1">Cloud &amp; Sovereign-Infrastructure Ready</h3>
              </div>
              <span className="text-xs font-medium text-slate-300">
                Modular microservices • Strict RAG grounding • Dockerized deployment
              </span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              {[
                { label: "Frontend", value: "Next.js App Router, React, Three.js WebGL, Tailwind CSS, Recharts", icon: Layers },
                { label: "Backend & APIs", value: "Python, FastAPI, Pydantic Validation, RESTful RBAC", icon: Cpu },
                { label: "AI & RAG Engine", value: "Configurable LLM (OpenAI/Groq/Local), Vector Search, Grounded MCQ Gen", icon: BrainCircuit },
                { label: "Database & Security", value: "PostgreSQL + pgvector, Redis, JWT, Audit Logs, iGOT SSO Adapter", icon: Database },
              ].map((tech) => {
                const Icon = tech.icon;
                return (
                  <div
                    key={tech.label}
                    className="p-4 rounded-2xl bg-white/[0.05] border border-white/10"
                  >
                    <Icon className="w-5 h-5 text-cyan-300 mb-2" />
                    <div className="font-bold text-white">{tech.label}</div>
                    <div className="text-xs text-slate-300 mt-1">{tech.value}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Executive Footer */}
      <footer id="contact" className="bg-[#071426] text-slate-200 mt-auto border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-bold text-lg text-white">ALGOX</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Smart India Hackathon 2026 Prototype — Problem Statement ID: 26101 (Theme: Smart Education, Team: AlgoX).
            </p>
            <p className="text-[11px] text-slate-400">
              Disclaimer: Independent hackathon prototype. Not an official government portal and does not claim official MoSPI, NSSTA, or iGOT Karmayogi endorsement.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm text-white mb-3">Institutional References</h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <a href="https://igotkarmayogi.gov.in" target="_blank" rel="noreferrer" className="hover:underline">
                  iGOT Karmayogi (igotkarmayogi.gov.in)
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <a href="https://mospi.gov.in" target="_blank" rel="noreferrer" className="hover:underline">
                  MoSPI Guidelines (mospi.gov.in)
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <a href="https://nssta.gov.in" target="_blank" rel="noreferrer" className="hover:underline">
                  NSSTA &amp; TPAC Framework (nssta.gov.in)
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm text-white mb-3">Contact Team AlgoX</h4>
            {contactSent ? (
              <div className="p-3 rounded-xl bg-emerald-900/50 border border-emerald-700 text-xs text-emerald-200">
                Thank you! Your inquiry has been logged for the SIH 2026 demonstration team.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="space-y-2.5"
              >
                <input
                  type="email"
                  required
                  placeholder="Your official or institutional email"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-400 outline-none focus:border-cyan-400"
                />
                <input
                  type="text"
                  required
                  placeholder="Message or feedback"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-400 outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold text-xs hover:brightness-110 transition"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Send Inquiry</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
