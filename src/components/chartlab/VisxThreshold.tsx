"use client";

import { Threshold } from "@visx/threshold";
import { scaleTime, scaleLinear } from "@visx/scale";
import { curveMonotoneX } from "@visx/curve";
import { GridRows } from "@visx/grid";
import { AxisLeft } from "@visx/axis";
import { Group } from "@visx/group";

type Point = { date: Date; value: number };

export function VisxThreshold({
  data,
  width,
  height,
  average,
  above,
  below,
}: {
  data: Point[];
  width: number;
  height: number;
  average: number;
  above: string;
  below: string;
}) {
  if (width < 10) return null;
  const margin = { top: 12, right: 12, bottom: 8, left: 32 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const xScale = scaleTime({ domain: [Math.min(...data.map((d) => +d.date)), Math.max(...data.map((d) => +d.date))], range: [0, innerWidth] });
  const yScale = scaleLinear({
    domain: [Math.min(...data.map((d) => d.value)) - 5, Math.max(...data.map((d) => d.value)) + 5],
    range: [innerHeight, 0],
  });

  return (
    <svg width={width} height={height}>
      <Group left={margin.left} top={margin.top}>
        <GridRows scale={yScale} width={innerWidth} stroke="#2a2a2a" strokeDasharray="2,2" numTicks={4} />
        <AxisLeft scale={yScale} numTicks={3} stroke="#2a2a2a" tickStroke="#2a2a2a" tickLabelProps={{ fill: "#9c9891", fontSize: 10 }} />
        <line
          x1={0}
          x2={innerWidth}
          y1={yScale(average)}
          y2={yScale(average)}
          stroke="#9c9891"
          strokeWidth={1}
          strokeDasharray="3,3"
        />
        <Threshold<Point>
          id="threshold"
          data={data}
          x={(d: Point) => xScale(d.date) ?? 0}
          y0={(d: Point) => yScale(d.value) ?? 0}
          y1={() => yScale(average) ?? 0}
          clipAboveTo={0}
          clipBelowTo={innerHeight}
          curve={curveMonotoneX}
          belowAreaProps={{ fill: below, fillOpacity: 0.5 }}
          aboveAreaProps={{ fill: above, fillOpacity: 0.5 }}
        />
      </Group>
    </svg>
  );
}
