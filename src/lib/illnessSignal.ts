type Day = {
  date: string;
  restingHeartRate?: number;
  hrv?: number;
  spo2?: number;
  respiratoryRate?: number;
  skinTempDeviation?: number;
};

export type IllnessVital = {
  key: string;
  label: string;
  value?: number;
  baseline?: number;
  z?: number;
  unit: string;
  detail: string;
};

export type IllnessSignal = {
  score: number; // 0 (no signal) .. 100 (strong signal)
  state: "clear" | "watch" | "elevated" | "unknown";
  headline: string;
  vitals: IllnessVital[];
  trend: "rising" | "falling" | "steady" | "unknown";
};

const MIN_DAYS_FOR_BASELINE = 3;

function meanAndStd(values: number[]): { mean: number; std: number } | null {
  if (values.length < MIN_DAYS_FOR_BASELINE) return null;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) };
}

// Each metric contributes a "concern" z-score in the same direction: positive
// = more like you're coming down with something. RHR/respiratory-rate/skin-temp
// rising is concerning; HRV/SpO2 dropping is concerning.
function concernZ(value: number | undefined, baseline: { mean: number; std: number } | null, higherIsConcerning: boolean): number | undefined {
  if (value === undefined || !baseline || baseline.std === 0) return undefined;
  const z = (value - baseline.mean) / baseline.std;
  return higherIsConcerning ? z : -z;
}

function composite(day: Day, baselines: ReturnType<typeof buildBaselines>): number | undefined {
  const zs = [
    concernZ(day.restingHeartRate, baselines.rhr, true),
    concernZ(day.hrv, baselines.hrv, false),
    concernZ(day.spo2, baselines.spo2, false),
    concernZ(day.respiratoryRate, baselines.resp, true),
    concernZ(day.skinTempDeviation, baselines.skinTemp, true),
  ].filter((z): z is number => z !== undefined);
  if (!zs.length) return undefined;
  return zs.reduce((a, b) => a + b, 0) / zs.length;
}

function buildBaselines(priorDays: Day[]) {
  return {
    rhr: meanAndStd(priorDays.map((d) => d.restingHeartRate).filter((v): v is number => typeof v === "number")),
    hrv: meanAndStd(priorDays.map((d) => d.hrv).filter((v): v is number => typeof v === "number")),
    spo2: meanAndStd(priorDays.map((d) => d.spo2).filter((v): v is number => typeof v === "number")),
    resp: meanAndStd(priorDays.map((d) => d.respiratoryRate).filter((v): v is number => typeof v === "number")),
    skinTemp: meanAndStd(priorDays.map((d) => d.skinTempDeviation).filter((v): v is number => typeof v === "number")),
  };
}

function describe(z: number | undefined, value: number | undefined, baseline: number | undefined, unit: string, daysAvailable: number): string {
  if (z === undefined || value === undefined || baseline === undefined) {
    const remaining = MIN_DAYS_FOR_BASELINE - daysAvailable;
    if (remaining <= 0) return "Not enough history yet";
    return `${remaining} more day${remaining === 1 ? "" : "s"} of data needed`;
  }
  return `${value.toFixed(1)}${unit} (baseline ~${baseline.toFixed(1)}${unit})`;
}

// Never returns null — with too little history every vital just reports how
// many more days it needs, same convention as Health Radar, so the section
// always shows instead of silently disappearing.
export function computeIllnessSignal(today: Day, history: Day[]): IllnessSignal {
  const priorDays = history.filter((d) => d.date !== today.date);
  const baselines = buildBaselines(priorDays);

  const rhrDays = priorDays.map((d) => d.restingHeartRate).filter((v): v is number => typeof v === "number").length;
  const hrvDays = priorDays.map((d) => d.hrv).filter((v): v is number => typeof v === "number").length;
  const spo2Days = priorDays.map((d) => d.spo2).filter((v): v is number => typeof v === "number").length;
  const respDays = priorDays.map((d) => d.respiratoryRate).filter((v): v is number => typeof v === "number").length;
  const skinTempDays = priorDays.map((d) => d.skinTempDeviation).filter((v): v is number => typeof v === "number").length;

  const rhrZ = concernZ(today.restingHeartRate, baselines.rhr, true);
  const hrvZ = concernZ(today.hrv, baselines.hrv, false);
  const spo2Z = concernZ(today.spo2, baselines.spo2, false);
  const respZ = concernZ(today.respiratoryRate, baselines.resp, true);
  const skinTempZ = concernZ(today.skinTempDeviation, baselines.skinTemp, true);

  const vitals: IllnessVital[] = [
    { key: "rhr", label: "Resting heart rate", value: today.restingHeartRate, baseline: baselines.rhr?.mean, z: rhrZ, unit: "bpm", detail: describe(rhrZ, today.restingHeartRate, baselines.rhr?.mean, "bpm", rhrDays) },
    { key: "hrv", label: "HRV", value: today.hrv, baseline: baselines.hrv?.mean, z: hrvZ, unit: "ms", detail: describe(hrvZ, today.hrv, baselines.hrv?.mean, "ms", hrvDays) },
    { key: "spo2", label: "Blood oxygen", value: today.spo2, baseline: baselines.spo2?.mean, z: spo2Z, unit: "%", detail: describe(spo2Z, today.spo2, baselines.spo2?.mean, "%", spo2Days) },
    { key: "resp", label: "Respiratory rate", value: today.respiratoryRate, baseline: baselines.resp?.mean, z: respZ, unit: "br/min", detail: describe(respZ, today.respiratoryRate, baselines.resp?.mean, "br/min", respDays) },
    { key: "skinTemp", label: "Skin temperature", value: today.skinTempDeviation, baseline: baselines.skinTemp?.mean, z: skinTempZ, unit: "°C vs baseline", detail: describe(skinTempZ, today.skinTempDeviation, baselines.skinTemp?.mean, "°C", skinTempDays) },
  ];

  const known = vitals.filter((v) => v.z !== undefined);
  const todayComposite = composite(today, baselines);

  if (!known.length || todayComposite === undefined) {
    return {
      score: 0,
      state: "unknown",
      headline: "Not enough history yet to build your baseline.",
      vitals,
      trend: "unknown",
    };
  }

  const score = Math.round(Math.max(0, Math.min(1, (todayComposite + 1) / 4)) * 100);
  const state: IllnessSignal["state"] = todayComposite > 1.5 ? "elevated" : todayComposite > 0.75 ? "watch" : "clear";

  const headline =
    state === "elevated"
      ? "Several vitals are outside your normal range — could be early illness."
      : state === "watch"
        ? "A few vitals are drifting from baseline. Worth watching."
        : "Vitals are in line with your normal range.";

  // Trend: composite score for each of the last few days that has enough
  // data, then compare the earliest to the latest to say which way it's moving.
  const recentComposites = history
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-4)
    .map((d) => composite(d, baselines))
    .filter((v): v is number => v !== undefined);

  let trend: IllnessSignal["trend"] = "unknown";
  if (recentComposites.length >= 2) {
    const delta = recentComposites[recentComposites.length - 1] - recentComposites[0];
    trend = delta > 0.4 ? "rising" : delta < -0.4 ? "falling" : "steady";
  }

  return { score, state, headline, vitals, trend };
}
