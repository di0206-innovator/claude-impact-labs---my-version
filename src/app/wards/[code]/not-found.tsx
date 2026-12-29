import { RecordNotFound } from "@/components/not-found/RecordNotFound";

export default function NotFound() {
  return (
    <RecordNotFound kind="Ward" backHref="/wards" backLabel="Browse wards" />
  );
}
