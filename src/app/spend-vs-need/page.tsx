import type { Metadata } from "next";
import Link from "next/link";

import { CorridorPriorityTable } from "@/components/budget/CorridorPriorityTable";
import { WardQuadrantMatrix } from "@/components/budget/WardQuadrantMatrix";
import { generateBudgetScenarios, rankRoadPriorities } from "@/lib/passport/scenarios";
import { getSpendVsNeedReport } from "@/lib/priority/score";
import { formatInr, formatInrShort } from "@/lib/rupee/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Spend vs Need & Next Rupee — Rastabaaz",
  description:
    "Transparent 6-factor road risk prioritisation and budget scenario simulations for Mumbai's roads.",
};

type PageProps = {
  searchParams: Promise<{ scenario?: string; ward?: string }>;
};

export default async function SpendVsNeedPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const scenarios = generateBudgetScenarios();
  const selectedScenarioId = params.scenario || "balanced";
  const activeScenario = scenarios.find((s) => s.id === selectedScenarioId) ?? scenarios[1];

  // Corridor risk uses the README 6-factor formula; cost and method come from the passport estimate.
  const report = getSpendVsNeedReport();
  const costByRoad = new Map(rankRoadPriorities().map((r) => [r.roadId, r]));
  const rankedRoads = report.roads
    .filter((r) => !params.ward || r.ward === params.ward)
    .map((r) => ({
      ...r,
      method: costByRoad.get(r.roadId)?.recommendedIntervention ?? "Mastic Asphalt Resurfacing",
      estCostInr: costByRoad.get(r.roadId)?.estCostInr ?? 0,
    }));

  return (
    <article className="shell rb-page py-6 sm:py-10 space-y-8 rb-motion-fade-in">
      {/* Breadcrumb back to Stage 1 */}
      <nav aria-label="Breadcrumb" className="mb-2">
        <ol className="m-0 flex min-w-0 list-none flex-wrap items-center gap-2 p-0 text-xs">
          <li>
            <Link href="/budget" className="ux4g-text-link-m text-[var(--teal-deep)] font-semibold touch-target">
              ← Stage 1: Diagnose Equity (Wards)
            </Link>
          </li>
          <li aria-hidden="true" className="text-[var(--mist)]">/</li>
          <li className="font-semibold text-[var(--ink)]" aria-current="page">
            Stage 2: Allocate Next Rupee (Corridors)
          </li>
        </ol>
      </nav>

      {/* Editorial #064E4B Dark Teal Hero Header */}
      <header className="relative overflow-hidden rounded-2xl bg-[#064E4B] text-white p-6 sm:p-10 shadow-xl rb-parallax-hero">
        <div className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-[var(--vermilion)] text-white shadow-sm">
                STAGE 2: PREDICTIVE CAPITAL ALLOCATION SIMULATOR
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase bg-white/10 text-[#DDF4F1] border border-white/15">
                Decision Support Matrix
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase bg-[#0E7C66]/40 text-[#DDF4F1] border border-[#0E7C66]/50">
                6 Weighted Factors
              </span>
            </div>
            <Link
              href="/budget"
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-medium text-white/90 bg-white/10 hover:bg-white/20 border border-white/20 transition-all touch-target"
            >
              ← Back to Stage 1 Diagnosis
            </Link>
          </div>

          <div className="space-y-3 max-w-3xl">
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-white leading-[1.12]">
              Spend vs Need & Next Rupee
            </h1>
            <p className="text-sm sm:text-base text-[#DDF4F1]/90 leading-relaxed max-w-2xl">
              Objective, multi-criteria infrastructure prioritisation. Avoid opaque single scores by viewing explicit dimension contributions and simulated fiscal envelopes.
            </p>
          </div>

          {/* Frosted Hairline KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-white/15">
            <div className="p-3.5 rounded-xl bg-white/[0.07] border border-white/15 backdrop-blur-md">
              <span className="text-[0.6875rem] font-medium tracking-wide uppercase text-[#DDF4F1]/80 block">
                Evaluated Segments
              </span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-white mt-0.5 block">
                {rankedRoads.length}
              </span>
              <span className="text-[0.625rem] text-white/60">Ranked by README risk score</span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.07] border border-white/15 backdrop-blur-md">
              <span className="text-[0.6875rem] font-medium tracking-wide uppercase text-[#DDF4F1]/80 block">
                Active Envelope
              </span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-[#DDF4F1] mt-0.5 block">
                {formatInrShort(activeScenario.budgetEnvelopeInr)}
              </span>
              <span className="text-[0.625rem] text-white/60">{activeScenario.title}</span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.07] border border-white/15 backdrop-blur-md">
              <span className="text-[0.6875rem] font-medium tracking-wide uppercase text-[#DDF4F1]/80 block">
                Projected Funded
              </span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-white mt-0.5 block">
                {activeScenario.roadsFundedCount} Roads
              </span>
              <span className="text-[0.625rem] text-white/60">Deterministic allocation</span>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[0.07] border border-white/15 backdrop-blur-md">
              <span className="text-[0.6875rem] font-medium tracking-wide uppercase text-[#DDF4F1]/80 block">
                Gini Disparity Index
              </span>
              <span className="text-xl sm:text-2xl font-mono font-bold text-white mt-0.5 block">
                {report.metrics.giniCoefficient.toFixed(3)}
              </span>
              <span className="text-[0.625rem] text-white/60">{report.metrics.disparitySpread}% Spread Delta</span>
            </div>
          </div>
        </div>
      </header>

      {/* Clinical Alabaster Quadrant & Scatter Breakdown */}
      <WardQuadrantMatrix wards={report.wards} />

      {/* Budget Scenario Simulations */}
      <section aria-labelledby="scenarios-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="scenarios-heading" className="ux4g-heading-s-strong text-[var(--ink)]">
            Budget Scenario Simulations
          </h2>
          <span className="text-xs text-[var(--mist)]">Hypothetical Fiscal Envelopes</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rb-motion-stagger">
          {scenarios.map((sc) => {
            const isActive = activeScenario.id === sc.id;
            return (
              <Link
                key={sc.id}
                href={`/spend-vs-need?scenario=${sc.id}`}
                className={`p-4 rounded-xl border transition-all text-left flex flex-col justify-between rb-interactive-card ${
                  isActive
                    ? "border-[#064E4B] bg-[var(--card)] shadow-md ring-1 ring-[#064E4B]"
                    : "border-[var(--rule)] bg-[var(--card)] hover:border-[var(--rule-firm)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-mono font-semibold text-[#064E4B] block">
                      Envelope: {formatInrShort(sc.budgetEnvelopeInr)}
                    </span>
                    {isActive ? (
                      <span className="inline-flex items-center gap-1 text-[0.625rem] font-bold text-[var(--vermilion)] uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--vermilion)] inline-block" /> Active
                      </span>
                    ) : null}
                  </div>
                  <h3 className="ux4g-body-m-strong text-[var(--ink)]">{sc.title}</h3>
                  <p className="text-xs text-[var(--mist)] mt-1 line-clamp-2 leading-relaxed">
                    {sc.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--rule)] flex justify-between text-xs">
                  <span className="text-[var(--mist)]">Roads Funded:</span>
                  <strong className="text-[var(--ink)] font-mono">{sc.roadsFundedCount}</strong>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="p-4 rounded-xl border border-[var(--rule)] bg-[var(--card)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="ux4g-body-m-strong text-[var(--ink)] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--vermilion)]" />
                Selected Scenario: {activeScenario.title}
              </h3>
              <p className="text-xs text-[var(--mist)] mt-0.5">{activeScenario.description}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-[var(--mist)] block">Projected Allocation:</span>
              <strong className="text-sm font-mono text-[var(--ink)]">
                {formatInr(activeScenario.allocatedInr)} / {formatInr(activeScenario.budgetEnvelopeInr)}
              </strong>
            </div>
          </div>

          <div className="text-xs text-[var(--mist)] italic pt-2 border-t border-[var(--rule)]">
            * Estimates generated via deterministic constraint ranking. Scenario funding ranks roads with the passport five-axis model (different weights from the corridor risk score above). Scenarios do not represent approved municipal appropriations.
          </div>
        </div>
      </section>

      {/* Hairline Corridor Prioritisation Table */}
      <section aria-labelledby="ranking-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="ranking-heading" className="ux4g-heading-s-strong text-[var(--ink)]">
            Corridor Prioritisation Table (Next Rupee)
          </h2>
          <span className="text-xs text-[var(--mist)] font-mono">Showing {rankedRoads.length} ranked segments</span>
        </div>

        <CorridorPriorityTable rows={rankedRoads.slice(0, 25)} />
      </section>
    </article>
  );
}
