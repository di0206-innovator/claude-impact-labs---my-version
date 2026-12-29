/** Disclosure stamped on every downloaded file: the memory-mode seed is synthetic demo data. */
export const SYNTHETIC_NOTICE =
  "Synthetic demo data: names, IDs and figures are generated for demonstration. They are not real BMC records.";

/** Adds the notice as the first CSV row so it survives spreadsheet import. */
export function withCsvNotice(csv: string): string {
  return [`"DATA NOTICE","${SYNTHETIC_NOTICE}"`, csv].join("\n");
}
