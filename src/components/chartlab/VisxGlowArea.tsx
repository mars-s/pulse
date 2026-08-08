"use client";

import { AreaClosed, Line, Bar } from "@visx/shape";
import { LinearGradient } from "@visx/gradient";
import { scaleTime, scaleLinear } from "@visx/scale";
import { curveMonotoneX } from "@visx/curve";
import { GridRows } from "@visx/grid";
import { AxisBottom } from "@visx/axis";
import { Group } from "@visx/group";
import { useTooltip, TooltipWithBounds, defaultStyles } from "@visx/tooltip";
import { localPoint } from "@visx/event";
import { bisector } from "d3-array";
import { useCallback } from "react";

type Point = { date: Date; value: number };

const getX = (d: Point) => d.date;
const getY = (d: Point) => d.value;
const bisectDate = bisector<Point, Date>((d) => d.date).left;

const tooltipStyles = {
  ...defaultStyles,
  background: "#1c1c1c",
  border: "1px solid #2a2a2a",
  color: "#f5f3ee",
  fontSize: 12,
};

export function VisxGlowArea({ data, width, height, color }: { data: Point[]; width: number; height: number; color: string }) {
  const margin = { top: 12, right: 12, bottom: 24, left: 12 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const xScale = scaleTime({ domain: [Math.min(...data.map((d) => +getX(d))), Math.max(...data.map((d) => +getX(d)))], range: [0, innerWidth] });
  const yScale = scaleLinear({
    domain: [Math.min(...data.map(getY)) - 5, Math.max(...data.map(getY)) + 5],
    range: [innerHeight, 0],
  });

  const { tooltipData, tooltipLeft, tooltipTop, showTooltip, hideTooltip } = useTooltip<Point>();

  const handleMove = useCallback(
    (event: React.TouchEvent<SVGRectElement> | React.MouseEvent<SVGRectElement>) => {
      const point = localPoint(event) ?? { x: 0 };
      const x0 = xScale.invert(point.x - margin.left);
      const index = bisectDate(data, x0, 1);
      const d0 = data[index - 1];
      const d1 = data[index];
      let d = d0;
      if (d1 && +getX(d1) - +x0 < +x0 - +getX(d0)) d = d1;
      showTooltip({ tooltipData: d, tooltipLeft: xScale(getX(d)), tooltipTop: yScale(getY(d)) });
    },
    [data, xScale, yScale, showTooltip, margin.left]
  );

  if (width < 10) return null;
  const gradId = `glow-${color.replace("#", "")}`;

  return (
    <div className="relative">
      <svg width={width} height={height}>
        <LinearGradient id={gradId} from={color} to={color} fromOpacity={0.4} toOpacity={0} />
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
          <path
            d={
              data
                .map((d, i) => `${i === 0 ? "M" : "L"} ${xScale(getX(d))} ${yScale(getY(d))}`)
                .join(" ")
            }
            fill="none"
            stroke={color}
            strokeWidth={2}
          />
          <AxisBottom
            top={innerHeight}
            scale={xScale}
            numTicks={4}
            stroke="#2a2a2a"
            tickStroke="#2a2a2a"
            tickLabelProps={{ fill: "#9c9891", fontSize: 10 }}
          />
          {tooltipData && (
            <g>
              <Line
                from={{ x: tooltipLeft, y: 0 }}
                to={{ x: tooltipLeft, y: innerHeight }}
                stroke={color}
                strokeWidth={1}
                strokeOpacity={0.4}
                pointerEvents="none"
              />
              <circle cx={tooltipLeft} cy={tooltipTop} r={4} fill={color} stroke="#0a0a0a" strokeWidth={2} pointerEvents="none" />
            </g>
          )}
          <Bar
            width={innerWidth}
            height={innerHeight}
            fill="transparent"
            onTouchMove={handleMove}
            onMouseMove={handleMove}
            onMouseLeave={hideTooltip}
          />
        </Group>
      </svg>
      {tooltipData && (
        <TooltipWithBounds left={(tooltipLeft ?? 0) + margin.left} top={(tooltipTop ?? 0) + margin.top} style={tooltipStyles}>
          {tooltipData.value.toFixed(1)} ms
        </TooltipWithBounds>
      )}
    </div>
  );
}
