"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ActionButton({ endpoint, method, body, label, variant = "ghost", redirectTo }: {
  endpoint: string;
  method: "POST" | "DELETE";
  body: unknown;
  label: string;
  variant?: "ghost" | "primary";
  redirectTo?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (!res.ok || !data?.ok) {
        setErr(data?.message ?? `Fehler ${res.status}`);
        return;
      }
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch {
      setErr("Server nicht erreichbar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button onClick={run} disabled={busy} className={variant === "primary" ? "btn-primary" : "btn-ghost"}>
        {busy ? "…" : label}
      </button>
      {err && <span role="alert" className="mt-1 text-xs text-bad">{err}</span>}
    </span>
  );
}
