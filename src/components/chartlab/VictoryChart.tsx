"use client";

import { VictoryChart, VictoryArea, VictoryAxis, VictoryTheme } from "victory";

type Point = { date: Date; value: number };

export function VictoryHrv({ data, color }: { data: Point[]; color: string }) {
  return (
    <VictoryChart theme={VictoryTheme.clean} height={220} padding={{ top: 12, bottom: 30, left: 36, right: 12 }}>
      <VictoryAxis
        dependentAxis
        style={{
          axis: { stroke: "#2a2a2a" },
          tickLabels: { fill: "#9c9891", fontSize: 10 },
          grid: { stroke: "#2a2a2a", strokeDasharray: "2,2" },
        }}
      />
      <VictoryAxis
        tickFormat={(t) => `${String(new Date(t).getHours()).padStart(2, "0")}:00`}
        style={{ axis: { stroke: "#2a2a2a" }, tickLabels: { fill: "#9c9891", fontSize: 10 } }}
      />
      <VictoryArea
        data={data}
        x="date"
        y="value"
        interpolation="natural"
        style={{ data: { fill: color, fillOpacity: 0.2, stroke: color, strokeWidth: 2 } }}
      />
    </VictoryChart>
  );
}
