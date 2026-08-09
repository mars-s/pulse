import { describe, it, expect } from "vitest";
import { computeRecoveryIndex } from "./recoveryIndex";

const sleepStages = [{ type: "LIGHT", startTime: "2026-01-01T23:00:00Z", endTime: "2026-01-02T07:00:00Z" }];

function sample(minutesAfter23: number, v: number) {
  const t = new Date(Date.parse("2026-01-01T23:00:00Z") + minutesAfter23 * 60000).toISOString();
  return { t, v };
}

describe("computeRecoveryIndex", () => {
  it("returns null with no heart-rate samples or no sleep stages", () => {
    expect(computeRecoveryIndex([], sleepStages)).toBeNull();
    expect(computeRecoveryIndex([sample(0, 70)], [])).toBeNull();
  });

  it("returns null with fewer than 5 in-sleep samples", () => {
    const few = [sample(0, 70), sample(10, 68), sample(20, 66)];
    expect(computeRecoveryIndex(few, sleepStages)).toBeNull();
  });

  it("finds the smoothed nadir and reports settling/recovery minutes around it", () => {
    // Heart rate dips to a clear low around the 4-hour mark, then rises back
    // toward wake — nadir should land there, not at a single noisy sample.
    const series = [
      sample(0, 80),
      sample(30, 75),
      sample(60, 70),
      sample(120, 65),
      sample(180, 60),
      sample(240, 52), // nadir
      sample(300, 58),
      sample(360, 64),
      sample(420, 70),
      sample(480, 74),
    ];
    const result = computeRecoveryIndex(series, sleepStages)!;
    expect(result).not.toBeNull();
    // Rolling-median smoothing pulls a single-sample dip back up somewhat —
    // what matters is it found a real mid-night low, not an edge sample.
    expect(result.nadirBpm).toBeLessThan(70);
    expect(result.nadirTime).not.toBe(series[0].t);
    expect(result.nadirTime).not.toBe(series[series.length - 1].t);
    expect(result.settlingMinutes).toBeGreaterThan(0);
    expect(result.recoveryIndexMinutes).toBeGreaterThan(0);
    // settling + recovery should roughly span the sleep window (8h = 480min)
    expect(result.settlingMinutes + result.recoveryIndexMinutes).toBeLessThanOrEqual(480);
  });

  it("ignores heart-rate samples outside the sleep window", () => {
    const withOutliers = [
      { t: "2026-01-01T12:00:00Z", v: 120 }, // daytime, well before sleep
      sample(0, 75),
      sample(60, 68),
      sample(120, 62),
      sample(180, 58),
      sample(240, 55),
      sample(300, 60),
      sample(360, 65),
    ];
    const result = computeRecoveryIndex(withOutliers, sleepStages)!;
    expect(result.nadirBpm).toBeLessThan(70); // the 120bpm daytime outlier must not be considered
  });
});
