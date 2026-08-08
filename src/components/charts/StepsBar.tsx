"use client";

import { scaleBand, scaleLinear } from "@visx/scale";
import { Group } from "@visx/group";
import { AxisBottom } from "@visx/axis";
import { ParentSize } from "@visx/responsive";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useState } from "react";

type HourlyCount = { hour: number; count: number };

// Trailing momentum for the tooltip — looser than the usual UI spring so it
// visibly lags behind a fast cursor sweep instead of snapping.
const LAG_SPRING = { stiffness: 220, damping: 24, mass: 0.6 };

function Chart({ data, width, height }: { data: HourlyCount[]; width: number; height: number }) {
  const margin = { top: 10, right: 8, bottom: 24, left: 30 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const full = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    count: data.find((d) => d.hour === hour)?.count ?? 0,
  }));
  const max = Math.max(...full.map((d) => d.count), 1);

  const xScale = scaleBand({ domain: full.map((d) => d.hour), range: [0, innerWidth], padding: 0.3 });
  const yScale = scaleLinear({ domain: [0, max], range: [innerHeight, 0] });

  const [hovered, setHovered] = useState<number | null>(null);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const tipX = useSpring(targetX, LAG_SPRING);
  const tipY = useSpring(targetY, LAG_SPRING);
  const tooltipLeft = useTransform(tipX, (v) => v + margin.left);
  const tooltipTop = useTransform(tipY, (v) => v + margin.top - 36);

  useEffect(() => {
    if (hovered === null) return;
    targetX.set((xScale(hovered) ?? 0) + xScale.bandwidth() / 2);
    targetY.set(yScale(full[hovered].count) ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hovered]);

  if (width < 10) return null;

  return (
    <div className="relative">
      <svg width={width} height={height}>
        <Group left={margin.left} top={margin.top}>
          {full.map((d, i) => {
            const barHeight = innerHeight - (yScale(d.count) ?? 0);
            const barX = xScale(d.hour) ?? 0;
            const barWidth = xScale.bandwidth();
            const isHovered = hovered === d.hour;
            return (
              <motion.rect
                key={d.hour}
                x={barX}
                width={barWidth}
                rx={2}
                fill="#ffb648"
                fillOpacity={0.35 + 0.65 * (d.count / max)}
                initial={{ height: 0, y: innerHeight }}
                animate={{ height: barHeight, y: innerHeight - barHeight, scaleY: isHovered ? 1.03 : 1 }}
                style={{ transformOrigin: `${barX + barWidth / 2}px ${innerHeight}px` }}
                transition={{ height: { type: "spring", stiffness: 120, damping: 18, delay: i * 0.01 }, scaleY: { type: "spring", stiffness: 400, damping: 20 } }}
                onMouseEnter={() => setHovered(d.hour)}
                onMouseLeave={() => setHovered(null)}
              />
            );
          })}
          <AxisBottom
            top={innerHeight}
            scale={xScale}
            tickFormat={(h) => `${h}:00`}
            numTicks={6}
            stroke="#2a2a2a"
            tickStroke="#2a2a2a"
            tickLabelProps={{ fill: "#9c9891", fontSize: 10 }}
          />
        </Group>
      </svg>

      <AnimatePresence>
        {hovered !== null && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="panel tabular pointer-events-none absolute rounded-lg px-2.5 py-1.5 text-xs"
            style={{ left: tooltipLeft, top: tooltipTop, x: "-50%" }}
          >
            <span className="font-medium text-[var(--ink)]">{full[hovered].count} steps</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function StepsBar({ data }: { data: HourlyCount[] }) {
  if (!data.length) return null;
  return (
    <div style={{ height: 160 }}>
      <ParentSize>{({ width, height }) => <Chart data={data} width={width} height={height} />}</ParentSize>
    </div>
  );
}
