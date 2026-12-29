"use client";

import { useState } from "react";

import { allocateTranche, TRANCHES, type TrancheRoad } from "@/lib/priority/tranche";
import { formatInr, formatInrShort } from "@/lib/rupee/format";

export type SimulatorRoad = TrancheRoad & { roadId: string; roadName: string; ward: string; needRank: number };

type Props = { roads: SimulatorRoad[]; fullBudgetInr: number };

/** Choose a fixed tranche (or the full municipal budget) and see which corridors it reaches, riskiest first. */
export function TrancheSimulator({ roads, fullBudgetInr }: Props) {
  const options = [
    ...TRANCHES.map((t) => ({ id: t.id, label: t.label, amountInr: t.amountInr })),
    { id: "full", label: `Full budget (${formatInrShort(fullBudgetInr)})`, amountInr: fullBudgetInr },
  ];
  const [selected, setSelected] = useState("50L");
  const option = options.find((o) => o.id === selected) ?? options[1];
  const plan = allocateTranche(roads, option.amountInr);
  const funded = roads.filter((r) => plan.status.get(r.roadId) === "funded").slice(0, 10);

  return (
    <section aria-labelledby="tranche-heading" className="space-y-4">
      <div>
        <h2 id="tranche-heading" className="ux4g-heading-s-strong text-[var(--ink)]">
          Tranche Simulator: Where Does the Money Reach?
        </h2>
        <p className="text-xs text-[var(--mist)]">
          Money goes to the highest risk corridor first. Roads under Defect Liability cost the ward ₹0.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Budget tranches">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={selected === o.id}
            onClick={() => setSelected(o.id)}
            className="rb-chip touch-target"
          >
            {o.label}
          </button>
        ))}
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs" aria-live="polite">
        <div className="p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)]">
          <dt className="text-[var(--mist)]">Paid for</dt>
          <dd className="font-mono font-semibold text-[var(--ink)]">
            {plan.funded} roads · {formatInr(plan.usedInr)} of {formatInr(option.amountInr)}
          </dd>
        </div>
        <div className="p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)]">
          <dt className="text-[var(--mist)]">Free under Defect Liability</dt>
          <dd className="font-mono font-semibold text-[var(--ink)]">{plan.dlp} roads · ₹0 to ward</dd>
        </div>
        <div className="p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)]">
          <dt className="text-[var(--mist)]">Waits for next round</dt>
          <dd className="font-mono font-semibold text-[var(--ink)]">{plan.waits} roads</dd>
        </div>
      </dl>

      {funded.length > 0 ? (
        <ol className="text-xs text-[var(--ink)] list-decimal pl-5 space-y-0.5">
          {funded.map((r) => (
            <li key={r.roadId}>
              {r.roadName} (Ward {r.ward}), {formatInr(r.estCostInr)}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-xs text-[var(--mist)]">No paid corridor fits inside this tranche.</p>
      )}
    </section>
  );
}
