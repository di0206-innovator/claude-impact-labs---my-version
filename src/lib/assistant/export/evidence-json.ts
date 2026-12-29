import { SYNTHETIC_NOTICE } from "./synthetic-notice";

/** Field dictionary for the road evidence JSON, so every key name is documented in the file. */
export const EVIDENCE_FIELD_DICTIONARY: Record<string, string> = {
  metadata: "Pack title, road id and name, ward, generatedAt (UTC ISO time), algorithmVersion, dataClassification, privacyDisclaimer.",
  road: "Road record: id, name, ward, lengthM, surface, underDlp (screening hint, not a liability verdict).",
  "summary.totalBilledInr": "Sum of billed amounts (cost_inr) across work orders. A bill, not a confirmed payment.",
  "summary.expectedCostInr": "Sum of rate-card expected costs for the same work orders.",
  "summary.varianceInr": "Billed above expected, floored at 0 (totalBilledInr minus expectedCostInr, never negative).",
  "summary.totalOrders": "Number of recorded work orders for the road.",
  "summary.reopenedOrders": "Orders that came back within 30 days.",
  "summary.reopenRate": "reopenedOrders divided by totalOrders (0 to 1).",
  "summary.slaMetOrders": "Orders marked as meeting the SLA.",
  "summary.slaRate": "slaMetOrders divided by totalOrders (0 to 1).",
  "summary.totalComplaints": "Citizen complaints linked to the road.",
  "summary.openComplaints": "Linked complaints whose status contains \"open\".",
  "summary.auditFlagCount": "Count of audit flags raised on the road's work orders.",
  "summary.heldInr": "Billed on orders with no audit flag and no 30-day reopen (the remainder after flaggedInr and failedInr).",
  "summary.failedInr": "Billed on unflagged orders that came back within 30 days.",
  "summary.flaggedInr": "Billed on orders that carry an audit flag.",
  workOrders: "Work orders. costBilledInr is the amount billed; completedAt is a recorded completion, not a verified repair.",
  "workOrders[].slaMet": "Yes or No: completed within the SLA window.",
  "workOrders[].reopenedWithin30d": "Yes or No: came back within 30 days.",
  complaints: "Linked citizen complaints (no names or phone numbers).",
  accidentsCount: "Count of nearby accident records.",
  facilitiesCount: "Count of nearby facilities.",
  floodExposureCount: "Count of flood hotspots near the road.",
  socialPosts: "Public social posts linked as corroboration.",
  recommendedActions: "Rule-based audit suggestions with a headline and explanation.",
  auditDisclaimer: "Contractual and liability limits of this record.",
};

/**
 * Shapes the road evidence JSON for download: adds the synthetic-data notice, relabels the
 * classification so it does not read as a real public record, and adds the field dictionary.
 */
export function shapeEvidenceJson(json: string): string {
  const pack = JSON.parse(json) as Record<string, unknown> & { metadata: Record<string, unknown> };
  const shaped = {
    dataNotice: SYNTHETIC_NOTICE,
    fieldDictionary: EVIDENCE_FIELD_DICTIONARY,
    ...pack,
    metadata: { ...pack.metadata, dataClassification: "Synthetic demo data (simulated BMC format)" },
  };
  return JSON.stringify(shaped, null, 2);
}
