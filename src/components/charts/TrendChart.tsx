"use client";

import { scaleBand, scaleLinear } from "@visx/scale";
import { Group } from "@visx/group";
import { AxisBottom } from "@visx/axis";
import { GridRows } from "@visx/grid";
import { ParentSize } from "@visx/responsive";
import { LinearGradient } from "@visx/gradient";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";

type Day = {
  date: string;
  readiness: number;
  sleepScore?: number;
  hrv?: number;
  restingHeartRate?: number;
};

const SERIES: { key: keyof Day; name: string; color: string }[] = [
  { key: "readiness", name: "Readiness", color: "var(--amber)" },
  { key: "sleepScore", name: "Sleep", color: "var(--indigo)" },
  { key: "hrv", name: "HRV", color: "var(--teal)" },
  { key: "restingHeartRate", name: "Resting HR", color: "var(--coral)" },
];

// Rather than another overlapping line/area chart, each day gets a cluster
// of rounded blocks — one per metric, height-encoded on the shared 0-100
// scale. Reads as a set of tiny skylines you can compare day to day, and
// matches the block/capsule treatment used in the hourly series charts.
function Chart({ days, width, height }: { days: Day[]; width: number; height: number }) {
  const margin = { top: 10, right: 10, bottom: 24, left: 8 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const dayScale = scaleBand({ domain: days.map((d) => d.date), range: [0, innerWidth], padding: 0.28 });
  const metricScale = scaleBand({ domain: SERIES.map((s) => s.key), range: [0, dayScale.bandwidth()], padding: 0.16 });
  const yScale = scaleLinear({ domain: [0, 100], range: [innerHeight, 0] });

  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const hoveredDay = days.find((d) => d.date === hoveredDate) ?? null;

  if (width < 10) return null;
  const minBlockHeight = 6;

  return (
    <div className="relative">
      <svg width={width} height={height}>
        {SERIES.map((s) => (
          <LinearGradient key={s.key} id={`trend-block-${s.key}`} from={s.color} to={s.color} fromOpacity={1} toOpacity={0.6} />
        ))}
        <Group left={margin.left} top={margin.top}>
          <GridRows scale={yScale} width={innerWidth} stroke="#2a2a2a" strokeDasharray="2,2" numTicks={4} />

          {days.map((d, di) => {
            const groupX = dayScale(d.date) ?? 0;
            const isHovered = hoveredDate === d.date;
            const dimmed = hoveredDate !== null && !isHovered;
            return (
              <Group
                key={d.date}
                left={groupX}
                onMouseEnter={() => setHoveredDate(d.date)}
                onMouseLeave={() => setHoveredDate(null)}
                style={{ cursor: "pointer" }}
              >
                <rect x={-2} width={dayScale.bandwidth() + 4} height={innerHeight} fill="transparent" />
                {SERIES.map((s, si) => {
                  const v = d[s.key];
                  if (typeof v !== "number") return null;
                  const bx = metricScale(s.key) ?? 0;
                  const bw = metricScale.bandwidth();
                  const rawHeight = innerHeight - (yScale(v) ?? innerHeight);
                  const blockHeight = Math.max(rawHeight, minBlockHeight);
                  const top = innerHeight - blockHeight;
                  return (
                    <motion.rect
                      key={s.key}
                      x={bx}
                      width={bw}
                      rx={bw / 2}
                      fill={`url(#trend-block-${s.key})`}
                      initial={{ height: 0, y: innerHeight, opacity: 0 }}
                      animate={{
                        height: blockHeight,
                        y: top,
                        opacity: dimmed ? 0.45 : 1,
                        scaleX: isHovered ? 1.15 : 1,
                      }}
                      style={{ transformOrigin: `${bx + bw / 2}px ${innerHeight}px` }}
                      transition={{
                        height: { type: "spring", stiffness: 130, damping: 18, delay: di * 0.06 + si * 0.03 },
                        y: { type: "spring", stiffness: 130, damping: 18, delay: di * 0.06 + si * 0.03 },
                        default: { type: "spring", stiffness: 400, damping: 22 },
                      }}
                    />
                  );
                })}
              </Group>
            );
          })}

          <AxisBottom
            top={innerHeight}
            scale={dayScale}
            stroke="#2a2a2a"
            tickStroke="transparent"
            tickLabelProps={{ fill: "#9c9891", fontSize: 10 }}
          />
        </Group>
      </svg>

      <AnimatePresence>
        {hoveredDay && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="panel pointer-events-none absolute rounded-lg px-3 py-2 text-xs"
            style={{
              left: (dayScale(hoveredDay.date) ?? 0) + dayScale.bandwidth() / 2 + margin.left,
              top: 0,
              transform: "translateX(-50%)",
            }}
          >
            <p className="tabular mb-1 font-medium text-[var(--ink)]">{hoveredDay.date}</p>
            {SERIES.map((s) => {
              const v = hoveredDay[s.key];
              if (typeof v !== "number") return null;
              return (
                <div key={s.key} className="flex items-center gap-1.5 text-[var(--muted)]">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
                  {s.name}: <span className="tabular text-[var(--ink)]">{Math.round(v)}</span>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
        {SERIES.map((s) => (
          <div key={s.key} className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
            {s.name}
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrendChart({ days }: { days: Day[] }) {
  if (days.length < 2) {
    return <p className="text-sm text-[var(--muted)]">Sync a few more days to see trends.</p>;
  }
  return (
    <div style={{ height: 220 }}>
      <ParentSize>{({ width, height }) => <Chart days={days} width={width} height={height - 24} />}</ParentSize>
    </div>
  );
}
