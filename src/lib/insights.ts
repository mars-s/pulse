export function baselineAverage(values: (number | undefined)[]): number | null {
  const nums = values.filter((v): v is number => typeof v === "number");
  if (nums.length < 2) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

export function percentVsBaseline(value: number | undefined, baseline: number | null): number | null {
  if (value === undefined || baseline === null || baseline === 0) return null;
  return Math.round(((value - baseline) / baseline) * 100);
}

export function compareLine(
  label: string,
  value: number | undefined,
  baseline: number | null,
  goodDirection: "up" | "down" = "up"
): string {
  const pct = percentVsBaseline(value, baseline);
  if (pct === null || Math.abs(pct) < 3) return `In line with your recent ${label} average.`;
  const higher = pct > 0;
  const word = higher ? "higher" : "lower";
  const sentiment = higher === (goodDirection === "up") ? "good sign" : "worth watching";
  return `${Math.abs(pct)}% ${word} than usual — a ${sentiment}.`;
}

export function stateWord(score: number): string {
  if (score >= 85) return "Optimal";
  if (score >= 70) return "Good";
  if (score >= 50) return "Fair";
  return "Low";
}
