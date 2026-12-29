import { RecordNotFound } from "@/components/not-found/RecordNotFound";

export default function NotFound() {
  return (
    <RecordNotFound kind="Receipt" backHref="/track" backLabel="Track a report" />
  );
}
