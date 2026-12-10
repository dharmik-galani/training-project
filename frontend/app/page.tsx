"use client";

import React, { useState } from "react";
import Link from "next/link";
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
    <div className="min-h-screen bg-[#f4f7fb] text-[#0f2942] flex flex-col">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-[#0f2942]">ALGOX</span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                SIH 2026 • PS 26101
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#home" className="hover:text-blue-600 transition">Home</a>
            <a href="#features" className="hover:text-blue-600 transition">Features</a>
            <a href="#how-it-works" className="hover:text-blue-600 transition">How It Works</a>
            <a href="#about" className="hover:text-blue-600 transition">About</a>
            <a href="#contact" className="hover:text-blue-600 transition">Contact</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-semibold text-[#0f2942] hover:text-blue-600 transition"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-sm transition inline-flex items-center gap-1.5"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="absolute inset-0 bg-gradient-to-b from-blue-50/80 via-[#f4f7fb] to-[#f4f7fb] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-blue-200 shadow-sm text-xs font-semibold text-blue-700">
              <BrainCircuit className="w-4 h-4 text-purple-600" />
              <span>AI-Powered Skill Intelligence for India&apos;s Official Statistical System</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0f2942] leading-[1.12]">
              Transforming India&apos;s Statistical Workforce Through AI.
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
              Identify competency gaps. Discover personalized learning pathways across iGOT Karmayogi and NSSTA. Build a future-ready statistical workforce.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/login"
                className="px-6 py-3.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 shadow-md shadow-blue-600/20 transition inline-flex items-center gap-2"
              >
                <span>Explore Platform</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/register"
                className="px-6 py-3.5 rounded-xl bg-white text-[#0f2942] font-semibold text-sm border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition"
              >
                Get Started
              </Link>
            </div>

            <div className="pt-3 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Explainable Gap Scoring
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Grounded RAG AI Mentor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                Human-Reviewed AI Quizzes
              </span>
            </div>
          </motion.div>

          {/* Hero Visual: Live Skill Intelligence Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-900/5 p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    Skill Gap Overview (Illustrative Demo)
                  </div>
                  <div className="font-bold text-base text-[#0f2942] mt-0.5">
                    Statistical Officer — Current vs Required Levels
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold">
                  AI Engine
                </span>
              </div>

              <div className="space-y-3.5">
                {[
                  { name: "1. Statistical Competencies", cur: 56, req: 85, gap: 29, level: "High", color: "bg-orange-500", badge: "bg-red-50 text-red-700" },
                  { name: "2. Technical Competencies (Python/SQL)", cur: 48, req: 80, gap: 32, level: "High", color: "bg-orange-500", badge: "bg-red-50 text-red-700" },
                  { name: "3. Digital Governance & Privacy", cur: 62, req: 75, gap: 13, level: "Medium", color: "bg-amber-500", badge: "bg-amber-50 text-amber-700" },
                  { name: "4. Behavioural & Managerial", cur: 70, req: 80, gap: 10, level: "Low", color: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700" },
                ].map((row) => (
                  <div key={row.name} className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center justify-between text-xs font-semibold mb-2">
                      <span>{row.name}</span>
                      <span className={`px-2 py-0.5 rounded-full ${row.badge}`}>
                        Gap: {row.gap}% ({row.level})
                      </span>
                    </div>
                    <div className="relative h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-blue-600 rounded-full"
                        style={{ width: `${row.cur}%` }}
                      />
                      <div
                        className="absolute inset-y-0 border-r-2 border-slate-800"
                        style={{ left: `${row.req}%` }}
                        title={`Required: ${row.req}%`}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
                      <span>Current: {row.cur}%</span>
                      <span>Target: {row.req}%</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-white flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-blue-100">Adaptive Pathway Ready</div>
                  <div className="text-sm font-semibold">4-Week iGOT + NSSTA Bridging Plan</div>
                </div>
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-xl bg-white text-blue-700 text-xs font-bold hover:bg-blue-50 shrink-0"
                >
                  Try Live Demo
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-16 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
              Problems Overview
            </span>
            <h2 className="text-3xl font-bold mt-2">
              Why Traditional Training Falls Short
            </h2>
            <p className="text-slate-600 mt-2 text-sm">
              Statistical officers need targeted upskilling rather than generic course catalogs.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: "Unidentified Competency Gaps",
                desc: "Officials often lack clear, evidence-based visibility between current proficiency and role requirements.",
                icon: Search,
                tone: "bg-orange-50 text-orange-600",
              },
              {
                title: "Difficulty Finding Courses",
                desc: "iGOT Karmayogi and NSSTA host vast programmes, making it difficult to pinpoint the right module.",
                icon: BookOpen,
                tone: "bg-blue-50 text-blue-600",
              },
              {
                title: "Manual Assessment Generation",
                desc: "Creating quizzes and scenario MCQs manually from manuals, slides, and videos is slow and inconsistent.",
                icon: FileText,
                tone: "bg-emerald-50 text-emerald-600",
              },
              {
                title: "Lack of Workforce Intelligence",
                desc: "Administrators lack division-wide heatmaps to forecast emerging AI, GIS, and data governance needs.",
                icon: BarChart3,
                tone: "bg-purple-50 text-purple-600",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-slate-200 p-6 bg-[#f9fbff]">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${item.tone}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Solution & Features Section */}
      <section id="features" className="py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Solution Overview
            </span>
            <h2 className="text-3xl font-bold mt-2">
              Core Intelligence Modules of ALGOX
            </h2>
            <p className="text-slate-600 mt-2 text-sm">
              ALGOX does not simply recommend courses — it identifies gaps, builds pathways, verifies mastery, and forecasts future readiness.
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
                title: "Personalized Learning Recommendation Engine",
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
                <div key={sol.title} className="bg-white rounded-2xl border border-slate-200 p-7 shadow-sm hover:shadow-md transition">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-700">
                      {sol.badge}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold mb-2">{sol.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{sol.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-600">
              Adaptive Learning Lifecycle
            </span>
            <h2 className="text-3xl font-bold mt-2">How ALGOX Works</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-4">
            {WORKFLOW_STEPS.map((st) => {
              const Icon = st.icon;
              return (
                <div key={st.step} className="rounded-2xl border border-slate-200 p-4 bg-[#f8fbff] flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-blue-600">{st.step}</span>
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

      {/* Benefits & About Section */}
      <section id="about" className="py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Impact & Benefits
              </span>
              <h2 className="text-3xl font-bold mt-2">Built for Every Stakeholder</h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  title: "Government Officials",
                  points: ["Personalized learning path", "Targeted upskilling", "Instant self-assessment"],
                  icon: Users,
                  border: "border-t-blue-600",
                },
                {
                  title: "MoSPI & NSSTA",
                  points: ["Workforce gap visibility", "Higher iGOT course utilization", "Predictive training plans"],
                  icon: Building2,
                  border: "border-t-emerald-600",
                },
                {
                  title: "Statistical System",
                  points: ["Workforce ready in AI & GIS", "Stronger survey data quality", "Scalable across cadres"],
                  icon: TrendingUp,
                  border: "border-t-orange-500",
                },
                {
                  title: "Digital Governance",
                  points: ["Aligns with Mission Karmayogi", "Automates quiz authoring", "RBAC & audit accountability"],
                  icon: ShieldCheck,
                  border: "border-t-purple-600",
                },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <div key={b.title} className={`bg-white rounded-2xl border border-slate-200 border-t-4 ${b.border} p-6 shadow-sm`}>
                    <Icon className="w-6 h-6 text-[#0f2942] mb-3" />
                    <h3 className="font-bold text-base mb-3">{b.title}</h3>
                    <ul className="space-y-2 text-xs text-slate-600">
                      {b.points.map((pt) => (
                        <li key={pt} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Technology Stack */}
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Enterprise Architecture
                </span>
                <h3 className="text-2xl font-bold mt-1">Cloud & NIC-Ready Technology Stack</h3>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Modular services • Strict RAG grounding • Dockerized deployment
              </span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              {[
                { label: "Frontend", value: "Next.js App Router, React, TypeScript, Tailwind CSS, Recharts", icon: Layers },
                { label: "Backend & APIs", value: "Python, FastAPI, Pydantic Validation, RESTful RBAC", icon: Cpu },
                { label: "AI & RAG Engine", value: "Configurable LLM (OpenAI/Groq/Local), Vector Search, Grounded MCQ Gen", icon: BrainCircuit },
                { label: "Database & Security", value: "PostgreSQL + pgvector, Redis, JWT, Audit Logs, iGOT SSO Adapter", icon: Database },
              ].map((tech) => {
                const Icon = tech.icon;
                return (
                  <div key={tech.label} className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <Icon className="w-5 h-5 text-blue-600 mb-2" />
                    <div className="font-bold text-[#0f2942]">{tech.label}</div>
                    <div className="text-xs text-slate-600 mt-1">{tech.value}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer id="contact" className="bg-[#0f2942] text-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid md:grid-cols-3 gap-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-cyan-400" />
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
                  NSSTA & TPAC Framework (nssta.gov.in)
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
                  placeholder="Your email address"
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-400 outline-none focus:border-cyan-400"
                />
                <input
                  type="text"
                  required
                  placeholder="Message or feedback"
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-400 outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 text-[#0f2942] font-bold text-xs hover:bg-cyan-400 transition"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
