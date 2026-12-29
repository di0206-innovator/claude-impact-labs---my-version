import { RecordNotFound } from "@/components/not-found/RecordNotFound";

export default function NotFound() {
  return (
    <RecordNotFound kind="Place" backHref="/map" backLabel="Open the map" />
  );
}
