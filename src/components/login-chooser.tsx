"use client";

// Välj vem du loggar in som. Formuläret är samma; bara vart länken leder skiljer.
// ?som=admin öppnar Admin direkt, ?som=kund Kund. Kunder har eget konto
// (/mina-sidor) med eget lösenord – helt skilt från företagens.

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { LoginState } from "@/components/login-form";
import { PasswordLogin } from "@/components/password-login";
import { KundLoginForm } from "@/components/kund/auth-forms";
import type { KundFormState } from "@/app/mina-sidor/actions";
import type { PasswordLoginState } from "@/lib/password-login";

type Action = (prev: LoginState, formData: FormData) => Promise<LoginState>;
type PasswordAction = (prev: PasswordLoginState, formData: FormData) => Promise<PasswordLoginState>;
type KundAction = (prev: KundFormState, formData: FormData) => Promise<KundFormState>;
type Role = "kund" | "foretag" | "admin";

const ROLES: { id: Role; label: string }[] = [
  { id: "kund", label: "Kund" },
  { id: "foretag", label: "Företag" },
  { id: "admin", label: "Admin" },
];

export function LoginChooser({
  kontoAction,
  kontoPasswordAction,
  adminAction,
  adminPasswordAction,
  kundAction,
}: {
  kontoAction: Action;
  kontoPasswordAction: PasswordAction;
  adminAction: Action;
  adminPasswordAction: PasswordAction;
  kundAction: KundAction;
}) {
  const som = useSearchParams().get("som");
  const [role, setRole] = useState<Role>(som === "admin" ? "admin" : som === "kund" ? "kund" : "foretag");
  return (
    <div className="w-full max-w-[420px]">
      <div role="tablist" aria-label="Logga in som" className="mb-3 grid grid-cols-3 gap-1 rounded-full bg-fill p-1">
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
      {role === "kund" ? (
        <KundLoginForm key="kund" action={kundAction} back="/mina-sidor" />
      ) : role === "foretag" ? (
        <PasswordLogin
          key="foretag"
          linkAction={kontoAction}
          passwordAction={kontoPasswordAction}
          texts={{
            badge: "Mitt företag",
            intro: "Med mejladressen du anmälde företaget med. Du hamnar direkt på din sida.",
            linkIntro: "Skriv mejladressen du anmälde företaget med, så skickar vi en inloggningslänk. Väl inne kan du skapa ett lösenord.",
            placeholder: "din@mejl.se",
          }}
        />
      ) : (
        <PasswordLogin
          key="admin"
          linkAction={adminAction}
          passwordAction={adminPasswordAction}
          texts={{
            badge: "Admin",
            intro: "Du hamnar direkt i adminpanelen.",
            linkIntro: "Vi skickar en inloggningslänk till din mejl. Väl inne kan du skapa ett lösenord under Inställningar.",
          }}
        />
      )}
    </div>
  );
}
