"use client";

// Företagets inloggning: mejl + lösenord, eller länk på mejlen (för den som
// inte skapat något lösenord än eller har glömt det).

import { useActionState, useState } from "react";
import { MapsaLogo } from "@/components/brand";
import { LoginForm, type LoginState } from "@/components/login-form";
import type { PasswordLoginState } from "@/app/konto/logga-in/actions";

type LinkAction = (prev: LoginState, formData: FormData) => Promise<LoginState>;
type PasswordAction = (prev: PasswordLoginState, formData: FormData) => Promise<PasswordLoginState>;

export function KontoLogin({ linkAction, passwordAction }: { linkAction: LinkAction; passwordAction: PasswordAction }) {
  const [mode, setMode] = useState<"losenord" | "lank">("losenord");

  if (mode === "lank") {
    return (
      <div>
        <LoginForm
          action={linkAction}
          badge="Mitt företag"
          intro="Skriv mejladressen du anmälde företaget med, så skickar vi en inloggningslänk. Väl inne kan du skapa ett lösenord."
          placeholder="din@mejl.se"
        />
        <button type="button" onClick={() => setMode("losenord")} className="mt-4 w-full text-center text-sm font-medium underline underline-offset-4">
          Logga in med lösenord i stället
        </button>
      </div>
    );
  }
  return <PasswordForm action={passwordAction} onUseLink={() => setMode("lank")} />;
}

function PasswordForm({ action: login, onUseLink }: { action: PasswordAction; onUseLink: () => void }) {
  const [state, action, pending] = useActionState<PasswordLoginState, FormData>(login, null);
  return (
    <div className="w-full rounded-panel bg-fill p-7 sm:p-10">
      <div className="flex items-center gap-2">
        <MapsaLogo className="h-[22px]" />
        <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-sm font-medium text-muted">Mitt företag</span>
      </div>
      <form action={action} className="mt-8">
        <h1 className="text-2xl font-medium">Logga in</h1>
        <p className="mt-2 text-muted">Med mejladressen du anmälde företaget med. Du hamnar direkt på din sida.</p>
        <label htmlFor="konto-mejl" className="mt-6 block text-sm font-medium">
          Mejladress
        </label>
        <input
          id="konto-mejl"
          name="mejl"
          type="email"
          required
          autoComplete="username"
          defaultValue={state?.email ?? ""}
          placeholder="din@mejl.se"
          className="field mt-2"
        />
        <label htmlFor="konto-losenord" className="mt-4 block text-sm font-medium">
          Lösenord
        </label>
        <input id="konto-losenord" name="losenord" type="password" required autoComplete="current-password" className="field mt-2" />
        {state?.error && (
          <p className="mt-2 text-sm text-danger" role="alert">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary mt-5 w-full">
          {pending ? "Loggar in…" : "Logga in"}
        </button>
      </form>
      <div className="mt-5 border-t border-line pt-5 text-sm text-muted">
        Inget lösenord än, eller glömt det?{" "}
        <button type="button" onClick={onUseLink} className="font-medium text-ink underline underline-offset-4">
          Få en inloggningslänk på mejlen
        </button>
      </div>
    </div>
  );
}
