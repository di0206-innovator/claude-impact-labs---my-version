"use client";

import { useEffect, useId, useState } from "react";

export function WardSearchFilter({ total }: { total: number }) {
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(total);
  const inputId = useId();

  useEffect(() => {
    const list = document.getElementById("ward-rank-list");
    if (!list) return;
    const needle = query.trim().toLowerCase();
    let count = 0;
    for (const item of Array.from(list.children)) {
      if (!(item instanceof HTMLElement)) continue;
      const hay = item.dataset.wardSearch ?? "";
      const match = !needle || hay.includes(needle);
      item.hidden = !match;
      if (match) count += 1;
    }
    setVisibleCount(count);
  }, [query, total]);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
      <div className="relative flex-1">
        <label htmlFor={inputId} className="sr-only">
          Filter wards by code or area name
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter wards by code or area (e.g. F/S, Bandra, K/W)..."
          className="ux4g-input w-full min-h-[44px] px-3.5 py-2 pr-16 text-sm rounded-lg border border-[var(--rule)] bg-[var(--sheet)] text-[var(--ink)] focus:bg-[var(--card)] focus:border-[var(--teal-deep)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] px-2.5 text-xs font-semibold text-[var(--teal-deep)] hover:bg-[var(--mint-tint)] rounded-md"
          >
            Clear
          </button>
        )}
      </div>
      <span aria-live="polite" className="text-xs font-mono text-[var(--mist)] shrink-0">
        {visibleCount} of {total} wards
      </span>
    </div>
  );
}
