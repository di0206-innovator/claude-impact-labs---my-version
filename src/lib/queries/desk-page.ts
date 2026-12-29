import { ISSUE_TYPE_LABELS, type ReportListItem } from "@/lib/types";

/** Reports per desk page. Rendering every card at once made /admin about 4.7M px tall. */
export const DESK_PAGE_SIZE = 50;

const MAX_QUERY_LENGTH = 200;

export type DeskRequest = { page: number; query: string };

export type DeskPage = {
  items: ReportListItem[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
  query: string;
};

/** Reads `?page=` and `?q=`. Anything malformed falls back to page 1 and no filter. */
export function parseDeskParams(raw: { page?: string; q?: string }): DeskRequest {
  const parsed = Number.parseInt(raw.page ?? "", 10);
  const page = Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
  const query = (raw.q ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  return { page, query };
}

/** Every whitespace-separated term must appear somewhere in the report's searchable text. */
export function matchesDeskQuery(report: ReportListItem, query: string): boolean {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = [
    report.id,
    report.issueType,
    ISSUE_TYPE_LABELS[report.issueType],
    report.description ?? "",
    report.noticedAt,
  ]
    .join(" ")
    .toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

/** Filters the whole desk first, then slices one page, so search spans every page. */
export function paginateDesk(
  reports: ReportListItem[],
  request: DeskRequest,
  pageSize = DESK_PAGE_SIZE,
): DeskPage {
  const matched = reports.filter((report) => matchesDeskQuery(report, request.query));
  const pageCount = Math.max(1, Math.ceil(matched.length / pageSize));
  const page = Math.min(request.page, pageCount);
  const start = (page - 1) * pageSize;
  return {
    items: matched.slice(start, start + pageSize),
    total: matched.length,
    page,
    pageCount,
    pageSize,
    query: request.query,
  };
}

/** A desk URL that keeps the current page and search, plus any extra params such as saved or error. */
export function deskUrl(
  page: number,
  query: string,
  extra: Record<string, string> = {},
): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  const qs = params.toString();
  return qs ? `/admin?${qs}` : "/admin";
}
