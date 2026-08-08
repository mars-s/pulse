"use client";

import { Heart, Wind, Footprints, Flame, Coffee, Briefcase, Timer } from "lucide-react";
import { SpotlightCard } from "@/components/SpotlightCard";
import { MetricRow } from "@/components/MetricRow";
import { AIInsightCard } from "@/components/AIInsightCard";
import { computeRecommendations } from "@/lib/recommendations";
import { baselineAverage, compareLine, stateWord } from "@/lib/insights";
import { SleepHypnogram } from "@/components/charts/SleepHypnogram";
import { SeriesChart } from "@/components/charts/SeriesChart";
import { StepsBar } from "@/components/charts/StepsBar";
import { TrendChart } from "@/components/charts/TrendChart";

type Sample = { t: string; v: number };
type SleepStage = { type: string; startTime: string; endTime: string };
type HourlyCount = { hour: number; count: number };

type Day = {
  date: string;
  restingHeartRate?: number;
  hrv?: number;
  spo2?: number;
  sleepScore?: number;
  sleepMinutes?: number;
  steps?: number;
  activeMinutes?: number;
  hrvSeries?: Sample[];
  spo2Series?: Sample[];
  sleepStages?: SleepStage[];
  stepsHourly?: HourlyCount[];
  aiSummary?: string;
  aiTip?: string;
};

export function DashboardView({
  today,
  history,
  actions,
  userId,
}: {
  today: Day;
  history?: Day[];
  actions?: React.ReactNode;
  userId?: string;
}) {
  const rec = computeRecommendations(today);
  const priorDays = (history ?? []).filter((d) => d.date !== today.date);

  const hrvBaseline = baselineAverage(priorDays.map((d) => d.hrv));
  const rhrBaseline = baselineAverage(priorDays.map((d) => d.restingHeartRate));
  const sleepBaseline = baselineAverage(priorDays.map((d) => d.sleepScore));

  const trendDays = (history ?? [today]).map((d) => ({
    date: d.date.slice(5),
    readiness: computeRecommendations(d).readiness,
    sleepScore: d.sleepScore,
    hrv: d.hrv,
    restingHeartRate: d.restingHeartRate,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <p className="text-[var(--muted)]">{rec.summary}</p>
        {actions}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SpotlightCard
          id="readiness"
          value={rec.readiness}
          label="Readiness"
          state={stateWord(rec.readiness)}
          description={compareLine("HRV", today.hrv, hrvBaseline)}
          image="/atmos/readiness.webp"
          expandedContent={<TrendChart days={trendDays} />}
        />
        <SpotlightCard
          id="sleep"
          value={today.sleepScore ?? 0}
          label="Sleep"
          state={stateWord(today.sleepScore ?? 0)}
          description={compareLine("sleep", today.sleepScore, sleepBaseline)}
          image="/atmos/sleep.webp"
          delay={0.1}
          expandedContent={
            today.sleepStages && today.sleepStages.length > 0 ? (
              <SleepHypnogram stages={today.sleepStages} />
            ) : undefined
          }
        />
        <SpotlightCard
          id="hrv"
          value={Math.min(((today.hrv ?? 0) / 80) * 100, 100)}
          label="HRV"
          state={`${Math.round(today.hrv ?? 0)} ms`}
          description={compareLine("HRV", today.hrv, hrvBaseline)}
          image="/atmos/hrv.webp"
          delay={0.2}
          expandedContent={
            today.hrvSeries && today.hrvSeries.length > 0 ? (
              <SeriesChart data={today.hrvSeries} color="#8a9678" unit="ms" />
            ) : undefined
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <InsightTile icon={Coffee} title="Caffeine cutoff" value={rec.caffeineCutoff} />
        <InsightTile icon={Briefcase} title="Recommended work" value={`${rec.recommendedWorkHours}h`} />
        <InsightTile icon={Timer} title="Break every" value={`${rec.breakEveryMinutes} min`} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MetricRow icon={Heart} label="Resting heart rate" value={today.restingHeartRate} unit=" bpm" min={40} max={100} color="var(--coral)" />
        <MetricRow icon={Wind} label="Blood oxygen" value={today.spo2 ? Number(today.spo2.toFixed(1)) : undefined} unit="%" min={85} max={100} color="var(--teal)" />
        <MetricRow icon={Footprints} label="Steps" value={today.steps} min={0} max={10000} color="var(--amber)" />
        <MetricRow icon={Flame} label="Active minutes" value={today.activeMinutes} unit=" min" min={0} max={120} color="var(--indigo)" />
      </div>

      {userId && <AIInsightCard userId={userId} today={today} />}

      <Section title="Trends">
        <TrendChart days={trendDays} />
      </Section>

      {today.spo2Series && today.spo2Series.length > 0 && (
        <Section title="Blood oxygen">
          <SeriesChart data={today.spo2Series} color="#2fe6c4" unit="%" domain={[85, 100]} />
        </Section>
      )}

      {today.stepsHourly && today.stepsHourly.length > 0 && (
        <Section title="Steps by hour">
          <StepsBar data={today.stepsHourly} />
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel rounded-lg p-6">
      <p className="mb-4 text-sm font-medium text-[var(--ink)]">{title}</p>
      {children}
    </div>
  );
}

function InsightTile({
  icon: Icon,
  title,
  value,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>;
  title: string;
  value: string;
}) {
  return (
    <div className="panel flex items-center gap-3 rounded-lg p-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--sage)_18%,transparent)]">
        <Icon size={16} strokeWidth={2} style={{ color: "var(--sage)" }} />
      </div>
      <div>
        <p className="text-xs text-[var(--muted)]">{title}</p>
        <p className="text-lg font-semibold text-[var(--ink)]">{value}</p>
      </div>
    </div>
  );
}
