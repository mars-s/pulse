"use client";

import { LinePath, AreaClosed } from "@visx/shape";
import { LinearGradient } from "@visx/gradient";
import { scaleTime, scaleLinear } from "@visx/scale";
import { curveNatural } from "@visx/curve";

type Point = { date: Date; value: number };

export function VisxSparkline({ data, width, height, color }: { data: Point[]; width: number; height: number; color: string }) {
  if (width < 10) return null;
  const xScale = scaleTime({ domain: [Math.min(...data.map((d) => +d.date)), Math.max(...data.map((d) => +d.date))], range: [4, width - 4] });
  const yScale = scaleLinear({ domain: [Math.min(...data.map((d) => d.value)), Math.max(...data.map((d) => d.value))], range: [height - 4, 4] });
  const gradId = `spark-${color.replace("#", "")}`;

  return (
    <svg width={width} height={height}>
      <LinearGradient id={gradId} from={color} to={color} fromOpacity={0.25} toOpacity={0} />
      <AreaClosed<Point>
        data={data}
        x={(d) => xScale(d.date) ?? 0}
        y={(d) => yScale(d.value) ?? 0}
        yScale={yScale}
        curve={curveNatural}
        fill={`url(#${gradId})`}
      />
      <LinePath<Point>
        data={data}
        x={(d) => xScale(d.date) ?? 0}
        y={(d) => yScale(d.value) ?? 0}
        curve={curveNatural}
        stroke={color}
        strokeWidth={1.5}
      />
    </svg>
  );
}
