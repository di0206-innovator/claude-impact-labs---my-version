import Link from "next/link";

import { formatInr } from "@/lib/rupee/format";
import { wardSlug } from "@/lib/rupee/slug";
import type { RoadListItem } from "@/lib/passport/types";

function StatusBadge({ status }: { status: RoadListItem["status"] }) {
  if (status === "flagged") {
    return <span className="rb-chip rb-chip-flagged text-[0.625rem]">Flagged</span>;
  }
  if (status === "high_risk") {
    return <span className="rb-chip rb-chip-failed text-[0.625rem]">High Risk</span>;
  }
  if (status === "under_review") {
    return <span className="rb-chip rb-chip-neutral text-[0.625rem]">Review</span>;
  }
  return <span className="rb-chip rb-chip-held text-[0.625rem]">Held</span>;
}

export function RoadMobileCards({ roads }: { roads: RoadListItem[] }) {
  if (roads.length === 0) {
    return (
      <div className="md:hidden rounded-xl border border-[var(--rule)] bg-[var(--card)] p-6 text-center text-sm text-[var(--mist)]">
        No road segments match the active filters.
      </div>
    );
  }

  return (
    <ul className="md:hidden space-y-3" aria-label="Road segments">
      {roads.map((road) => (
        <li
          key={road.id}
          className="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-4 shadow-[var(--card-shadow)] space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-sm text-[var(--ink)] leading-snug">{road.name}</div>
              <div className="text-xs text-[var(--mist)] font-mono mt-0.5">
                {road.id} · {road.surface}
              </div>
            </div>
            <StatusBadge status={road.status} />
          </div>

          <dl className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--rule)] text-xs">
            <div>
              <dt className="text-[var(--mist)]">Billed</dt>
              <dd className="font-mono font-semibold text-[var(--ink)] mt-0.5">{formatInr(road.totalBilledInr)}</dd>
            </div>
            <div>
              <dt className="text-[var(--mist)]">Orders</dt>
              <dd className="font-mono font-semibold text-[var(--ink)] mt-0.5">{road.orderCount}</dd>
            </div>
            <div>
              <dt className="text-[var(--mist)]">Reopen %</dt>
              <dd className={`font-mono font-semibold mt-0.5 ${road.reopenRate >= 0.25 ? "text-[var(--failed-ink)]" : "text-[var(--ink)]"}`}>
                {Math.round(road.reopenRate * 100)}%
              </dd>
            </div>
          </dl>

          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              href={`/wards/${wardSlug(road.ward)}`}
              className="inline-flex items-center min-h-[44px] text-xs font-semibold text-[var(--teal-deep)] hover:underline"
            >
              Ward {road.ward} · {road.roadType}
            </Link>
            <Link
              href={`/roads/${road.id}`}
              className="ux4g-btn ux4g-btn-s ux4g-btn-outline-primary touch-target text-xs inline-flex items-center shrink-0"
            >
              View Passport →
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
