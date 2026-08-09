type Day = { restingHeartRate?: number; hrv?: number; spo2?: number };

export type VitalStatus = "elevated" | "low" | "normal" | "unknown";

export type RadarVital = {
  key: string;
  label: string;
  value?: number;
  baseline?: number;
  status: VitalStatus;
  detail: string;
};

export type HealthRadar = {
  vitals: RadarVital[];
  flaggedCount: number;
  total: number;
};

const MIN_NIGHTS_FOR_BASELINE = 3;

function meanAndStd(values: number[]): { mean: number; std: number } | null {
  if (values.length < MIN_NIGHTS_FOR_BASELINE) return null; // not enough nights for a meaningful baseline
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) };
}

// higherIsConcerning: true when an elevated value is the flag-worthy direction
// (RHR); false when a drop is the flag-worthy direction (HRV, SpO2).
function classify(value: number | undefined, baseline: { mean: number; std: number } | null, higherIsConcerning: boolean): { status: VitalStatus; z?: number } {
  if (value === undefined || !baseline || baseline.std === 0) return { status: "unknown" };
  const z = (value - baseline.mean) / baseline.std;
  const threshold = 1.5;
  if (higherIsConcerning ? z > threshold : z < -threshold) {
    return { status: higherIsConcerning ? "elevated" : "low", z };
  }
  return { status: "normal", z };
}

export function computeHealthRadar(today: Day, priorDays: Day[]): HealthRadar {
  const rhrValues = priorDays.map((d) => d.restingHeartRate).filter((v): v is number => typeof v === "number");
  const hrvValues = priorDays.map((d) => d.hrv).filter((v): v is number => typeof v === "number");
  const spo2Values = priorDays.map((d) => d.spo2).filter((v): v is number => typeof v === "number");

  const rhrBaseline = meanAndStd(rhrValues);
  const hrvBaseline = meanAndStd(hrvValues);
  const spo2Baseline = meanAndStd(spo2Values);

  const rhr = classify(today.restingHeartRate, rhrBaseline, true);
  const hrv = classify(today.hrv, hrvBaseline, false);
  const spo2 = classify(today.spo2, spo2Baseline, false);

  const vitals: RadarVital[] = [
    {
      key: "rhr",
      label: "Resting heart rate",
      value: today.restingHeartRate,
      baseline: rhrBaseline?.mean,
      status: rhr.status,
      detail: describe(rhr.status, rhrBaseline?.mean, today.restingHeartRate, "bpm", rhrValues.length),
    },
    {
      key: "hrv",
      label: "HRV",
      value: today.hrv,
      baseline: hrvBaseline?.mean,
      status: hrv.status,
      detail: describe(hrv.status, hrvBaseline?.mean, today.hrv, "ms", hrvValues.length),
    },
    {
      key: "spo2",
      label: "Blood oxygen",
      value: today.spo2,
      baseline: spo2Baseline?.mean,
      status: spo2.status,
      detail: describe(spo2.status, spo2Baseline?.mean, today.spo2, "%", spo2Values.length),
    },
  ];

  const known = vitals.filter((v) => v.status !== "unknown");
  const flaggedCount = vitals.filter((v) => v.status === "elevated" || v.status === "low").length;

  return { vitals, flaggedCount, total: known.length };
}

function describe(status: VitalStatus, baseline: number | undefined, value: number | undefined, unit: string, nightsAvailable: number): string {
  if (status === "unknown" || baseline === undefined || value === undefined) {
    const remaining = MIN_NIGHTS_FOR_BASELINE - nightsAvailable;
    if (remaining <= 0) return "Not enough history yet";
    return `${remaining} more day${remaining === 1 ? "" : "s"} of data needed`;
  }
  if (status === "normal") return `In your normal range (~${Math.round(baseline)}${unit})`;
  const diff = Math.abs(value - baseline);
  return `${status === "elevated" ? "+" : "-"}${diff.toFixed(1)}${unit} vs your ~${Math.round(baseline)}${unit} baseline`;
}
