import { describe, expect, it } from "vitest";

import { allocateTranche, type TrancheRoad } from "../lib/priority/tranche";

const roads: TrancheRoad[] = [
  { roadId: "A", underDlp: false, estCostInr: 600_000 },
  { roadId: "B", underDlp: true, estCostInr: 900_000 },
  { roadId: "C", underDlp: false, estCostInr: 500_000 },
  { roadId: "D", underDlp: false, estCostInr: 100_000 },
];

describe("tranche allocation", () => {
  it("never spends more than the tranche and never skips a riskier road", () => {
    const plan = allocateTranche(roads, 1_000_000);
    // A fits (600k); B is free under DLP; C (500k) does not fit, so D must wait even though it is cheap.
    expect(plan.status.get("A")).toBe("funded");
    expect(plan.status.get("B")).toBe("dlp");
    expect(plan.status.get("C")).toBe("waits");
    expect(plan.status.get("D")).toBe("waits");
    expect(plan.usedInr).toBe(600_000);
    expect(plan.usedInr).toBeLessThanOrEqual(1_000_000);
    expect(plan.funded + plan.dlp + plan.waits).toBe(roads.length);
  });

  it("a bigger tranche funds a superset of roads", () => {
    const small = allocateTranche(roads, 500_000);
    const large = allocateTranche(roads, 2_000_000);
    expect(large.funded).toBeGreaterThanOrEqual(small.funded);
    expect(large.usedInr).toBe(1_200_000);
  });
});
