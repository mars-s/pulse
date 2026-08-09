// Shared shape for the `getHealthData` chat tool — the API route (server)
// produces this, ChatWindow (client) renders it. Kept dependency-free (no
// zod import here) so it's safe to import from a client component.

export type Sample = { t: string; v: number };
export type SleepStage = { type: string; startTime: string; endTime: string };
export type SleepSession = {
  label: string;
  stages: SleepStage[];
  startTime: string;
  endTime: string;
  minutesAsleep?: number;
  minutesInPeriod?: number;
  sleepScore?: number;
};
export type HourlyCount = { hour: number; count: number };

export type HealthDataTrendRow = {
  date: string;
  restingHeartRate?: number;
  hrv?: number;
  spo2?: number;
  sleepScore?: number;
  sleepMinutes?: number;
  steps?: number;
  activeMinutes?: number;
  respiratoryRate?: number;
  skinTempDeviation?: number;
};

export type HealthDataDetail = HealthDataTrendRow & {
  hrvSeries?: Sample[];
  spo2Series?: Sample[];
  heartRateSeries?: Sample[];
  sleepSessions?: SleepSession[];
  stepsHourly?: HourlyCount[];
};

export type HealthDataResult = {
  trend: HealthDataTrendRow[];
  detail?: HealthDataDetail;
};
