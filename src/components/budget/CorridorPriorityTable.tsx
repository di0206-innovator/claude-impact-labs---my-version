import Link from "next/link";

import type { RoadSpendVsNeed } from "@/lib/priority/types";
import { riskContributions } from "@/lib/priority/risk-breakdown";
import { formatInr } from "@/lib/rupee/format";
import { wardSlug } from "@/lib/rupee/slug";

const FACTOR_LABEL: Record<string, string> = {
  complaintsScore: "Open complaints",
  reopenScore: "Repeat failures",
  accidentsScore: "Accidents",
  floodingScore: "Flooding",
  trafficScore: "Traffic",
  facilityScore: "Emergency routes",
};

type Row = RoadSpendVsNeed & { method: string; estCostInr: number };

/** Ranked corridors with the README risk score and the points each factor adds to it. */
export function CorridorPriorityTable({ rows }: { rows: Row[] }) {
  return (
    <div className="rb-table-wrap border border-[var(--rule)] rounded-xl bg-[var(--card)] overflow-hidden">
      <table className="rb-data-table rb-stack w-full">
        <thead>
          <tr>
            <th scope="col" className="text-center w-12">Rank</th>
            <th scope="col">Road & Ward</th>
            <th scope="col" className="text-center">Risk Score</th>
            <th scope="col">Points by factor (weight × score)</th>
            <th scope="col">Recommended Method</th>
            <th scope="col" className="text-right">Est Cost INR</th>
            <th scope="col" className="text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((road) => (
            <tr key={road.roadId} className="hover:bg-[var(--sheet)] transition-colors">
              <td data-label="Rank" className="text-center font-bold text-xs text-[var(--mist)] font-mono">#{road.needRank}</td>
              <td className="rb-title">
                <div className="font-semibold text-xs text-[var(--ink)]">{road.roadName}</div>
                <Link href={`/wards/${wardSlug(road.ward)}`} className="text-[0.6875rem] text-[#064E4B] hover:underline font-mono">
                  Ward {road.ward}
                </Link>
              </td>
              <td data-label="Risk Score" className="text-center">
                <span className="inline-block px-2 py-0.5 rounded font-bold font-mono text-xs bg-[var(--sheet)] text-[var(--ink)] border border-[var(--rule)]">
                  {road.needScore} / 100
                </span>
              </td>
              <td data-label="Points by factor" className="rb-full text-[0.6875rem] text-[var(--mist)] font-mono">
                <ul className="m-0 list-none p-0 space-y-0.5">
                  {riskContributions(road.dimensions, road.needScore).map((c) => (
                    <li key={c.key}>
                      {FACTOR_LABEL[c.key]} {Math.round(c.weight * 100)}% × {c.score} = {c.points}
                    </li>
                  ))}
                </ul>
                <div className="mt-0.5 text-[var(--ink)] font-semibold">Total {road.needScore} / 100</div>
              </td>
              <td data-label="Recommended Method" className="rb-full text-xs font-medium text-[var(--ink)] max-w-xs">{road.method}</td>
              <td data-label="Est Cost INR" className="text-right font-mono text-xs text-[var(--ink)] font-semibold">{formatInr(road.estCostInr)}</td>
              <td data-label="Action" className="text-right rb-action">
                <Link
                  href={`/roads/${road.roadId}`}
                  className="ux4g-btn ux4g-btn-s ux4g-btn-outline-primary touch-target text-xs inline-flex items-center"
                >
                  View Passport
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
