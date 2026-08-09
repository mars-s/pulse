import { describe, it, expect } from "vitest";
import { computeSleepFragmentation } from "./sleepFragmentation";

describe("computeSleepFragmentation", () => {
  it("returns null for no stages", () => {
    expect(computeSleepFragmentation([])).toBeNull();
  });

  it("reports an unbroken night when there are no AWAKE stages", () => {
    const result = computeSleepFragmentation([
      { type: "LIGHT", startTime: "2026-01-01T23:00:00Z", endTime: "2026-01-02T06:00:00Z" },
    ]);
    expect(result).toEqual({
      totalAwakeMinutes: 0,
      disruptionCount: 0,
      description: "No awakenings — an unbroken night.",
    });
  });

  it("does not count a leading AWAKE stage (sleep-onset latency) as a disruption", () => {
    const result = computeSleepFragmentation([
      { type: "AWAKE", startTime: "2026-01-01T23:00:00Z", endTime: "2026-01-01T23:10:00Z" },
      { type: "LIGHT", startTime: "2026-01-01T23:10:00Z", endTime: "2026-01-02T06:00:00Z" },
    ]);
    expect(result!.disruptionCount).toBe(0);
    expect(result!.totalAwakeMinutes).toBe(10);
    expect(result!.description).toContain("mostly settling in before sleep");
  });

  it("counts AWAKE stages after sleep onset as real disruptions", () => {
    const result = computeSleepFragmentation([
      { type: "AWAKE", startTime: "2026-01-01T23:00:00Z", endTime: "2026-01-01T23:05:00Z" }, // onset, not counted
      { type: "LIGHT", startTime: "2026-01-01T23:05:00Z", endTime: "2026-01-02T01:00:00Z" },
      { type: "AWAKE", startTime: "2026-01-02T01:00:00Z", endTime: "2026-01-02T01:10:00Z" }, // disruption 1
      { type: "LIGHT", startTime: "2026-01-02T01:10:00Z", endTime: "2026-01-02T04:00:00Z" },
      { type: "AWAKE", startTime: "2026-01-02T04:00:00Z", endTime: "2026-01-02T04:07:00Z" }, // disruption 2
      { type: "LIGHT", startTime: "2026-01-02T04:07:00Z", endTime: "2026-01-02T06:00:00Z" },
    ]);
    expect(result!.disruptionCount).toBe(2);
    expect(result!.totalAwakeMinutes).toBe(22);
    expect(result!.description).toBe("22 min awake, concentrated into 2 disruptions.");
  });

  it("sorts out-of-order stages before computing", () => {
    const result = computeSleepFragmentation([
      { type: "LIGHT", startTime: "2026-01-02T01:00:00Z", endTime: "2026-01-02T06:00:00Z" },
      { type: "AWAKE", startTime: "2026-01-01T23:00:00Z", endTime: "2026-01-01T23:05:00Z" },
    ]);
    // Earliest stage (AWAKE) is onset latency once sorted, not a disruption.
    expect(result!.disruptionCount).toBe(0);
  });
});
