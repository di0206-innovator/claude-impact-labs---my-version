import Link from "next/link";

import type { ReportPageData } from "@/lib/types";
import { ISSUE_TYPE_LABELS } from "@/lib/types";

/**
 * A citizen report found by its rpt_ id. It is a recorded report, not a
 * municipal complaint: it has no BMC work order or rupee trail of its own here.
 */
export function CitizenReportResult({ data }: { data: ReportPageData }) {
  const { report, location } = data;
  const issue = ISSUE_TYPE_LABELS[report.issueType];
  return (
    <div className="p-6 sm:p-8 rounded-xl border border-[var(--rule)] bg-[var(--card)] shadow-sm rb-glass-card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-4">
        <div>
          <span className="font-mono font-bold text-sm text-[var(--ink)]">{report.id}</span>
          <span className="text-xs text-[var(--mist)] ml-2">Reported: {report.createdAt.slice(0, 10)}</span>
        </div>
        <span className="rb-chip rb-chip-neutral text-xs font-semibold">Citizen report</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3 rounded bg-[var(--canvas)] border border-[var(--rule)]">
          <div className="text-[0.6875rem] text-[var(--mist)]">Problem</div>
          <div className="font-bold text-[var(--ink)] mt-0.5">{issue}</div>
        </div>
        <div className="p-3 rounded bg-[var(--canvas)] border border-[var(--rule)]">
          <div className="text-[0.6875rem] text-[var(--mist)]">Place & Ward</div>
          <div className="font-bold text-[var(--ink)] mt-0.5">
            {location.name} (Ward {location.ward || "Unassigned"})
          </div>
        </div>
        <div className="p-3 rounded bg-[var(--canvas)] border border-[var(--rule)]">
          <div className="text-[0.6875rem] text-[var(--mist)]">Noticed</div>
          <div className="font-bold text-[var(--ink)] mt-0.5">{report.noticedAt}</div>
        </div>
      </div>
      <div className="pt-3 border-t border-[var(--rule)] flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[var(--mist)]">
          Not a municipal complaint. No BMC work order is shown for this report.
        </span>
        <Link
          href={`/reports/${encodeURIComponent(report.id)}`}
          className="ux4g-btn ux4g-btn-s ux4g-btn-outline-primary touch-target text-xs inline-flex items-center gap-1.5"
        >
          Open report
        </Link>
      </div>
    </div>
  );
}
