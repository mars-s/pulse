import { describe, it, expect } from "vitest";
import { computeBodyClock, formatMinutes } from "./bodyClock";

function stage(startTime: string, endTime: string) {
  return { type: "LIGHT", startTime, endTime };
}

describe("computeBodyClock", () => {
  it("returns null with no sleep history", () => {
    expect(computeBodyClock([])).toBeNull();
    expect(computeBodyClock([{}])).toBeNull();
  });

  it("takes the circular mean of bedtimes that wrap midnight — not a naive average", () => {
    // 23:30 and 00:30 naively average to noon (12:00); circularly they
    // should land on 00:00, the actual midpoint of a near-midnight sleep.
    const history = [
      { sleepStages: [stage("2026-01-01T23:30:00Z", "2026-01-02T06:00:00Z")] },
      { sleepStages: [stage("2026-01-02T00:30:00Z", "2026-01-02T06:00:00Z")] },
    ];
    const clock = computeBodyClock(history)!;
    expect(clock.bedTimeMinutes).toBeCloseTo(0, 0);
    expect(clock.bedTimeLabel).toBe("12:00 AM");
  });

  it("uses the earliest stage as bedtime and latest as wake across multiple stages", () => {
    const history = [
      {
        sleepStages: [
          stage("2026-01-01T22:00:00Z", "2026-01-01T22:30:00Z"),
          stage("2026-01-01T23:00:00Z", "2026-01-02T06:00:00Z"),
        ],
      },
    ];
    const clock = computeBodyClock(history)!;
    expect(clock.bedTimeMinutes).toBe(22 * 60);
    expect(clock.wakeTimeMinutes).toBe(6 * 60);
  });

  it("counts nights and skips days with no sleep stages", () => {
    const history = [
      { sleepStages: [stage("2026-01-01T23:00:00Z", "2026-01-02T06:00:00Z")] },
      {},
      { sleepStages: [] },
      { sleepStages: [stage("2026-01-02T23:00:00Z", "2026-01-03T06:00:00Z")] },
    ];
    const clock = computeBodyClock(history)!;
    expect(clock.nights).toBe(2);
  });

  it("places the night phase from bedtime forward to wake, wrapping past midnight", () => {
    const history = [{ sleepStages: [stage("2026-01-01T23:00:00Z", "2026-01-02T06:00:00Z")] }];
    const clock = computeBodyClock(history)!;
    const night = clock.phases.find((p) => p.key === "night")!;
    expect(night.startMinutes).toBe(23 * 60);
    expect(night.endMinutes).toBe(6 * 60 + 1440); // wake wrapped past midnight
  });
});

describe("formatMinutes", () => {
  it("formats midnight and noon correctly", () => {
    expect(formatMinutes(0)).toBe("12:00 AM");
    expect(formatMinutes(12 * 60)).toBe("12:00 PM");
  });

  it("wraps minutes outside 0-1440 back into a valid time of day", () => {
    expect(formatMinutes(-30)).toBe("11:30 PM");
    expect(formatMinutes(1440 + 90)).toBe("1:30 AM");
  });

  it("formats a normal afternoon time", () => {
    expect(formatMinutes(14 * 60 + 45)).toBe("2:45 PM");
  });
});
