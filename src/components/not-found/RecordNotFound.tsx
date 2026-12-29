import { GovButton } from "@/components/gov/GovButton";

type RecordNotFoundProps = {
  /** What the record is, e.g. "Receipt" or "Road". */
  kind: string;
  /** The identifier the citizen typed or followed, when the route has one. */
  id?: string;
  /** Where the next useful step lives. */
  backHref: string;
  backLabel: string;
};

/**
 * Shown when a detail route gets an ID that no record matches. Pages call
 * notFound() so the response carries HTTP 404; this is only the body.
 */
export function RecordNotFound({ kind, id, backHref, backLabel }: RecordNotFoundProps) {
  return (
    <div className="shell max-w-[46rem] py-16 sm:py-24 space-y-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--mist)]">
        Error 404
      </p>
      <h1 className="ux4g-heading-xl-strong">{kind} not found</h1>
      <p className="ux4g-text">
        {id ? (
          <>
            No {kind.toLowerCase()} matches <span className="font-mono break-all">{id}</span> in the
            records we hold.
          </>
        ) : (
          <>The link you followed does not match a {kind.toLowerCase()} we hold.</>
        )}{" "}
        Check the reference for typos, or start again from the list.
      </p>
      <div className="pt-4">
        <GovButton href={backHref}>{backLabel}</GovButton>
      </div>
    </div>
  );
}
