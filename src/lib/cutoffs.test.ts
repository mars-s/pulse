import { describe, it, expect } from "vitest";
import { computeCutoffs } from "./cutoffs";
import { computeBodyClock } from "./bodyClock";

describe("computeCutoffs", () => {
  it("falls back to fixed defaults with no body clock, earlier caffeine cutoff when sleep was low", () => {
    const normal = computeCutoffs(null, false);
    const low = computeCutoffs(null, true);
    expect(normal.caffeineCutoff).toBe("2:00 PM");
    expect(low.caffeineCutoff).toBe("11:00 AM");
  });

  it("derives cutoffs from bedtime, pulling caffeine cutoff earlier after low sleep", () => {
    const history = [
      { sleepStages: [{ type: "LIGHT", startTime: "2026-01-01T23:00:00Z", endTime: "2026-01-02T07:00:00Z" }] },
    ];
    const clock = computeBodyClock(history);
    const normal = computeCutoffs(clock, false);
    const low = computeCutoffs(clock, true);

    // Bedtime 23:00 → normal caffeine cutoff 8h before = 15:00, low-sleep 10h before = 13:00.
    expect(normal.caffeineCutoff).toBe("3:00 PM");
    expect(low.caffeineCutoff).toBe("1:00 PM");
    // Workout cutoff is always 3h before bed regardless of sleep quality.
    expect(normal.workoutCutoff).toBe("8:00 PM");
    expect(low.workoutCutoff).toBe("8:00 PM");
  });

  it("sets nap cutoff 8h after wake", () => {
    const history = [
      { sleepStages: [{ type: "LIGHT", startTime: "2026-01-01T23:00:00Z", endTime: "2026-01-02T07:00:00Z" }] },
    ];
    const clock = computeBodyClock(history);
    const cutoffs = computeCutoffs(clock, false);
    expect(cutoffs.napCutoff).toBe("3:00 PM");
  });
});
