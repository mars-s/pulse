import { describe, it, expect } from "vitest";
import { baselineAverage, percentVsBaseline, compareLine, stateWord } from "./insights";

describe("baselineAverage", () => {
  it("requires at least 2 values", () => {
    expect(baselineAverage([])).toBeNull();
    expect(baselineAverage([42])).toBeNull();
    expect(baselineAverage([undefined, 42])).toBeNull();
  });

  it("averages only the defined values", () => {
    expect(baselineAverage([10, 20, undefined, 30])).toBe(20);
  });
});

describe("percentVsBaseline", () => {
  it("returns null when value or baseline is missing, or baseline is zero", () => {
    expect(percentVsBaseline(undefined, 50)).toBeNull();
    expect(percentVsBaseline(50, null)).toBeNull();
    expect(percentVsBaseline(50, 0)).toBeNull();
  });

  it("computes a rounded percent difference", () => {
    expect(percentVsBaseline(55, 50)).toBe(10);
    expect(percentVsBaseline(45, 50)).toBe(-10);
  });
});

describe("compareLine", () => {
  it("reads as 'in line' for small deviations under 3%", () => {
    expect(compareLine("HRV", 51, 50)).toBe("In line with your recent HRV average.");
  });

  it("frames a rise as good when goodDirection is up (default)", () => {
    expect(compareLine("HRV", 60, 50)).toBe("20% higher than usual — a good sign.");
  });

  it("frames a rise as worth watching when goodDirection is down", () => {
    expect(compareLine("resting heart rate", 60, 50, "down")).toBe("20% higher than usual — a worth watching.");
  });

  it("frames a drop as good when goodDirection is down", () => {
    expect(compareLine("resting heart rate", 40, 50, "down")).toBe("20% lower than usual — a good sign.");
  });
});

describe("stateWord", () => {
  it("maps score ranges to the right word", () => {
    expect(stateWord(90)).toBe("Optimal");
    expect(stateWord(75)).toBe("Good");
    expect(stateWord(55)).toBe("Fair");
    expect(stateWord(30)).toBe("Low");
  });

  it("uses inclusive lower boundaries", () => {
    expect(stateWord(85)).toBe("Optimal");
    expect(stateWord(70)).toBe("Good");
    expect(stateWord(50)).toBe("Fair");
  });
});
