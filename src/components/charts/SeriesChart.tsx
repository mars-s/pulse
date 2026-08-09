"use client";

import { scaleBand, scaleLinear } from "@visx/scale";
import { Group } from "@visx/group";
import { AxisBottom } from "@visx/axis";
import { GridRows } from "@visx/grid";
import { Bar } from "@visx/shape";
import { ParentSize } from "@visx/responsive";
import { localPoint } from "@visx/event";
import { LinearGradient } from "@visx/gradient";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { LAG_SPRING } from "@/lib/motion";

type Sample = { t: string; v: number };
type HourBucket = { hour: number; avg: number; min: number; max: number; count: number };

// Buckets samples into the 24 local-time hours of the day the data falls on.
// Hours with no samples are left out entirely rather than interpolated —
// blood oxygen, for example, is only measured overnight, so the daytime
// hours read as a real gap instead of a line dragging flat across them.
function bucketByHour(data: Sample[]): HourBucket[] {
  const byHour = new Map<number, number[]>();
  for (const d of data) {
    const hour = new Date(d.t).getHours();
    if (!byHour.has(hour)) byHour.set(hour, []);
    byHour.get(hour)!.push(d.v);
  }
  return Array.from(byHour.entries())
    .map(([hour, values]) => ({
      hour,
      avg: values.reduce((a, b) => a + b, 0) / values.length,
      min: Math.min(...values),
      max: Math.max(...values),
      count: values.length,
    }))
    .sort((a, b) => a.hour - b.hour);
}

