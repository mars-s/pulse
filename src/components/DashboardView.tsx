"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Heart, Wind, Footprints, Flame, Coffee, Briefcase, Timer, Dumbbell, MoonStar, BedDouble } from "lucide-react";
import { SpotlightCard } from "@/components/SpotlightCard";
import { MetricRow } from "@/components/MetricRow";
import { Section } from "@/components/ui/Section";
import { InsightTile } from "@/components/ui/InsightTile";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { BodyClockTimeline } from "@/components/BodyClockTimeline";
import { HealthRadarCard } from "@/components/HealthRadarCard";
import { IllnessSignalCard } from "@/components/IllnessSignalCard";
import { computeRecommendations } from "@/lib/recommendations";
import { baselineAverage, compareLine, stateWord } from "@/lib/insights";
import { computeBodyClock } from "@/lib/bodyClock";
import { computeCutoffs } from "@/lib/cutoffs";
import { computeHealthRadar } from "@/lib/healthRadar";
import { computeIllnessSignal } from "@/lib/illnessSignal";
import { computeSleepFragmentation } from "@/lib/sleepFragmentation";
import { computeRecoveryIndex } from "@/lib/recoveryIndex";
import { type SleepSession } from "@/components/charts/SleepHypnogram";
import { SleepSessionTabs } from "@/components/charts/SleepSessionTabs";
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
  respiratoryRate?: number;
  skinTempDeviation?: number;
  hrvSeries?: Sample[];
  spo2Series?: Sample[];
  heartRateSeries?: Sample[];
  sleepStages?: SleepStage[];
  sleepSessions?: SleepSession[];
  stepsHourly?: HourlyCount[];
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

  const settings = useQuery(api.settings.get, userId ? { userId } : "skip");
  const aiEnabled = !!settings?.aiInsightsEnabled;
  const aiContext = {
    readiness: rec.readiness,
    sleepScore: today.sleepScore,
    hrv: today.hrv,
    restingHeartRate: today.restingHeartRate,
    sleepMinutes: today.sleepMinutes,
  };

  const hrvBaseline = baselineAverage(priorDays.map((d) => d.hrv));
  const sleepBaseline = baselineAverage(priorDays.map((d) => d.sleepScore));

  const trendDays = (history ?? [today]).map((d) => ({
    date: d.date.slice(5),
    readiness: computeRecommendations(d).readiness,
    sleepScore: d.sleepScore,
    hrv: d.hrv,
    restingHeartRate: d.restingHeartRate,
  }));

  const bodyClock = computeBodyClock(history ?? [today]);
  const lowSleep = (today.sleepMinutes ?? 420) / 60 < 6.5;
  const cutoffs = computeCutoffs(bodyClock, lowSleep);
  const healthRadar = computeHealthRadar(today, priorDays);
  const illnessSignal = computeIllnessSignal(today, history ?? [today]);
  const sleepFragmentation = computeSleepFragmentation(today.sleepStages ?? []);
  const recoveryIndex = computeRecoveryIndex(today.heartRateSeries ?? [], today.sleepStages ?? []);

  const sleepSessions = today.sleepSessions?.length
    ? today.sleepSessions
    : today.sleepStages && today.sleepStages.length > 0
      ? [{ label: "Sleep", stages: today.sleepStages, startTime: today.sleepStages[0].startTime, endTime: today.sleepStages[today.sleepStages.length - 1].endTime }]
      : [];

  const sleepExpandedContent = (
    <div className="flex flex-col gap-4">
      {sleepSessions.length > 0 && <SleepSessionTabs sessions={sleepSessions} />}
      {(sleepFragmentation || recoveryIndex) && (
        <div className="flex flex-col gap-1.5 border-t border-white/10 pt-3 text-xs text-white/70">
          {sleepFragmentation && <p>{sleepFragmentation.description}</p>}
          {recoveryIndex && (
            <p>
              Heart rate settled {recoveryIndex.settlingMinutes} min after lights out, reaching a low of{" "}
              {recoveryIndex.nadirBpm} bpm — {recoveryIndex.recoveryIndexMinutes} min of recovery before waking.
            </p>
          )}
        </div>
      )}
    </div>
  );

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
          expandedContent={sleepExpandedContent}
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
              <SeriesChart data={today.hrvSeries} color="var(--sage)" unit="ms" />
            ) : undefined
          }
        />
      </div>

      {bodyClock && (
        <Section title="Body Clock">
          <BodyClockTimeline clock={bodyClock} />
        </Section>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <InsightTile
          id="caffeine-cutoff"
          icon={Coffee}
          title="Caffeine cutoff"
          value={cutoffs.caffeineCutoff}
          formula="Bedtime − 8h (10h after a short night)"
          userId={userId}
          aiEnabled={aiEnabled}
          aiContext={aiContext}
        />
        <InsightTile
          id="workout-cutoff"
          icon={Dumbbell}
          title="Workout cutoff"
          value={cutoffs.workoutCutoff}
          formula="Bedtime − 3h"
          userId={userId}
          aiEnabled={aiEnabled}
          aiContext={aiContext}
        />
        <InsightTile
          id="wind-down"
          icon={MoonStar}
          title="Wind-down starts"
          value={cutoffs.windDownStart}
          formula="Bedtime − 90 min"
          userId={userId}
          aiEnabled={aiEnabled}
          aiContext={aiContext}
        />
        <InsightTile
          id="nap-cutoff"
          icon={BedDouble}
          title="Nap cutoff"
          value={cutoffs.napCutoff}
          formula="Wake time + 8h"
          userId={userId}
          aiEnabled={aiEnabled}
          aiContext={aiContext}
        />
        <InsightTile
          id="recommended-work"
          icon={Briefcase}
          title="Recommended work"
          value={`${rec.recommendedWorkHours}h`}
          formula="8h at readiness ≥75, 6h at ≥50, 4h below"
          userId={userId}
          aiEnabled={aiEnabled}
          aiContext={aiContext}
        />
        <InsightTile
          id="break-every"
          icon={Timer}
          title="Break every"
          value={`${rec.breakEveryMinutes} min`}
          formula="90 min at readiness ≥75, 60 min at ≥50, 40 min below"
          userId={userId}
          aiEnabled={aiEnabled}
          aiContext={aiContext}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MetricRow icon={Heart} label="Resting heart rate" value={today.restingHeartRate} unit=" bpm" min={40} max={100} color="var(--coral)" />
        <MetricRow icon={Wind} label="Blood oxygen" value={today.spo2 ? Number(today.spo2.toFixed(1)) : undefined} unit="%" min={85} max={100} color="var(--teal)" />
        <MetricRow icon={Footprints} label="Steps" value={today.steps} min={0} max={10000} color="var(--amber)" />
        <MetricRow icon={Flame} label="Active minutes" value={today.activeMinutes} unit=" min" min={0} max={120} color="var(--indigo)" />
      </div>

      <Section title="Health Radar">
        <HealthRadarCard radar={healthRadar} />
      </Section>

      <Section title="Illness Signal">
        <IllnessSignalCard signal={illnessSignal} />
      </Section>

      {userId && <ChatWindow userId={userId} />}

      <Section title="Trends">
        <TrendChart days={trendDays} />
      </Section>

      {today.spo2Series && today.spo2Series.length > 0 && (
        <Section title="Blood oxygen">
          <SeriesChart data={today.spo2Series} color="var(--teal)" unit="%" domain={[85, 100]} />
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
