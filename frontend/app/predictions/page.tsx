"use client";

import React, { useEffect, useState } from "react";
import { Info, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";

export default function FuturePredictionsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch("/api/predictions").then(setData);
  }, []);

  return (
    <AppShell>
      {!data ? (
        <div className="h-64 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-600">
              AI-Assisted Horizon Scanning
            </span>
            <h1 className="text-2xl font-bold mt-1">Future Skill Predictions</h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Projected emerging capabilities for {data.officer_designation} ({data.department_code})
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>{data.disclaimer}</span>
          </div>

          <div className="algox-card rounded-2xl p-6">
            <h2 className="font-bold text-base mb-4">
              Estimated Future Demand vs Current Officer Readiness
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.predictions.map((p: any) => ({
                    name: p.skill_name.split(" ").slice(0, 3).join(" "),
                    Demand: p.estimated_demand_score,
                    Readiness: p.estimated_readiness_score,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Demand" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Readiness" fill="#7c3aed" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {data.predictions.map((p: any) => (
              <div key={p.id} className="algox-card rounded-2xl p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700">
                    {p.category} • {p.horizon_months}M Horizon
                  </span>
                  <span className="text-xs font-bold text-purple-600">
                    Estimate: {p.estimated_demand_score}% Demand
                  </span>
                </div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-cyan-600" />
                  <span>{p.skill_name}</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">{p.description}</p>
                <div className="p-3 rounded-xl bg-[var(--bg-subtle)] text-[11px] text-[var(--text-secondary)]">
                  <strong>Evidence & Rationale:</strong> {p.evidence_notes}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}

