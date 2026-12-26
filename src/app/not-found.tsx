import ErrorPanel from "@/components/ErrorPanel";

export default function NotFound() {
  return <ErrorPanel code="NOT_FOUND" message="Diesen Spieler oder diese Seite gibt es nicht. Prüfe Schreibweise und Plattform." />;
}
