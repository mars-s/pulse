import { formatMinutes, type BodyClock } from "@/lib/bodyClock";

export type Cutoffs = {
  caffeineCutoff: string;
  workoutCutoff: string;
  windDownStart: string;
  napCutoff: string;
};

// ponytail: same heuristic-not-science caveat as computeRecommendations —
// these are reasonable defaults (caffeine's ~6h half-life, exercise-induced
// core temp/adrenaline settling before bed, a nap window that shouldn't eat
// into nighttime sleep pressure), not personalized physiology.
export function computeCutoffs(bodyClock: BodyClock | null, lowSleep: boolean): Cutoffs {
  if (!bodyClock) {
    const caffeineHour = lowSleep ? 11 : 14;
    return {
      caffeineCutoff: formatMinutes(caffeineHour * 60),
      workoutCutoff: formatMinutes(19 * 60),
      windDownStart: formatMinutes(21 * 60),
      napCutoff: formatMinutes(15 * 60),
    };
  }

  const { bedTimeMinutes, wakeTimeMinutes } = bodyClock;
  const bed = bedTimeMinutes < wakeTimeMinutes ? bedTimeMinutes + 1440 : bedTimeMinutes;

  return {
    caffeineCutoff: formatMinutes(bed - (lowSleep ? 10 : 8) * 60),
    workoutCutoff: formatMinutes(bed - 3 * 60),
    windDownStart: formatMinutes(bed - 90),
    napCutoff: formatMinutes(wakeTimeMinutes + 8 * 60),
  };
}
