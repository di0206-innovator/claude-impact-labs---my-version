import { RecordNotFound } from "@/components/not-found/RecordNotFound";

export default function NotFound() {
  return (
    <RecordNotFound kind="Report" backHref="/track" backLabel="Track a report" />
  );
}
