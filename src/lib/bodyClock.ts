type SleepStage = { type: string; startTime: string; endTime: string };
type Day = { sleepStages?: SleepStage[] };

export type ClockPhase = {
  key: string;
  label: string;
  startMinutes: number;
  endMinutes: number;
  // Single-hue intensity (0-1) rather than a distinct color per phase — the
  // biological night is the brightest, everything else recedes from it.
  intensity: number;
};

export type BodyClock = {
  bedTimeMinutes: number;
  wakeTimeMinutes: number;
  bedTimeLabel: string;
  wakeTimeLabel: string;
  phases: ClockPhase[];
  nights: number;
};

function minutesOfDay(iso: string): number {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

// Circular mean: time-of-day wraps at midnight, so a plain average of
// e.g. 23:30 and 00:30 would wrongly land on noon. Averaging unit vectors
// around the 24h clock avoids that.
function circularMeanMinutes(values: number[]): number | null {
  if (!values.length) return null;
  let sumSin = 0;
  let sumCos = 0;
  for (const m of values) {
    const angle = (m / 1440) * 2 * Math.PI;
    sumSin += Math.sin(angle);
    sumCos += Math.cos(angle);
  }
  const meanAngle = Math.atan2(sumSin / values.length, sumCos / values.length);
  const mean = (meanAngle / (2 * Math.PI)) * 1440;
  return ((mean % 1440) + 1440) % 1440;
}

export function formatMinutes(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = Math.round(wrapped % 60);
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function computeBodyClock(history: Day[]): BodyClock | null {
  const bedTimes: number[] = [];
  const wakeTimes: number[] = [];

  for (const day of history) {
    const stages = day.sleepStages;
    if (!stages || stages.length === 0) continue;
    const start = stages.reduce((a, b) => (a.startTime < b.startTime ? a : b));
    const end = stages.reduce((a, b) => (a.endTime > b.endTime ? a : b));
    bedTimes.push(minutesOfDay(start.startTime));
    wakeTimes.push(minutesOfDay(end.endTime));
  }

  if (bedTimes.length === 0) return null;

  const bedTimeMinutes = circularMeanMinutes(bedTimes)!;
  const wakeTimeMinutes = circularMeanMinutes(wakeTimes)!;

  // Wake time is "after" bed time on the 24h wheel — walk forward from bed
  // time until we pass it, so downstream phase math never goes negative.
  const wakeAfterBed = wakeTimeMinutes < bedTimeMinutes ? wakeTimeMinutes + 1440 : wakeTimeMinutes;

  const phases: ClockPhase[] = [
    { key: "night", label: "Biological night", startMinutes: bedTimeMinutes, endMinutes: wakeAfterBed, intensity: 0.9 },
    { key: "light", label: "Morning light window", startMinutes: wakeAfterBed, endMinutes: wakeAfterBed + 60, intensity: 0.55 },
    { key: "peak", label: "Focus peak", startMinutes: wakeAfterBed + 120, endMinutes: wakeAfterBed + 300, intensity: 0.7 },
    { key: "exercise", label: "Exercise-friendly window", startMinutes: wakeAfterBed + 240, endMinutes: wakeAfterBed + 600, intensity: 0.35 },
    { key: "winddown", label: "Wind-down", startMinutes: bedTimeMinutes + 1440 - 90, endMinutes: bedTimeMinutes + 1440, intensity: 0.5 },
  ];

  return {
    bedTimeMinutes,
    wakeTimeMinutes,
    bedTimeLabel: formatMinutes(bedTimeMinutes),
    wakeTimeLabel: formatMinutes(wakeTimeMinutes),
    phases,
    nights: bedTimes.length,
  };
}