function Chart({
  buckets,
  width,
  height,
  color,
  unit,
  domain,
}: {
  buckets: HourBucket[];
  width: number;
  height: number;
  color: string;
  unit?: string;
  domain?: [number, number];
}) {
  const margin = { top: 12, right: 8, bottom: 24, left: 8 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const xScale = scaleBand({ domain: hours, range: [0, innerWidth], padding: 0.35 });
  const yDomain = domain ?? [
    Math.min(...buckets.map((b) => b.min)) - 1,
    Math.max(...buckets.map((b) => b.max)) + 1,
  ];
  const yScale = scaleLinear({ domain: yDomain, range: [innerHeight, 0] });

  const [hovered, setHovered] = useState<number | null>(null);
  const targetX = useMotionValue(0);
  const crosshairX = useSpring(targetX, LAG_SPRING);
  const tooltipLeft = useTransform(crosshairX, (v) => v + margin.left);

  const byHour = useMemo(() => new Map(buckets.map((b) => [b.hour, b])), [buckets]);
  const populatedHours = buckets.map((b) => b.hour);

  const handleMove = useCallback(
    (event: React.TouchEvent<SVGRectElement> | React.MouseEvent<SVGRectElement>) => {
      if (!populatedHours.length) return;
      const point = localPoint(event) ?? { x: 0 };
      const relX = point.x - margin.left;
      let nearest = populatedHours[0];
      let bestDist = Infinity;
      for (const h of populatedHours) {
        const cx = (xScale(h) ?? 0) + xScale.bandwidth() / 2;
        const dist = Math.abs(cx - relX);
        if (dist < bestDist) {
          bestDist = dist;
          nearest = h;
        }
      }
      targetX.set((xScale(nearest) ?? 0) + xScale.bandwidth() / 2);
      setHovered(nearest);
    },
    [populatedHours, xScale, margin.left, targetX]
  );

  if (width < 10) return null;
  const gradId = `block-${color.replace(/[^a-zA-Z0-9]/g, "")}`;
  const hoveredBucket = hovered !== null ? byHour.get(hovered) : null;
  const minBlockHeight = 10;

  return (
    <div className="relative">
      <svg width={width} height={height}>
        <LinearGradient id={gradId} from={color} to={color} fromOpacity={0.95} toOpacity={0.55} />
        <Group left={margin.left} top={margin.top}>
          <GridRows scale={yScale} width={innerWidth} stroke="#2a2a2a" strokeDasharray="2,2" numTicks={3} />

          {buckets.map((b, i) => {
            const bx = xScale(b.hour) ?? 0;
            const bw = xScale.bandwidth();
            const yMin = yScale(b.min);
            const yMax = yScale(b.max);
            const top = Math.min(yMin, yMax);
            const rawHeight = Math.abs(yMin - yMax);
            const blockHeight = Math.max(rawHeight, minBlockHeight);
            const centeredTop = rawHeight < minBlockHeight ? top - (minBlockHeight - rawHeight) / 2 : top;
            const isHovered = hovered === b.hour;
            return (
              <motion.rect
                key={b.hour}
                x={bx}
                width={bw}
                rx={bw / 2}
                fill={`url(#${gradId})`}
                initial={{ height: 0, y: centeredTop + blockHeight, opacity: 0 }}
                animate={{
                  height: blockHeight,
                  y: centeredTop,
                  opacity: hovered !== null && !isHovered ? 0.55 : 1,
                  scaleX: isHovered ? 1.12 : 1,
                }}
                style={{ transformOrigin: `${bx + bw / 2}px ${centeredTop + blockHeight / 2}px`, cursor: "pointer" }}
                transition={{
                  height: { type: "spring", stiffness: 140, damping: 20, delay: i * 0.02 },
                  y: { type: "spring", stiffness: 140, damping: 20, delay: i * 0.02 },
                  default: { type: "spring", stiffness: 400, damping: 22 },
                }}
                onMouseEnter={() => {
                  targetX.set(bx + bw / 2);
                  setHovered(b.hour);
                }}
              />
            );
          })}

          <AxisBottom
            top={innerHeight}
            scale={xScale}
            tickFormat={(h) => {
              const hour = h as number;
              if (hour % 6 !== 0) return "";
              const period = hour >= 12 ? "PM" : "AM";
              const h12 = hour % 12 === 0 ? 12 : hour % 12;
              return `${h12} ${period}`;
            }}
            stroke="#2a2a2a"
            tickStroke="transparent"
            tickLabelProps={{ fill: "#9c9891", fontSize: 10 }}
          />

          {hoveredBucket && (
            <motion.line
              x1={crosshairX}
              x2={crosshairX}
              y1={0}
              y2={innerHeight}
              stroke={color}
              strokeOpacity={0.25}
              strokeWidth={1}
              pointerEvents="none"
            />
          )}

          <Bar
            width={innerWidth}
            height={innerHeight}
            fill="transparent"
            onTouchMove={handleMove}
            onMouseMove={handleMove}
            onMouseLeave={() => setHovered(null)}
          />
        </Group>
      </svg>

      <AnimatePresence>
        {hoveredBucket && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 4 }}
            transition={{ opacity: { duration: 0.15 }, scale: { type: "spring", stiffness: 400, damping: 28 } }}
            className="panel tabular pointer-events-none absolute rounded-lg px-2.5 py-1.5 text-xs"
            style={{ left: tooltipLeft, top: 0, x: "-50%" }}
          >
            <span className="font-medium text-[var(--ink)]">
              {hoveredBucket.avg.toFixed(1)}
              {unit}
            </span>
            {hoveredBucket.count > 1 && (
              <span className="ml-1.5 text-[var(--muted)]">
                ({hoveredBucket.min.toFixed(0)}–{hoveredBucket.max.toFixed(0)})
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SeriesChart({
  data,
  color,
  unit,
  domain,
}: {
  data: Sample[];
  color: string;
  unit?: string;
  domain?: [number, number];
}) {
  if (!data.length) return null;
  const buckets = bucketByHour(data);
  if (!buckets.length) return null;

  return (
    <div style={{ height: 160 }}>
      <ParentSize>
        {({ width, height }) => <Chart buckets={buckets} width={width} height={height} color={color} unit={unit} domain={domain} />}
      </ParentSize>
    </div>
  );
}
