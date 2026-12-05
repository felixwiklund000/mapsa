"use client";

// Välj vem du loggar in som. Formuläret är samma; bara vart länken leder skiljer.
// ?som=admin öppnar Admin direkt.

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { LoginForm, type LoginState } from "@/components/login-form";
import { KontoLogin } from "@/components/konto-login";
import type { PasswordLoginState } from "@/app/konto/logga-in/actions";

type Action = (prev: LoginState, formData: FormData) => Promise<LoginState>;
type PasswordAction = (prev: PasswordLoginState, formData: FormData) => Promise<PasswordLoginState>;
type Role = "foretag" | "admin";

const ROLES: { id: Role; label: string }[] = [
  { id: "foretag", label: "Företag" },
  { id: "admin", label: "Admin" },
];

export function LoginChooser({
  kontoAction,
  kontoPasswordAction,
  adminAction,
}: {
  kontoAction: Action;
  kontoPasswordAction: PasswordAction;
  adminAction: Action;
}) {
  const [role, setRole] = useState<Role>(useSearchParams().get("som") === "admin" ? "admin" : "foretag");
  return (
    <div className="w-full max-w-[420px]">
      <div role="tablist" aria-label="Logga in som" className="mb-3 grid grid-cols-2 gap-1 rounded-full bg-fill p-1">
        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            role="tab"
            aria-selected={role === r.id}
            onClick={() => setRole(r.id)}
            className={`h-10 rounded-full text-sm font-medium transition-colors ${role === r.id ? "bg-canvas text-ink shadow-sm" : "text-muted hover:text-ink"}`}
          >
            {r.label}
          </button>
        ))}
      </div>
      {role === "foretag" ? (
        <KontoLogin key="foretag" linkAction={kontoAction} passwordAction={kontoPasswordAction} />
      ) : (
        <LoginForm key="admin" action={adminAction} badge="Admin" intro="Vi skickar en inloggningslänk till din mejl. Du hamnar direkt i adminpanelen." />
      )}
    </div>
  );
}
