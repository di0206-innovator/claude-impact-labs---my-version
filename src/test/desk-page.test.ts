import { describe, expect, it } from "vitest";

import { deskUrl, DESK_PAGE_SIZE, matchesDeskQuery, paginateDesk, parseDeskParams } from "@/lib/queries/desk-page";
import type { ReportListItem } from "@/lib/types";

function report(index: number, overrides: Partial<ReportListItem> = {}): ReportListItem {
  return {
    id: `rpt_page_${String(index).padStart(3, "0")}`,
    locationId: `loc_${index}`,
    issueType: index % 2 === 0 ? "pothole" : "waterlogging",
    lat: 18.95,
    lng: 72.83,
    noticedAt: `2026-09-${String((index % 28) + 1).padStart(2, "0")}`,
    noticedWindow: "this_week",
    recurs: false,
    description: `Report number ${index}`,
    isSample: true,
    photoIsIllustration: true,
    createdAt: "2026-09-01T12:00:00.000Z",
    ...overrides,
  } as ReportListItem;
}

const many = Array.from({ length: 120 }, (_, i) => report(i));

describe("parseDeskParams", () => {
  it("defaults to page 1 with no search", () => {
    expect(parseDeskParams({})).toEqual({ page: 1, query: "" });
  });

  it("falls back to page 1 for malformed or negative pages", () => {
    expect(parseDeskParams({ page: "abc" }).page).toBe(1);
    expect(parseDeskParams({ page: "-4" }).page).toBe(1);
    expect(parseDeskParams({ page: "0" }).page).toBe(1);
    expect(parseDeskParams({ page: "3.5" }).page).toBe(3);
  });

  it("trims and caps the search text", () => {
    expect(parseDeskParams({ q: "  pothole  " }).query).toBe("pothole");
    expect(parseDeskParams({ q: "x".repeat(500) }).query).toHaveLength(200);
  });
});

describe("paginateDesk", () => {
  it("returns one page of the page size with a total and page count", () => {
    const desk = paginateDesk(many, { page: 1, query: "" });
    expect(desk.items).toHaveLength(DESK_PAGE_SIZE);
    expect(desk.total).toBe(120);
    expect(desk.pageCount).toBe(3);
    expect(desk.items[0].id).toBe("rpt_page_000");
  });

  it("returns the last, partial page", () => {
    const desk = paginateDesk(many, { page: 3, query: "" });
    expect(desk.items).toHaveLength(20);
    expect(desk.page).toBe(3);
  });

  it("clamps a page past the end to the last page", () => {
    const desk = paginateDesk(many, { page: 99, query: "" });
    expect(desk.page).toBe(3);
    expect(desk.items).toHaveLength(20);
  });

  it("keeps one empty page when nothing matches", () => {
    const desk = paginateDesk(many, { page: 2, query: "no such thing" });
    expect(desk.items).toHaveLength(0);
    expect(desk.total).toBe(0);
    expect(desk.pageCount).toBe(1);
    expect(desk.page).toBe(1);
  });

  it("searches the whole desk before slicing, so a match on a later page is found", () => {
    const withMarker = [...many];
    withMarker[110] = report(110, { description: "Manhole cover missing near Dadar" });
    const desk = paginateDesk(withMarker, { page: 1, query: "manhole dadar" });
    expect(desk.total).toBe(1);
    expect(desk.items[0].id).toBe("rpt_page_110");
  });
});

describe("matchesDeskQuery", () => {
  it("matches id, issue label, description and date", () => {
    const item = report(4);
    expect(matchesDeskQuery(item, "rpt_page_004")).toBe(true);
    expect(matchesDeskQuery(item, "Pothole")).toBe(true);
    expect(matchesDeskQuery(item, "number 4")).toBe(true);
    expect(matchesDeskQuery(item, "2026-09-05")).toBe(true);
  });

  it("requires every term to match", () => {
    expect(matchesDeskQuery(report(4), "pothole waterlogging")).toBe(false);
  });

  it("treats an empty query as a match", () => {
    expect(matchesDeskQuery(report(1), "   ")).toBe(true);
  });
});

describe("deskUrl", () => {
  it("keeps page and search, and adds status params", () => {
    expect(deskUrl(1, "")).toBe("/admin");
    expect(deskUrl(3, "")).toBe("/admin?page=3");
    expect(deskUrl(2, "pothole")).toBe("/admin?q=pothole&page=2");
    expect(deskUrl(2, "", { saved: "rpt_x" })).toBe("/admin?page=2&saved=rpt_x");
    expect(deskUrl(1, "a b", { error: "Choose an issue type." })).toBe(
      "/admin?q=a+b&error=Choose+an+issue+type.",
    );
  });
});
