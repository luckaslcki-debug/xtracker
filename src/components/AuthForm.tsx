"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "register") {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, name: name || undefined, password }),
        });
        const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
        if (!res.ok || !data?.ok) {
          setError(data?.message ?? `Fehler ${res.status}`);
          return;
        }
      }
      const r = await signIn("credentials", { email, password, redirect: false });
      if (!r || r.error) {
        setError("E-Mail oder Passwort falsch.");
        return;
      }
      router.push("/account");
      router.refresh();
    } catch {
      setError("Server nicht erreichbar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card page-in mx-auto w-full max-w-md space-y-4 p-7">
      <h1 className="text-2xl font-bold">{mode === "login" ? "Willkommen zurück" : "Konto erstellen"}</h1>
      {mode === "register" && (
        <div>
          <label className="label" htmlFor="name">Anzeigename (optional)</label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">E-Mail</label>
        <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="pw">Passwort{mode === "register" ? " (min. 10 Zeichen)" : ""}</label>
        <input
          id="pw" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)}
          minLength={mode === "register" ? 10 : 1} maxLength={72} autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      </div>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "…" : mode === "login" ? "Anmelden" : "Registrieren"}</button>
    </form>
  );
}
