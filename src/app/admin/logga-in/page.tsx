import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import { requestLoginLink } from "./actions";

export const metadata: Metadata = { title: "Logga in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <LoginForm action={requestLoginLink} badge="Admin" intro="Vi skickar en inloggningslänk till din mejl." />
    </main>
  );
}
