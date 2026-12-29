import type { Metadata } from "next";
import Link from "next/link";

import { RoadExplorerFilterBar } from "@/components/passport/RoadExplorerFilterBar";
import { RoadMobileCards } from "@/components/passport/RoadMobileCards";
import { computeRoadExplorerStats, listRoadSummaries } from "@/lib/passport/roads";
import { formatInr, formatInrShort } from "@/lib/rupee/format";
import { wardSlug } from "@/lib/rupee/slug";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export const metadata: Metadata = {
  title: "Road Explorer — 291 Mumbai Roads & Reliability Passports",
  description:
    "Explore all 291 road segments in Mumbai with complete work order histories, billed amounts, reopening rates, and audit flags.",
};

type RoadSearchParams = {
  ward?: string;
  sort?: "billed_desc" | "orders_desc" | "reopen_desc" | "name_asc";
  underDlp?: string;
  hasFlags?: string;
  q?: string;
  page?: string;
  limit?: string;
};

type PageProps = {
  searchParams: Promise<RoadSearchParams>;
};

function buildRoadsHref(
  params: RoadSearchParams,
  overrides: { page?: number; limit?: string | null },
): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.ward) sp.set("ward", params.ward);
  if (params.sort) sp.set("sort", params.sort);
  if (params.underDlp) sp.set("underDlp", params.underDlp);
  if (params.hasFlags) sp.set("hasFlags", params.hasFlags);
  const nextLimit = overrides.limit === undefined ? params.limit : overrides.limit;
  if (nextLimit) sp.set("limit", nextLimit);
  if (overrides.page && overrides.page > 1 && nextLimit !== "all") {
    sp.set("page", String(overrides.page));
  }
  const qs = sp.toString();
  return qs ? `/roads?${qs}` : "/roads";
}

