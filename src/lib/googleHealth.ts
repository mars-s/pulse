const BASE = "https://health.googleapis.com/v4";

async function call(accessToken: string, path: string, init?: RequestInit) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
  });
  if (!res.ok) {
    throw new Error(`${path} failed: ${res.status} ${await res.text()}`);
  }
  return res.json();
}

function list(accessToken: string, dataType: string, filter: string) {
  const params = new URLSearchParams({ filter, pageSize: "500" });
  return call(accessToken, `/users/me/dataTypes/${dataType}/dataPoints?${params}`);
}

// ponytail: field mapping below is our best read of a sparsely-documented,
// 5-month-old API. `raw` carries every response verbatim — check it after a
// live sync and adjust the mapped fields in fetchDailySnapshot() if wrong.

async function fetchSteps(accessToken: string, date: string) {
  const next = nextDay(date);
  return list(
    accessToken,
    "steps",
    `steps.interval.start_time >= "${date}T00:00:00Z" AND steps.interval.start_time < "${next}T00:00:00Z"`
  );
}

async function fetchActiveMinutes(accessToken: string, date: string) {
  const next = nextDay(date);
  return list(
    accessToken,
    "active-minutes",
    `active_minutes.interval.start_time >= "${date}T00:00:00Z" AND active_minutes.interval.start_time < "${next}T00:00:00Z"`
  );
}

async function fetchRestingHeartRate(accessToken: string, date: string) {
  const next = nextDay(date);
  return list(
    accessToken,
    "daily-resting-heart-rate",
    `daily_resting_heart_rate.date >= "${date}" AND daily_resting_heart_rate.date < "${next}"`
  );
}

async function fetchHrv(accessToken: string, date: string) {
  const next = nextDay(date);
  return list(
    accessToken,
    "heart-rate-variability",
    `heart_rate_variability.sample_time.civil_time >= "${date}" AND heart_rate_variability.sample_time.civil_time < "${next}"`
  );
}

async function fetchSpo2(accessToken: string, date: string) {
  const next = nextDay(date);
  return list(
    accessToken,
    "oxygen-saturation",
    `oxygen_saturation.sample_time.civil_time >= "${date}" AND oxygen_saturation.sample_time.civil_time < "${next}"`
  );
}

async function fetchSleep(accessToken: string, date: string) {
  const next = nextDay(date);
  return list(
    accessToken,
    "sleep",
    `sleep.interval.civil_end_time >= "${date}" AND sleep.interval.civil_end_time < "${next}"`
  );
}

function nextDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return dt.toISOString().slice(0, 10);
}

export type Sample = { t: string; v: number };
export type SleepStage = { type: string; startTime: string; endTime: string };
export type HourlyCount = { hour: number; count: number };

export type DailyHealthSnapshot = {
  restingHeartRate?: number;
  hrv?: number;
  spo2?: number;
  sleepScore?: number;
  sleepMinutes?: number;
  steps?: number;
  activeMinutes?: number;
  hrvSeries: Sample[];
  spo2Series: Sample[];
  sleepStages: SleepStage[];
  stepsHourly: HourlyCount[];
  raw: Record<string, unknown>;
};

async function safe<T>(label: string, p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    console.error(`${label} failed:`, e instanceof Error ? e.message : e);
    return null;
  }
}

