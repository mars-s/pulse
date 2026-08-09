"use client";

import { TrendChart } from "@/components/charts/TrendChart";
import { SeriesChart } from "@/components/charts/SeriesChart";
import { StepsBar } from "@/components/charts/StepsBar";
import { SleepSessionTabs } from "@/components/charts/SleepSessionTabs";
import { computeRecommendations } from "@/lib/recommendations";
import type { HealthDataResult } from "@/lib/healthDataTool";

// Generative-UI renderer for the `getHealthData` tool result — real charts
// inline in the chat instead of the model describing numbers in prose.
export function HealthDataResultView({ result }: { result: HealthDataResult }) {
  const trendDays = result.trend.map((d) => ({
    date: d.date.slice(5),
    readiness: computeRecommendations(d).readiness,
    sleepScore: d.sleepScore,
    hrv: d.hrv,
    restingHeartRate: d.restingHeartRate,
  }));

  const detail = result.detail;

  return (
    <div className="flex flex-col gap-4">
      {trendDays.length > 1 && (
        <div className="panel-raised rounded-lg p-3">
          <p className="mb-2 text-xs tracking-wide text-[var(--muted)] uppercase">
            Trend · last {trendDays.length} days
          </p>
          <TrendChart days={trendDays} />
        </div>
      )}

      {detail && (
        <div className="flex flex-col gap-3">
          <p className="text-xs tracking-wide text-[var(--muted)] uppercase">{detail.date}</p>

          {detail.hrvSeries && detail.hrvSeries.length > 0 && (
            <div className="panel-raised rounded-lg p-3">
              <p className="mb-2 text-xs text-[var(--muted)]">HRV</p>
              <SeriesChart data={detail.hrvSeries} color="var(--sage)" unit="ms" />
            </div>
          )}

          {detail.spo2Series && detail.spo2Series.length > 0 && (
            <div className="panel-raised rounded-lg p-3">
              <p className="mb-2 text-xs text-[var(--muted)]">Blood oxygen</p>
              <SeriesChart data={detail.spo2Series} color="var(--teal)" unit="%" domain={[85, 100]} />
            </div>
          )}

          {detail.sleepSessions && detail.sleepSessions.length > 0 && (
            <div className="panel-raised rounded-lg p-3">
              <p className="mb-2 text-xs text-[var(--muted)]">Sleep</p>
              <SleepSessionTabs sessions={detail.sleepSessions} />
            </div>
          )}

          {detail.stepsHourly && detail.stepsHourly.length > 0 && (
            <div className="panel-raised rounded-lg p-3">
              <p className="mb-2 text-xs text-[var(--muted)]">Steps by hour</p>
              <StepsBar data={detail.stepsHourly} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