export default async function RoadExplorerPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const allRoads = listRoadSummaries();
  const stats = computeRoadExplorerStats(allRoads);
  const allWards = Array.from(new Set(allRoads.map((r) => r.ward))).sort();

  const hasFilterOrSort = Boolean(
    params.ward ||
      (params.sort && params.sort !== "billed_desc") ||
      params.underDlp === "true" ||
      params.hasFlags === "true" ||
      params.q?.trim(),
  );

  const roads = hasFilterOrSort
    ? listRoadSummaries({
        ward: params.ward,
        sortBy: params.sort,
        underDlp: params.underDlp === "true" ? true : undefined,
        hasFlags: params.hasFlags === "true" ? true : undefined,
        query: params.q,
      })
    : allRoads;

  const showAll = params.limit === "all";
  const totalRoads = roads.length;
  const totalPages = showAll ? 1 : Math.max(1, Math.ceil(totalRoads / PAGE_SIZE));
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.min(parsedPage, totalPages) : 1;
  const startIndex = showAll ? 0 : (currentPage - 1) * PAGE_SIZE;
  const visibleRoads = showAll ? roads : roads.slice(startIndex, startIndex + PAGE_SIZE);
  const countSummary =
    totalRoads === 0
      ? "Showing 0 road segments"
      : showAll
        ? `Showing all ${totalRoads} road segment${totalRoads === 1 ? "" : "s"}`
        : `Showing ${startIndex + 1}–${startIndex + visibleRoads.length} of ${totalRoads} road segment${totalRoads === 1 ? "" : "s"} (Page ${currentPage} of ${totalPages})`;

  return (
    <article className="shell rb-page py-6 sm:py-10 space-y-8 rb-motion-fade-in">
      {/* Editorial Authority Header */}
      <header className="p-6 sm:p-10 rounded-2xl bg-[var(--teal-deep)] text-white space-y-6 shadow-md rb-glass-card rb-parallax-hero">
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/10 text-white/90 border border-white/20">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--vermilion)]" />
              Municipal Road Network
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--mint-tint)] text-[var(--teal-deep)]">
              291 Segment Reliability Passports
            </span>
          </div>
          <h1 className="ux4g-display-xs-strong text-white font-serif tracking-tight">
            Road Explorer & Reliability Passports
          </h1>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed">
            Every road segment in Mumbai with traceable citizen complaints, billed repair amounts, 30-day durability rates, and audit flags.
          </p>
        </div>

        {/* Frosted KPI Matrix */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-white/15 rb-motion-stagger">
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 space-y-1">
            <div className="text-xl sm:text-2xl font-bold font-mono text-white rb-tabular-nums">{stats.totalRoads}</div>
            <div className="text-xs text-white/70">Total Roads Tracked</div>
          </div>
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 space-y-1">
            <div className="text-xl sm:text-2xl font-bold font-mono text-white rb-tabular-nums">{formatInrShort(stats.totalBilledInr)}</div>
            <div className="text-xs text-white/70">Total Amount Billed</div>
          </div>
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 space-y-1">
            <div className="text-xl sm:text-2xl font-bold font-mono text-[#ffaba0] rb-tabular-nums">{stats.flaggedRoadsCount}</div>
            <div className="text-xs text-white/70">Flagged for Review</div>
          </div>
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 space-y-1">
            <div className="text-xl sm:text-2xl font-bold font-mono text-[var(--mint-tint)] rb-tabular-nums">{stats.dlpRoadsCount}</div>
            <div className="text-xs text-white/70">Under Active DLP</div>
          </div>
        </div>
      </header>

      {/* Search & Filter Form */}
      <form method="get" action="/roads" className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <input
          type="search"
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Search road name or ID (e.g. Swami Vivekananda, RD0001)..."
          className="ux4g-input min-h-11 w-full sm:flex-1 sm:min-w-[16rem] py-2.5 px-3.5 text-sm rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] focus:border-[var(--teal-deep)]"
        />
        <div className="flex items-center gap-2">
          <select
            name="ward"
            defaultValue={params.ward ?? ""}
            className="ux4g-select min-h-11 flex-1 sm:flex-initial py-2.5 px-3.5 text-sm rounded-lg border border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] focus:border-[var(--teal-deep)]"
          >
            <option value="">All Wards ({allWards.length})</option>
            {allWards.map((w) => (
              <option key={w} value={w}>Ward {w}</option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold rounded-lg bg-[var(--teal-deep)] text-white hover:bg-[var(--teal-abyss)] transition-colors touch-target"
          >
            Search
          </button>
        </div>
      </form>

      <RoadExplorerFilterBar
        currentWard={params.ward}
        currentSort={params.sort}
        underDlp={params.underDlp}
        hasFlags={params.hasFlags}
        wards={allWards}
      />

      <section aria-labelledby="roads-table-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="roads-table-heading" className="text-xs font-semibold text-[var(--mist)] uppercase tracking-wider">
            {countSummary}
          </h2>
          {totalRoads > PAGE_SIZE && (
            <Link
              href={buildRoadsHref(params, { page: 1, limit: showAll ? null : "all" })}
              className="ux4g-btn ux4g-btn-s ux4g-btn-outline-primary touch-target inline-flex items-center text-xs"
            >
              {showAll ? `Paginate (${PAGE_SIZE}/page)` : `Show all (${totalRoads})`}
            </Link>
          )}
        </div>

        <RoadMobileCards roads={visibleRoads} />

        <div className="rb-table-wrap rb-fit-tables hidden md:block">
          <table className="rb-data-table">
            <thead>
              <tr>
                <th scope="col">Road Name</th>
                <th scope="col">Ward</th>
                <th scope="col">Classification</th>
                <th scope="col" className="text-right">Billed INR</th>
                <th scope="col" className="text-right">Orders</th>
                <th scope="col" className="text-right">Reopen %</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleRoads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-sm text-[var(--mist)]">
                    No road segments match the active filters.
                  </td>
                </tr>
              ) : (
                visibleRoads.map((road) => (
                  <tr key={road.id} className="hover:bg-[var(--sheet)] transition-colors">
                    <td>
                      <div className="font-semibold text-[var(--ink)]">{road.name}</div>
                      <div className="text-xs text-[var(--mist)] font-mono">{road.id}, {road.surface}</div>
                    </td>
                    <td>
                      <Link href={`/wards/${wardSlug(road.ward)}`} className="text-xs font-semibold text-[var(--teal-deep)] hover:underline">
                        Ward {road.ward}
                      </Link>
                    </td>
                    <td className="text-xs text-[var(--mist)]">{road.roadType}</td>
                    <td className="text-right font-mono text-xs font-semibold text-[var(--ink)]">
                      {formatInr(road.totalBilledInr)}
                    </td>
                    <td className="text-right text-xs text-[var(--mist)]">{road.orderCount}</td>
                    <td className="text-right text-xs">
                      <span className={road.reopenRate >= 0.25 ? "text-[var(--failed-ink)] font-bold" : "text-[var(--ink)]"}>
                        {Math.round(road.reopenRate * 100)}%
                      </span>
                    </td>
                    <td>
                      {road.status === "flagged" ? (
                        <span className="rb-chip rb-chip-flagged text-[0.625rem]">Flagged</span>
                      ) : road.status === "high_risk" ? (
                        <span className="rb-chip rb-chip-failed text-[0.625rem]">High Risk</span>
                      ) : road.status === "under_review" ? (
                        <span className="rb-chip rb-chip-neutral text-[0.625rem]">Review</span>
                      ) : (
                        <span className="rb-chip rb-chip-held text-[0.625rem]">Held</span>
                      )}
                    </td>
                    <td className="text-right">
                      <Link
                        href={`/roads/${road.id}`}
                        className="ux4g-btn ux4g-btn-s ux4g-btn-outline-primary touch-target text-xs inline-flex items-center"
                      >
                        View Passport
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalRoads > PAGE_SIZE && !showAll && (
          <nav aria-label="Road list pagination" className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {currentPage > 1 ? (
              <Link
                href={buildRoadsHref(params, { page: currentPage - 1 })}
                className="ux4g-btn ux4g-btn-s ux4g-btn-outline-primary touch-target inline-flex items-center text-xs"
              >
                ← Previous
              </Link>
            ) : (
              <span className="text-xs text-[var(--mist)] px-2">First page</span>
            )}
            <span className="text-xs font-mono text-[var(--mist)]">
              Page {currentPage} of {totalPages}
            </span>
            {currentPage < totalPages ? (
              <Link
                href={buildRoadsHref(params, { page: currentPage + 1 })}
                className="ux4g-btn ux4g-btn-s ux4g-btn-outline-primary touch-target inline-flex items-center text-xs"
              >
                Next →
              </Link>
            ) : (
              <span className="text-xs text-[var(--mist)] px-2">Last page</span>
            )}
          </nav>
        )}
      </section>
    </article>
  );
}