export async function fetchDailySnapshot(
  accessToken: string,
  date: string
): Promise<DailyHealthSnapshot> {
  const [steps, activeMinutes, restingHr, hrv, spo2, sleep] = await Promise.all([
    safe("steps", fetchSteps(accessToken, date)),
    safe("activeMinutes", fetchActiveMinutes(accessToken, date)),
    safe("restingHeartRate", fetchRestingHeartRate(accessToken, date)),
    safe("hrv", fetchHrv(accessToken, date)),
    safe("spo2", fetchSpo2(accessToken, date)),
    safe("sleep", fetchSleep(accessToken, date)),
  ]);

  const stepsCount = (steps?.dataPoints ?? []).reduce(
    (sum: number, p: { steps?: { count?: string } }) => sum + Number(p.steps?.count ?? 0),
    0
  );

  const activeMinutesSum = (activeMinutes?.dataPoints ?? []).reduce(
    (sum: number, p: { activeMinutes?: { activeMinutesByActivityLevel?: { activeMinutes?: string }[] } }) =>
      sum +
      (p.activeMinutes?.activeMinutesByActivityLevel ?? []).reduce(
        (s: number, l: { activeMinutes?: string }) => s + Number(l.activeMinutes ?? 0),
        0
      ),
    0
  );

  const rhrRaw = restingHr?.dataPoints?.[0]?.dailyRestingHeartRate?.beatsPerMinute;
  const rhr = rhrRaw !== undefined ? Number(rhrRaw) : undefined;

  const hrvValues = (hrv?.dataPoints ?? [])
    .map(
      (p: { heartRateVariability?: { rootMeanSquareOfSuccessiveDifferencesMilliseconds?: number } }) =>
        p.heartRateVariability?.rootMeanSquareOfSuccessiveDifferencesMilliseconds
    )
    .filter((v: number | undefined): v is number => typeof v === "number");
  const hrvAvg = hrvValues.length
    ? hrvValues.reduce((a: number, b: number) => a + b, 0) / hrvValues.length
    : undefined;

  const spo2Values = (spo2?.dataPoints ?? [])
    .map((p: { oxygenSaturation?: { percentage?: number } }) => p.oxygenSaturation?.percentage)
    .filter((v: number | undefined): v is number => typeof v === "number");
  const spo2Avg = spo2Values.length
    ? spo2Values.reduce((a: number, b: number) => a + b, 0) / spo2Values.length
    : undefined;

  const sleepSummary = sleep?.dataPoints?.[0]?.sleep?.summary;
  const minutesAsleep = sleepSummary?.minutesAsleep !== undefined ? Number(sleepSummary.minutesAsleep) : undefined;
  const minutesInSleepPeriod =
    sleepSummary?.minutesInSleepPeriod !== undefined ? Number(sleepSummary.minutesInSleepPeriod) : undefined;
  const sleepMinutes = minutesAsleep;
  // Google doesn't return a sleep score directly; derive one from efficiency (time asleep / time in bed).
  const sleepScore =
    minutesAsleep !== undefined && minutesInSleepPeriod
      ? Math.round((minutesAsleep / minutesInSleepPeriod) * 100)
      : undefined;

  const hrvSeries: Sample[] = (hrv?.dataPoints ?? [])
    .map((p: { heartRateVariability?: { sampleTime?: { physicalTime?: string }; rootMeanSquareOfSuccessiveDifferencesMilliseconds?: number } }) => ({
      t: p.heartRateVariability?.sampleTime?.physicalTime,
      v: p.heartRateVariability?.rootMeanSquareOfSuccessiveDifferencesMilliseconds,
    }))
    .filter((s: { t?: string; v?: number }): s is Sample => typeof s.t === "string" && typeof s.v === "number")
    .sort((a: Sample, b: Sample) => a.t.localeCompare(b.t));

  const spo2Series: Sample[] = (spo2?.dataPoints ?? [])
    .map((p: { oxygenSaturation?: { sampleTime?: { physicalTime?: string }; percentage?: number } }) => ({
      t: p.oxygenSaturation?.sampleTime?.physicalTime,
      v: p.oxygenSaturation?.percentage,
    }))
    .filter((s: { t?: string; v?: number }): s is Sample => typeof s.t === "string" && typeof s.v === "number")
    .sort((a: Sample, b: Sample) => a.t.localeCompare(b.t));

  const sleepStages: SleepStage[] = (sleep?.dataPoints?.[0]?.sleep?.stages ?? [])
    .map((s: { type?: string; startTime?: string; endTime?: string }) => ({
      type: s.type,
      startTime: s.startTime,
      endTime: s.endTime,
    }))
    .filter((s: SleepStage) => s.type && s.startTime && s.endTime);

  const stepsByHour = new Map<number, number>();
  for (const p of steps?.dataPoints ?? []) {
    const start = p.steps?.interval?.startTime;
    const count = Number(p.steps?.count ?? 0);
    if (!start || !count) continue;
    const hour = new Date(start).getUTCHours();
    stepsByHour.set(hour, (stepsByHour.get(hour) ?? 0) + count);
  }
  const stepsHourly: HourlyCount[] = Array.from(stepsByHour.entries())
    .map(([hour, count]) => ({ hour, count }))
    .sort((a, b) => a.hour - b.hour);

  return {
    restingHeartRate: rhr,
    hrv: hrvAvg,
    spo2: spo2Avg,
    sleepScore,
    sleepMinutes,
    steps: stepsCount,
    activeMinutes: activeMinutesSum,
    hrvSeries,
    spo2Series,
    sleepStages,
    stepsHourly,
    raw: { steps, activeMinutes, restingHr, hrv, spo2, sleep },
  };
}
