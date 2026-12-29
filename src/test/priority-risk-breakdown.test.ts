import { describe, expect, it } from "vitest";

import { NEED_WEIGHTS } from "../lib/priority/road-score";
import { riskContributions } from "../lib/priority/risk-breakdown";
import { getSpendVsNeedReport } from "../lib/priority/score";

describe("README risk formula", () => {
  it("uses the README weights 0.30 / 0.25 / 0.15 / 0.15 / 0.10 / 0.05", () => {
    expect(NEED_WEIGHTS).toEqual({
      complaintsScore: 0.3,
      reopenScore: 0.25,
      accidentsScore: 0.15,
      floodingScore: 0.15,
      trafficScore: 0.1,
      facilityScore: 0.05,
    });
    expect(Object.values(NEED_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it("every road's factor points add up exactly to its displayed risk score", () => {
    const { roads } = getSpendVsNeedReport();
    expect(roads.length).toBeGreaterThan(0);
    for (const road of roads) {
      const parts = riskContributions(road.dimensions, road.needScore);
      expect(parts.reduce((sum, p) => sum + p.points, 0)).toBe(road.needScore);
      for (const p of parts) {
        expect(p.points).toBeGreaterThanOrEqual(0);
        expect(Math.abs(p.points - p.weight * p.score)).toBeLessThan(1);
      }
    }
  });

  it("a road scoring 100 on every factor gets exactly 100 points", () => {
    const dims = Object.fromEntries(Object.keys(NEED_WEIGHTS).map((k) => [k, 100])) as never;
    const parts = riskContributions(dims, 100);
    expect(parts.reduce((sum, p) => sum + p.points, 0)).toBe(100);
  });
});
