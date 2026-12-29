import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CitizenReportResult } from "@/components/track/CitizenReportResult";
import type { ReportPageData } from "@/lib/types";

afterEach(() => cleanup());

const data = {
  report: {
    id: "rpt_abc123",
    locationId: "loc_1",
    issueType: "pothole",
    lat: 19.1,
    lng: 72.9,
    noticedAt: "2026-12-26",
    noticedWindow: "today",
    recurs: false,
    accident: "none",
    description: null,
    isSample: false,
    createdAt: "2026-12-29T10:00:00.000Z",
    photoIsIllustration: false,
  },
  location: { id: "loc_1", name: "Powai", slug: "powai", issueType: "pothole", lat: 19.1, lng: 72.9, street: "", ward: "S", createdAt: "" },
} as unknown as ReportPageData;

describe("CitizenReportResult", () => {
  it("shows a citizen report as not a municipal complaint, linked to its report page", () => {
    render(<CitizenReportResult data={data} />);
    expect(screen.getByText("rpt_abc123")).toBeInTheDocument();
    expect(screen.getByText("Citizen report")).toBeInTheDocument();
    expect(screen.getByText(/No BMC work order is shown/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open report" })).toHaveAttribute("href", "/reports/rpt_abc123");
  });
});
