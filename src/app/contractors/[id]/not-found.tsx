import { RecordNotFound } from "@/components/not-found/RecordNotFound";

export default function NotFound() {
  return (
    <RecordNotFound kind="Contractor" backHref="/contractors" backLabel="Browse contractors" />
  );
}
