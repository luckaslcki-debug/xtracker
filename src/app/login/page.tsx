import Link from "next/link";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Anmelden" };

export default function LoginPage() {
  return (
    <div className="pt-8">
      <AuthForm mode="login" />
      <p className="mt-4 text-center text-sm text-dim">
        Noch kein Konto? <Link href="/register" className="text-brand hover:underline">Registrieren</Link>
      </p>
    </div>
  );
}
