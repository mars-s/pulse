"use client";

import { ParentSize } from "@visx/responsive";
import { VisxGlowArea } from "@/components/chartlab/VisxGlowArea";
import { VisxSparkline } from "@/components/chartlab/VisxSparkline";
import { VisxThreshold } from "@/components/chartlab/VisxThreshold";
import { VictoryHrv } from "@/components/chartlab/VictoryChart";
import { SeriesChart } from "@/components/charts/SeriesChart";
import { sample, sampleAvg } from "@/components/chartlab/sampleData";

export default function ChartsLab() {
  const rechartsData = sample.map((d) => ({ t: d.date.toISOString(), v: d.value }));

  return (
    <div className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <header>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)]">Charting library lab</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Same real dataset (tonight&apos;s overnight HRV, {sample.length} samples) rendered by each candidate library.
          </p>
        </header>

        <Panel title="visx — glow area + crosshair tooltip" note="Matches the gallery example you linked: gradient fill, hover crosshair, floating value tooltip.">
          <div style={{ height: 220 }}>
            <ParentSize>{({ width, height }) => <VisxGlowArea data={sample} width={width} height={height} color="#8a9678" />}</ParentSize>
          </div>
        </Panel>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Panel title="visx — minimal sparkline" note="No axes, no chrome — closest to Oura's inline chart style.">
            <div style={{ height: 100 }}>
              <ParentSize>{({ width, height }) => <VisxSparkline data={sample} width={width} height={height} color="#5ac8fa" />}</ParentSize>
            </div>
          </Panel>

          <Panel title="visx — threshold (vs. average)" note="Two-tone fill split at your recent average — above in sage, below in coral.">
            <div style={{ height: 100 }}>
              <ParentSize>
                {({ width, height }) => (
                  <VisxThreshold data={sample} width={width} height={height} average={sampleAvg} above="#8a9678" below="#ff6b5e" />
                )}
              </ParentSize>
            </div>
          </Panel>
        </div>

        <Panel title="Victory — area chart" note="Different API/rendering model from visx, still D3-driven.">
          <VictoryHrv data={sample} color="#5856d6" />
        </Panel>

        <Panel title="Recharts — current baseline" note="What the dashboard uses today, for direct comparison.">
          <SeriesChart data={rechartsData} color="#2fe6c4" unit=" ms" />
        </Panel>
      </div>
    </div>
  );
}

function Panel({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <div className="panel rounded-lg p-5">
      <p className="text-sm font-medium text-[var(--ink)]">{title}</p>
      <p className="mt-0.5 text-xs text-[var(--muted)]">{note}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}
