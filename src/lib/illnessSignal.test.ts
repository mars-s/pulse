import { describe, it, expect } from "vitest";
import { computeIllnessSignal } from "./illnessSignal";

const baselineDays = [
  { date: "2026-01-01", restingHeartRate: 58, hrv: 48, spo2: 95, respiratoryRate: 13, skinTempDeviation: -0.1 },
  { date: "2026-01-02", restingHeartRate: 60, hrv: 50, spo2: 96, respiratoryRate: 14, skinTempDeviation: 0 },
  { date: "2026-01-03", restingHeartRate: 62, hrv: 52, spo2: 97, respiratoryRate: 15, skinTempDeviation: 0.1 },
];

describe("computeIllnessSignal", () => {
  it("never returns null — reports days-needed per vital with too little history", () => {
    const today = { date: "2026-01-04", restingHeartRate: 60 };
    const signal = computeIllnessSignal(today, [today]);
    expect(signal.state).toBe("unknown");
    expect(signal.headline).toBe("Not enough history yet to build your baseline.");
    for (const v of signal.vitals) {
      expect(v.detail).toMatch(/more day.* of data needed/);
    }
  });

  it("reports 'clear' when today's vitals match the baseline", () => {
    const today = { date: "2026-01-04", restingHeartRate: 60, hrv: 50, spo2: 96, respiratoryRate: 14, skinTempDeviation: 0 };
    const signal = computeIllnessSignal(today, [...baselineDays, today]);
    expect(signal.state).toBe("clear");
    expect(signal.score).toBeLessThan(50);
  });

  it("flags 'elevated' and trends 'rising' when today looks like early illness", () => {
    const today = {
      date: "2026-01-04",
      restingHeartRate: 90, // up = concerning
      hrv: 10, // down = concerning
      spo2: 85, // down = concerning
      respiratoryRate: 25, // up = concerning
      skinTempDeviation: 1.0, // up = concerning
    };
    const signal = computeIllnessSignal(today, [...baselineDays, today]);
    expect(signal.state).toBe("elevated");
    expect(signal.headline).toMatch(/could be early illness/i);
    expect(signal.score).toBeGreaterThan(50);
    expect(signal.trend).toBe("rising");
  });

  it("only classifies as elevated/watch past the composite threshold, not on the slightest wobble", () => {
    const today = { date: "2026-01-04", restingHeartRate: 61, hrv: 49, spo2: 96, respiratoryRate: 14, skinTempDeviation: 0 };
    const signal = computeIllnessSignal(today, [...baselineDays, today]);
    expect(signal.state).toBe("clear");
  });
});
