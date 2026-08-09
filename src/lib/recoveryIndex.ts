type Sample = { t: string; v: number };
type SleepStage = { type: string; startTime: string; endTime: string };

export type RecoveryIndex = {
  nadirTime: string;
  nadirBpm: number;
  settlingMinutes: number;
  recoveryIndexMinutes: number;
};

function rollingMedian(values: number[], window: number): number[] {
  const half = Math.floor(window / 2);
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - half), Math.min(values.length, i + half + 1)).slice().sort((a, b) => a - b);
    return slice[Math.floor(slice.length / 2)];
  });
}

export function computeRecoveryIndex(heartRateSeries: Sample[], sleepStages: SleepStage[]): RecoveryIndex | null {
  if (!heartRateSeries.length || !sleepStages.length) return null;

  const sleepStart = sleepStages.reduce((a, b) => (a.startTime < b.startTime ? a : b)).startTime;
  const wakeTime = sleepStages.reduce((a, b) => (a.endTime > b.endTime ? a : b)).endTime;

  const inSleep = heartRateSeries
    .filter((s) => s.t >= sleepStart && s.t <= wakeTime)
    .sort((a, b) => a.t.localeCompare(b.t));

  if (inSleep.length < 5) return null;

  const smoothed = rollingMedian(
    inSleep.map((s) => s.v),
    5
  );

  let nadirIdx = 0;
  for (let i = 1; i < smoothed.length; i++) {
    if (smoothed[i] < smoothed[nadirIdx]) nadirIdx = i;
  }

  const nadirTime = inSleep[nadirIdx].t;
  const nadirBpm = Math.round(smoothed[nadirIdx]);

  const settlingMinutes = Math.round((new Date(nadirTime).getTime() - new Date(sleepStart).getTime()) / 60000);
  const recoveryIndexMinutes = Math.round((new Date(wakeTime).getTime() - new Date(nadirTime).getTime()) / 60000);

  return { nadirTime, nadirBpm, settlingMinutes, recoveryIndexMinutes };
}
