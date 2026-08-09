type SleepStage = { type: string; startTime: string; endTime: string };

export type SleepFragmentation = {
  totalAwakeMinutes: number;
  disruptionCount: number;
  description: string;
};

export function computeSleepFragmentation(stages: SleepStage[]): SleepFragmentation | null {
  if (!stages.length) return null;

  const ordered = [...stages].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const awakeStages = ordered.filter((s) => s.type === "AWAKE");
  if (!awakeStages.length) {
    return { totalAwakeMinutes: 0, disruptionCount: 0, description: "No awakenings — an unbroken night." };
  }

  const totalAwakeMinutes = Math.round(
    awakeStages.reduce((sum, s) => sum + (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()), 0) / 60000
  );

  // The very first stage, if AWAKE, is sleep-onset latency (falling asleep),
  // not a disruption of already-started sleep — don't count it as one.
  const disruptions = ordered[0]?.type === "AWAKE" ? awakeStages.length - 1 : awakeStages.length;

  const description =
    disruptions <= 0
      ? `${totalAwakeMinutes} min awake, mostly settling in before sleep.`
      : `${totalAwakeMinutes} min awake, concentrated into ${disruptions} disruption${disruptions === 1 ? "" : "s"}.`;

  return { totalAwakeMinutes, disruptionCount: Math.max(disruptions, 0), description };
}
