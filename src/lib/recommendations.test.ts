import { describe, it, expect } from "vitest";
import { computeRecommendations } from "./recommendations";

describe("computeRecommendations", () => {
  it("gives a high readiness score for great sleep, HRV, and low RHR", () => {
    const rec = computeRecommendations({ sleepScore: 95, hrv: 80, restingHeartRate: 48, sleepMinutes: 480 });
    expect(rec.readiness).toBeGreaterThanOrEqual(85);
    expect(rec.recommendedWorkHours).toBe(8);
    expect(rec.breakEveryMinutes).toBe(90);
    expect(rec.summary).toMatch(/primed/i);
  });

  it("gives a low readiness score for poor sleep, low HRV, and high RHR", () => {
    const rec = computeRecommendations({ sleepScore: 40, hrv: 20, restingHeartRate: 80, sleepMinutes: 300 });
    expect(rec.readiness).toBeLessThan(50);
    expect(rec.recommendedWorkHours).toBe(4);
    expect(rec.breakEveryMinutes).toBe(40);
    expect(rec.summary).toMatch(/low recovery/i);
  });

  it("moves the caffeine cutoff earlier after a short night", () => {
    const shortNight = computeRecommendations({ sleepMinutes: 300 }); // 5h, < 6.5h threshold
    const fullNight = computeRecommendations({ sleepMinutes: 480 }); // 8h
    expect(shortNight.caffeineCutoff).toBe("11:00 AM");
    expect(fullNight.caffeineCutoff).toBe("2:00 PM");
  });

  it("falls back to reasonable defaults with no data at all", () => {
    const rec = computeRecommendations({});
    expect(rec.readiness).toBeGreaterThan(0);
    expect(rec.readiness).toBeLessThanOrEqual(100);
  });
});
