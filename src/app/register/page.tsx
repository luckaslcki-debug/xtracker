import Link from "next/link";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Registrieren" };

export default function RegisterPage() {
  return (
    <div className="pt-8">
      <AuthForm mode="register" />
      <p className="mt-4 text-center text-sm text-dim">
        Schon registriert? <Link href="/login" className="text-brand hover:underline">Anmelden</Link>
      </p>
    </div>
  );
}
