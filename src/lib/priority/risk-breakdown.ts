import { NEED_WEIGHTS } from "./road-score";
import type { NeedDimensionBreakdown } from "./types";

export type RiskContribution = {
  key: keyof NeedDimensionBreakdown;
  weight: number;
  /** 0 to 100 score on this factor. */
  score: number;
  /** Whole points out of 100 this factor adds to the risk score. */
  points: number;
};

const KEYS = Object.keys(NEED_WEIGHTS) as Array<keyof NeedDimensionBreakdown>;

/**
 * Splits a road's risk score into the six weighted factors. Points are whole
 * numbers (largest-remainder rounding) so they always add up to the score shown.
 */
export function riskContributions(dims: NeedDimensionBreakdown, needScore: number): RiskContribution[] {
  const exact = KEYS.map((key) => NEED_WEIGHTS[key] * dims[key]);
  const points = exact.map((value) => Math.floor(value));
  let remaining = needScore - points.reduce((sum, p) => sum + p, 0);
  const byFraction = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; remaining > 0 && i < byFraction.length; i++, remaining--) {
    points[byFraction[i].index] += 1;
  }
  return KEYS.map((key, index) => ({
    key,
    weight: NEED_WEIGHTS[key],
    score: dims[key],
    points: points[index],
  }));
}
