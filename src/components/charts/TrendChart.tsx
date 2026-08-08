"use client";

import { scalePoint, scaleLinear } from "@visx/scale";
import { Group } from "@visx/group";
import { AxisBottom, AxisLeft } from "@visx/axis";
import { GridRows } from "@visx/grid";
import { ParentSize } from "@visx/responsive";
import { Bar } from "@visx/shape";
import { localPoint } from "@visx/event";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "motion/react";
import { useCallback, useState } from "react";

// Trailing momentum for the crosshair — looser than the usual UI spring so
// it visibly lags behind a fast cursor sweep instead of snapping.
const LAG_SPRING = { stiffness: 220, damping: 24, mass: 0.6 };

type Day = {
  date: string;
  readiness: number;
  sleepScore?: number;
  hrv?: number;
  restingHeartRate?: number;
};

const SERIES: { key: keyof Day; name: string; color: string }[] = [
  { key: "readiness", name: "Readiness", color: "#ffb648" },
  { key: "sleepScore", name: "Sleep", color: "#6b7cff" },
  { key: "hrv", name: "HRV", color: "#2fe6c4" },
  { key: "restingHeartRate", name: "Resting HR", color: "#ff6b5e" },
];

function pathFor(days: Day[], key: keyof Day, xScale: (d: string) => number | undefined, yScale: (v: number) => number | undefined) {
  const pts = days
    .map((d, i) => ({ x: xScale(d.date), y: typeof d[key] === "number" ? yScale(d[key] as number) : undefined, i }))
    .filter((p): p is { x: number; y: number; i: number } => p.x !== undefined && p.y !== undefined);
  return pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
}

function Chart({ days, width, height }: { days: Day[]; width: number; height: number }) {
  const margin = { top: 10, right: 10, bottom: 24, left: 30 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const xScale = scalePoint({ domain: days.map((d) => d.date), range: [0, innerWidth], padding: 0.5 });
  const yScale = scaleLinear({ domain: [0, 100], range: [innerHeight, 0] });

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const targetX = useMotionValue(0);
  const crosshairX = useSpring(targetX, LAG_SPRING);
  const tooltipLeft = useTransform(crosshairX, (v) => v + margin.left);

  const handleMove = useCallback(
    (event: React.TouchEvent<SVGRectElement> | React.MouseEvent<SVGRectElement>) => {
      const point = localPoint(event) ?? { x: 0 };
      const relX = point.x - margin.left;
      const step = innerWidth / days.length;
      const idx = Math.min(Math.max(Math.round(relX / step - 0.5), 0), days.length - 1);
      const day = days[idx];
      targetX.set(xScale(day.date) ?? 0);
      setHoveredIdx(idx);
    },
    [days, innerWidth, margin.left, targetX, xScale]
  );

  if (width < 10) return null;
  const hoveredDay = hoveredIdx !== null ? days[hoveredIdx] : null;

  return (
    <div className="relative">
      <svg width={width} height={height}>
        <Group left={margin.left} top={margin.top}>
          <GridRows scale={yScale} width={innerWidth} stroke="#2a2a2a" strokeDasharray="2,2" numTicks={4} />
          {SERIES.map((s, si) => (
            <motion.path
              key={s.key}
              d={pathFor(days, s.key, (d) => xScale(d), (v) => yScale(v))}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ type: "spring", stiffness: 35, damping: 16, delay: si * 0.12 }}
            />
          ))}
          <AxisBottom top={innerHeight} scale={xScale} stroke="#2a2a2a" tickStroke="#2a2a2a" tickLabelProps={{ fill: "#9c9891", fontSize: 10 }} />
          <AxisLeft scale={yScale} numTicks={4} stroke="#2a2a2a" tickStroke="#2a2a2a" tickLabelProps={{ fill: "#9c9891", fontSize: 10 }} />

          {hoveredDay && (
            <motion.line x1={crosshairX} x2={crosshairX} y1={0} y2={innerHeight} stroke="#9c9891" strokeOpacity={0.3} strokeWidth={1} pointerEvents="none" />
          )}

          {hoveredDay &&
            SERIES.map((s) => {
              const v = hoveredDay[s.key];
              if (typeof v !== "number") return null;
              return (
                <motion.circle
                  key={s.key}
                  cy={yScale(v)}
                  r={5}
                  fill={s.color}
                  stroke="#0a0a0a"
                  strokeWidth={2}
                  style={{ x: crosshairX }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 20 }}
                />
              );
            })}

          <Bar
            width={innerWidth}
            height={innerHeight}
            fill="transparent"
            onTouchMove={handleMove}
            onMouseMove={handleMove}
            onMouseLeave={() => setHoveredIdx(null)}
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
            style={{ left: tooltipLeft, top: 0, x: "-50%" }}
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
