import { demoDays } from "@/lib/demoData";

// Shared dataset across every chart-library variant on the lab page, so the
// comparison is fair: today's real overnight HRV samples.
export const sample = demoDays.at(-1)!.hrvSeries!.map((d) => ({
  date: new Date(d.t),
  value: d.v,
}));

export const sampleAvg = sample.reduce((a, b) => a + b.value, 0) / sample.length;
