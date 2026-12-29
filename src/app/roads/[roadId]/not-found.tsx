import { RecordNotFound } from "@/components/not-found/RecordNotFound";

export default function NotFound() {
  return (
    <RecordNotFound kind="Road" backHref="/roads" backLabel="Browse roads" />
  );
}
