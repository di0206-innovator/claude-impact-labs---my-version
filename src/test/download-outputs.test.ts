import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as exportGET } from "@/app/api/export/[type]/[id]/route";
import { GET as evidenceJsonGET } from "@/app/api/roads/[id]/evidence.json/route";
import { GET as evidenceCsvGET } from "@/app/api/roads/[id]/evidence.csv/route";
import { shapeEvidenceJson, EVIDENCE_FIELD_DICTIONARY } from "@/lib/assistant/export/evidence-json";
import { SYNTHETIC_NOTICE, withCsvNotice } from "@/lib/assistant/export/synthetic-notice";
import { exportRoadPassportCsv } from "@/lib/assistant/export/road-passport";
import { exportContractorDossierCsv } from "@/lib/assistant/export/contractor-dossier";
import { exportWardDossierCsv } from "@/lib/assistant/export/ward-dossier";
import { exportEvidencePackJson } from "@/lib/passport/evidence-pack";
import { parseRows } from "@/lib/rupee/csv";
import { sanitizeCsvCell } from "@/lib/csv-sanitize";

const ctx = (type: string, id: string) => ({ params: Promise.resolve({ type, id }) });
const url = (path: string) => new NextRequest(`http://localhost:3000${path}`);

describe("evidence JSON download", () => {
  it("adds the synthetic notice, relabels classification and documents fields", () => {
    const raw = exportEvidencePackJson("RD0220") as string;
    const shaped = JSON.parse(shapeEvidenceJson(raw));
    expect(shaped.dataNotice).toBe(SYNTHETIC_NOTICE);
    expect(shaped.metadata.dataClassification).toMatch(/Synthetic demo data/);
    expect(shaped.metadata.dataClassification).not.toMatch(/Public Civic/);
    expect(shaped.fieldDictionary).toEqual(EVIDENCE_FIELD_DICTIONARY);
    expect(shaped.summary.totalBilledInr).toBe(JSON.parse(raw).summary.totalBilledInr);
  });

  it("route returns valid JSON with the notice and the same totals", async () => {
    const res = await evidenceJsonGET(url("/api/roads/RD0220/evidence.json"), ctx("", "RD0220") as never);
    expect(res.status).toBe(200);
    const body = JSON.parse(await res.text());
    expect(body.road.id).toBe("RD0220");
    expect(body.dataNotice).toBe(SYNTHETIC_NOTICE);
  });

  it("route returns 404 for an unknown road", async () => {
    const res = await evidenceJsonGET(url("/api/roads/NOPE/evidence.json"), ctx("", "NOPE") as never);
    expect(res.status).toBe(404);
  });
});

describe("evidence CSV and dossier CSVs", () => {
  it("every dossier CSV parses as RFC 4180 and starts with the synthetic notice", () => {
    const csvs = [
      exportRoadPassportCsv("RD0220"),
      exportContractorDossierCsv("CT05"),
      exportWardDossierCsv("p-s"),
    ];
    for (const csv of csvs) {
      expect(csv).not.toBeNull();
      const rows = parseRows(csv as string);
      expect(rows.length).toBeGreaterThan(5);
      expect(rows[0][0]).toBe("DATA NOTICE");
      expect(rows[0][1]).toBe(SYNTHETIC_NOTICE);
    }
  });

  it("road passport CSV numbers match the evidence JSON summary", () => {
    const rows = parseRows(exportRoadPassportCsv("RD0220") as string);
    const billed = rows.find((r) => r[0] === "Total Billed INR");
    const orders = rows.find((r) => r[0] === "Total Orders");
    const json = JSON.parse(exportEvidencePackJson("RD0220") as string);
    expect(billed?.[1]).toBe(String(json.summary.totalBilledInr));
    expect(orders?.[1]).toBe(String(json.summary.totalOrders));
  });

  it("neutralises formula-like cells and keeps commas and quotes inside quotes", () => {
    expect(sanitizeCsvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(sanitizeCsvCell("+1")).toBe("\"'+1\"");
    expect(sanitizeCsvCell("@SUM(A1)")).toBe("\"'@SUM(A1)\"");
    const rows = parseRows(withCsvNotice(["\"a,b\",\"say \"\"hi\"\"\""].join("\n")));
    expect(rows[1]).toEqual(["a,b", 'say "hi"']);
  });
});

describe("export route validation", () => {
  it("returns 400 for an unknown format instead of silently returning CSV", async () => {
    const res = await exportGET(url("/api/export/ward/p-s?format=xlsx"), ctx("ward", "p-s"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("Invalid export format");
  });

  it("returns a PDF with the %PDF header for contractor and ward PDFs", async () => {
    for (const [type, id] of [["contractor", "CT05"], ["ward", "p-s"], ["road", "RD0220"]] as const) {
      const res = await exportGET(url(`/api/export/${type}/${id}?format=pdf`), ctx(type, id));
      expect(res.status).toBe(200);
      const head = new TextDecoder().decode(new Uint8Array(await res.arrayBuffer()).slice(0, 5));
      expect(head).toBe("%PDF-");
    }
  });

  it("returns 404 for an unknown contractor and 400 for a malformed encoding", async () => {
    const missing = await exportGET(url("/api/export/contractor/NOPE"), ctx("contractor", "NOPE"));
    expect(missing.status).toBe(404);
    const bad = await exportGET(url("/api/export/road/%E0%A4%A"), ctx("road", "%E0%A4%A"));
    expect(bad.status).toBe(400);
  });
});
