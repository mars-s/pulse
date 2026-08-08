"use client";

import { AreaClosed, Bar } from "@visx/shape";
import { LinearGradient } from "@visx/gradient";
import { scaleTime, scaleLinear } from "@visx/scale";
import { curveMonotoneX } from "@visx/curve";
import { GridRows } from "@visx/grid";
import { AxisBottom } from "@visx/axis";
import { Group } from "@visx/group";
import { ParentSize } from "@visx/responsive";
import { localPoint } from "@visx/event";
import { bisector } from "d3-array";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "motion/react";
import { useCallback, useState } from "react";

type Sample = { t: string; v: number };
type Point = { date: Date; value: number };

const getX = (d: Point) => d.date;
const getY = (d: Point) => d.value;
const bisectDate = bisector<Point, Date>((d) => d.date).left;

// Trailing momentum for the crosshair/tooltip — looser than the usual UI
// spring so it visibly lags behind a fast cursor sweep instead of snapping.
const LAG_SPRING = { stiffness: 220, damping: 24, mass: 0.6 };

function pathFor(data: Point[], xScale: (d: Date) => number | undefined, yScale: (d: number) => number | undefined) {
  return data.map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(getX(d))} ${yScale(getY(d))}`).join(" ");
}

function Chart({
  data,
  width,
  height,
  color,
  unit,
  domain,
}: {
  data: Point[];
  width: number;
  height: number;
  color: string;
  unit?: string;
  domain?: [number, number];
}) {
  const margin = { top: 10, right: 10, bottom: 24, left: 34 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const xScale = scaleTime({
    domain: [Math.min(...data.map((d) => +getX(d))), Math.max(...data.map((d) => +getX(d)))],
    range: [0, innerWidth],
  });
  const yScale = scaleLinear({
    domain: domain ?? [Math.min(...data.map(getY)) - 2, Math.max(...data.map(getY)) + 2],
    range: [innerHeight, 0],
  });

  const [hovered, setHovered] = useState<Point | null>(null);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const dotX = useSpring(targetX, LAG_SPRING);
  const dotY = useSpring(targetY, LAG_SPRING);
  const springDotScale = useSpring(hovered ? 1 : 0, { stiffness: 400, damping: 20 });
  const tooltipLeft = useTransform(dotX, (v) => v + margin.left);
  const tooltipTop = useTransform(dotY, (v) => v + margin.top - 14);

  const handleMove = useCallback(
    (event: React.TouchEvent<SVGRectElement> | React.MouseEvent<SVGRectElement>) => {
      const point = localPoint(event) ?? { x: 0 };
      const x0 = xScale.invert(point.x - margin.left);
      const index = bisectDate(data, x0, 1);
      const d0 = data[index - 1];
      const d1 = data[index];
      let d = d0;
      if (d1 && +getX(d1) - +x0 < +x0 - +getX(d0)) d = d1;
      if (!d) return;
      targetX.set(xScale(getX(d)) ?? 0);
      targetY.set(yScale(getY(d)) ?? 0);
      setHovered(d);
    },
    [data, xScale, yScale, targetX, targetY, margin.left]
  );

  if (width < 10) return null;
  const gradId = `series-${color.replace("#", "")}`;
  const linePath = pathFor(data, xScale, yScale);

  return (
    <div className="relative">
      <svg width={width} height={height}>
        <LinearGradient id={gradId} from={color} to={color} fromOpacity={0.35} toOpacity={0} />
        <Group left={margin.left} top={margin.top}>
          <GridRows scale={yScale} width={innerWidth} stroke="#2a2a2a" strokeDasharray="2,2" numTicks={4} />
          <AreaClosed<Point>
            data={data}
            x={(d) => xScale(getX(d)) ?? 0}
            y={(d) => yScale(getY(d)) ?? 0}
            yScale={yScale}
            curve={curveMonotoneX}
            fill={`url(#${gradId})`}
          />
          <motion.path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth={2}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ type: "spring", stiffness: 40, damping: 16 }}
          />
          <AxisBottom
            top={innerHeight}
            scale={xScale}
            numTicks={4}
            stroke="#2a2a2a"
            tickStroke="#2a2a2a"
            tickLabelProps={{ fill: "#9c9891", fontSize: 10 }}
          />

          {hovered && (
            <motion.line
              x1={dotX}
              x2={dotX}
              y1={0}
              y2={innerHeight}
              stroke={color}
              strokeOpacity={0.3}
              strokeWidth={1}
              pointerEvents="none"
            />
          )}
          <motion.circle r={5} fill={color} stroke="#0a0a0a" strokeWidth={2} style={{ x: dotX, y: dotY, scale: springDotScale }} pointerEvents="none" />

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
        {hovered && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ opacity: { duration: 0.15 }, scale: { type: "spring", stiffness: 400, damping: 28 } }}
            className="panel tabular pointer-events-none absolute rounded-lg px-2.5 py-1.5 text-xs"
            style={{ left: tooltipLeft, top: tooltipTop, x: "-50%", y: "-100%" }}
          >
            <span className="font-medium text-[var(--ink)]">
              {hovered.value.toFixed(1)}
              {unit}
            </span>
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
  const points = data.map((d) => ({ date: new Date(d.t), value: d.v }));

  return (
    <div style={{ height: 160 }}>
      <ParentSize>{({ width, height }) => <Chart data={points} width={width} height={height} color={color} unit={unit} domain={domain} />}</ParentSize>
    </div>
  );
}
