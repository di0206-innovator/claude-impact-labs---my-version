import { GovButton } from "@/components/gov/GovButton";
import { GovField } from "@/components/gov/GovField";
import { deskUrl, type DeskPage } from "@/lib/queries/desk-page";

type DeskControlsProps = {
  desk: DeskPage;
};

/** Search box, result count and previous/next links for the desk. */
export function DeskSearch({ query, total, page, pageCount }: Pick<DeskPage, "query" | "total" | "page" | "pageCount">) {
  const noun = total === 1 ? "report" : "reports";
  return (
    <div className="mt-8 flex flex-col gap-4">
      <form action="/admin" method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <GovField id="desk-search" label="Search the desk" name="q" defaultValue={query} />
        </div>
        <div className="flex flex-none gap-2">
          <GovButton type="submit" variant="secondary">
            Search
          </GovButton>
          {query ? (
            <GovButton href="/admin" variant="secondary">
              Clear
            </GovButton>
          ) : null}
        </div>
      </form>
      <p className="ux4g-text ux4g-text-neutral-secondary" aria-live="polite">
        {query ? `${total} ${noun} matching “${query}”` : `${total} ${noun} on the desk`}
        {pageCount > 1 ? ` · page ${page} of ${pageCount}` : ""}
      </p>
    </div>
  );
}

/** Previous and next links, shown only when there is more than one page. */
export function DeskPager({ desk }: DeskControlsProps) {
  if (desk.pageCount <= 1) return null;
  const { page, pageCount, query } = desk;
  return (
    <nav aria-label="Desk pages" className="mt-8 flex flex-wrap items-center justify-between gap-3">
      {page > 1 ? (
        <GovButton href={deskUrl(page - 1, query)} variant="secondary">
          Previous page
        </GovButton>
      ) : (
        <span />
      )}
      <span className="ux4g-text ux4g-text-neutral-secondary">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <GovButton href={deskUrl(page + 1, query)} variant="secondary">
          Next page
        </GovButton>
      ) : (
        <span />
      )}
    </nav>
  );
}
