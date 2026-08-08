export type Recommendations = {
  readiness: number; // 0-100
  caffeineCutoff: string; // e.g. "1:00 PM"
  recommendedWorkHours: number;
  breakEveryMinutes: number;
  summary: string;
};

// ponytail: simple weighted heuristic, not a validated physiological model.
// Tune weights once you have a few weeks of real data to compare against
// how you actually feel.
export function computeRecommendations(day: {
  hrv?: number;
  restingHeartRate?: number;
  sleepScore?: number;
  sleepMinutes?: number;
}): Recommendations {
  const sleepScore = day.sleepScore ?? 70;
  const sleepHours = (day.sleepMinutes ?? 420) / 60;
  const hrv = day.hrv ?? 50;
  const rhr = day.restingHeartRate ?? 60;

  // Rough baselines; readiness rewards good sleep + high HRV + low RHR.
  const sleepComponent = Math.min(sleepScore, 100);
  const hrvComponent = Math.min((hrv / 80) * 100, 100);
  const rhrComponent = Math.max(0, 100 - (rhr - 50) * 2);

  const readiness = Math.round(
    sleepComponent * 0.45 + hrvComponent * 0.35 + rhrComponent * 0.2
  );

  const lowSleep = sleepHours < 6.5;
  const caffeineCutoffHour = lowSleep ? 11 : 14; // earlier cutoff after bad sleep
  const caffeineCutoff = formatHour(caffeineCutoffHour);

  const recommendedWorkHours = readiness >= 75 ? 8 : readiness >= 50 ? 6 : 4;
  const breakEveryMinutes = readiness >= 75 ? 90 : readiness >= 50 ? 60 : 40;

  const summary =
    readiness >= 75
      ? "You're primed. Push the hard tasks today."
      : readiness >= 50
      ? "Moderate recovery. Pace yourself, protect your breaks."
      : "Low recovery. Prioritize rest and keep the day light.";

  return { readiness, caffeineCutoff, recommendedWorkHours, breakEveryMinutes, summary };
}

function formatHour(hour24: number): string {
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:00 ${period}`;
}
