"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { motion, AnimatePresence } from "motion/react";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/Button";

type Metrics = {
  date: string;
  restingHeartRate?: number;
  hrv?: number;
  spo2?: number;
  sleepScore?: number;
  sleepMinutes?: number;
  steps?: number;
  activeMinutes?: number;
  aiSummary?: string;
  aiTip?: string;
};

export function AIInsightCard({ userId, today }: { userId: string; today: Metrics }) {
  const settings = useQuery(api.settings.get, { userId });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ aiSummary: string; aiTip: string } | null>(
    today.aiSummary ? { aiSummary: today.aiSummary, aiTip: today.aiTip ?? "" } : null
  );

  if (!settings?.aiInsightsEnabled) return null;

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: today.date,
          metrics: {
            restingHeartRate: today.restingHeartRate,
            hrv: today.hrv,
            spo2: today.spo2,
            sleepScore: today.sleepScore,
            sleepMinutes: today.sleepMinutes,
            steps: today.steps,
            activeMinutes: today.activeMinutes,
          },
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      setResult(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate insight");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="panel rounded-lg p-5">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles size={14} style={{ color: "var(--sage)" }} />
        <p className="text-sm font-medium text-[var(--ink)]">AI insight</p>
      </div>

      {!result && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-[var(--muted)]">Generate a reading on today's data.</p>
          <Button onClick={generate} disabled={loading}>
            {loading ? "Thinking…" : "Generate"}
          </Button>
        </div>
      )}

      {error && <p className="text-sm text-[var(--coral)]">{error}</p>}

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="flex flex-col gap-3 overflow-hidden"
          >
            <div className="panel-raised rounded-lg p-3">
              <p className="text-xs tracking-wide text-[var(--muted)] uppercase">Summary</p>
              <p className="mt-1 text-sm text-[var(--ink)]">{result.aiSummary}</p>
            </div>
            {result.aiTip && (
              <div className="panel-raised rounded-lg p-3">
                <p className="text-xs tracking-wide text-[var(--muted)] uppercase">Tip</p>
                <p className="mt-1 text-sm text-[var(--ink)]">{result.aiTip}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
