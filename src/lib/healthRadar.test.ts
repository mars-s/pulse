import { describe, it, expect } from "vitest";
import { computeHealthRadar } from "./healthRadar";

const steadyPriorDays = [{ restingHeartRate: 60, hrv: 50, spo2: 96 }, { restingHeartRate: 61, hrv: 51, spo2: 96 }, { restingHeartRate: 59, hrv: 49, spo2: 95 }];

describe("computeHealthRadar", () => {
  it("marks every vital unknown with fewer than 3 prior days", () => {
    const radar = computeHealthRadar({ restingHeartRate: 60, hrv: 50, spo2: 96 }, steadyPriorDays.slice(0, 2));
    expect(radar.total).toBe(0);
    expect(radar.flaggedCount).toBe(0);
    for (const v of radar.vitals) {
      expect(v.status).toBe("unknown");
      expect(v.detail).toMatch(/more day.* of data needed/);
    }
  });

  it("says 'not enough history yet' once no more days are needed but a value is still missing", () => {
    const radar = computeHealthRadar({}, steadyPriorDays);
    const rhr = radar.vitals.find((v) => v.key === "rhr")!;
    expect(rhr.status).toBe("unknown");
    expect(rhr.detail).toBe("Not enough history yet");
  });

  it("flags resting heart rate elevated when today is far above baseline", () => {
    const radar = computeHealthRadar({ restingHeartRate: 90, hrv: 50, spo2: 96 }, steadyPriorDays);
    const rhr = radar.vitals.find((v) => v.key === "rhr")!;
    expect(rhr.status).toBe("elevated");
    expect(radar.flaggedCount).toBe(1);
  });

  it("flags HRV low when today drops far below baseline (lower is concerning, not higher)", () => {
    const radar = computeHealthRadar({ restingHeartRate: 60, hrv: 10, spo2: 96 }, steadyPriorDays);
    const hrv = radar.vitals.find((v) => v.key === "hrv")!;
    expect(hrv.status).toBe("low");
  });

  it("reports normal when today is close to baseline", () => {
    const radar = computeHealthRadar({ restingHeartRate: 60, hrv: 50, spo2: 96 }, steadyPriorDays);
    expect(radar.flaggedCount).toBe(0);
    expect(radar.total).toBe(3);
    for (const v of radar.vitals) expect(v.status).toBe("normal");
  });
});
