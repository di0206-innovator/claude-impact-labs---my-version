export type TrancheRoad = {
  roadId: string;
  /** Roads under Defect Liability are repaired by the contractor at no cost to the ward. */
  underDlp: boolean;
  estCostInr: number;
};

export type TrancheStatus = "funded" | "dlp" | "waits";

export type TrancheResult = {
  status: Map<string, TrancheStatus>;
  usedInr: number;
  funded: number;
  dlp: number;
  waits: number;
};

export const TRANCHES = [
  { id: "25L", label: "₹25 Lakh", amountInr: 2_500_000 },
  { id: "50L", label: "₹50 Lakh", amountInr: 5_000_000 },
  { id: "1Cr", label: "₹1 Crore", amountInr: 10_000_000 },
] as const;

/**
 * Funds roads strictly in the given risk order until the next paid road does
 * not fit. A riskier road is never skipped for a cheaper one further down, so
 * the plan is a clean prefix of the ranking.
 */
export function allocateTranche(roads: TrancheRoad[], budgetInr: number): TrancheResult {
  const status = new Map<string, TrancheStatus>();
  let usedInr = 0;
  let stopped = false;
  for (const road of roads) {
    if (road.underDlp) {
      status.set(road.roadId, "dlp");
      continue;
    }
    const cost = Math.max(0, road.estCostInr);
    if (!stopped && usedInr + cost <= budgetInr) {
      status.set(road.roadId, "funded");
      usedInr += cost;
    } else {
      stopped = true;
      status.set(road.roadId, "waits");
    }
  }
  const count = (s: TrancheStatus) => [...status.values()].filter((v) => v === s).length;
  return { status, usedInr, funded: count("funded"), dlp: count("dlp"), waits: count("waits") };
}
