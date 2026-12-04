type PageSkeletonProps = {
  variant?: "default" | "map" | "assistant" | "detail";
  label?: string;
};

export function PageSkeleton({
  variant = "default",
  label = "Loading page content",
}: PageSkeletonProps) {
  if (variant === "map") {
    return (
      <section
        className="rb-explore"
        role="status"
        aria-busy="true"
        aria-label={label}
      >
        <div className="rb-explore-map rb-map-loading">
          <div className="rb-map-loading-pill">
            <span className="rb-pulse-dot" aria-hidden="true" />
            <span>Loading Mumbai road map…</span>
          </div>
        </div>
        <div className="rb-explore-top space-y-2.5" aria-hidden="true">
          <div className="h-12 w-full rounded-xl border border-[var(--rule)] bg-[var(--card)] rb-shimmer" />
          <div className="flex items-center gap-2.5">
            <div className="h-11 w-32 rounded-full border border-[var(--rule)] bg-[var(--card)] rb-shimmer" />
            <div className="h-11 w-36 rounded-full border border-[var(--rule)] bg-[var(--card)] rb-shimmer" />
          </div>
        </div>
        <div className="rb-sheet" aria-hidden="true">
          <div className="rb-sheet-head pt-4">
            <div className="h-5 w-40 rounded rb-shimmer" />
            <div className="h-4 w-24 rounded rb-shimmer" />
          </div>
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="flex items-center gap-3 p-2 rounded-lg border border-[var(--rule)] bg-[var(--card)]"
              >
                <div className="h-10 w-10 rounded-full rb-shimmer shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded rb-shimmer" />
                  <div className="h-3 w-1/2 rounded rb-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (variant === "assistant") {
    return (
      <section
        className="shell rb-chat-page min-w-0"
        role="status"
        aria-busy="true"
        aria-label={label}
      >
        <div className="rb-chat space-y-6">
          <div className="rounded-2xl bg-[#064E4B] p-6 sm:p-7 space-y-4" aria-hidden="true">
            <div className="flex items-center justify-between gap-3">
              <div className="h-6 w-36 rounded-full rb-shimmer-dark" />
              <div className="h-11 w-40 rounded-full rb-shimmer-dark" />
            </div>
            <div className="h-9 w-3/4 max-w-md rounded-lg rb-shimmer-dark" />
            <div className="h-4 w-full max-w-lg rounded rb-shimmer-dark" />
          </div>
          <div
            className="h-28 rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-4 rb-shimmer"
            aria-hidden="true"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-20 rounded-2xl border border-[var(--rule)] bg-[var(--card)] rb-shimmer"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const containerClass = variant === "detail" ? "shell-narrow rb-page" : "shell rb-page";

  return (
    <div
      className={`${containerClass} py-6 sm:py-10 space-y-8`}
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <div className="h-5 w-44 rounded rb-shimmer" aria-hidden="true" />

      <div className="rounded-2xl bg-[#064E4B] p-6 sm:p-8 space-y-5" aria-hidden="true">
        <div className="flex flex-wrap gap-2">
          <div className="h-6 w-32 rounded-full rb-shimmer-dark" />
          <div className="h-6 w-24 rounded-full rb-shimmer-dark" />
        </div>
        <div className="h-10 w-3/4 max-w-lg rounded-lg rb-shimmer-dark" />
        <div className="h-4 w-full max-w-xl rounded rb-shimmer-dark" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-white/15">
          {[1, 2, 3, 4].map((cell) => (
            <div key={cell} className="space-y-2">
              <div className="h-3 w-20 rounded rb-shimmer-dark" />
              <div className="h-7 w-24 rounded rb-shimmer-dark" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6" aria-hidden="true">
        {[1, 2].map((card) => (
          <div
            key={card}
            className="rounded-xl border border-[var(--rule)] bg-[var(--card)] p-6 space-y-4 shadow-[var(--card-shadow)]"
          >
            <div className="h-6 w-56 rounded rb-shimmer" />
            <div className="h-4 w-full max-w-md rounded rb-shimmer" />
            <div className="h-24 w-full rounded-lg rb-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}
