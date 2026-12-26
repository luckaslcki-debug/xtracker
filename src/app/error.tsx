"use client";

export default function GlobalRouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card page-in mx-auto max-w-xl p-10 text-center">
      <h1 className="text-2xl font-bold">Da ist etwas schiefgelaufen</h1>
      <p className="mt-2 text-dim">Die Seite konnte nicht geladen werden. Das ist nicht deine Schuld.</p>
      <button onClick={reset} className="btn-primary mt-6">Nochmal versuchen</button>
    </div>
  );
}
