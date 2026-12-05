"use client";

// Kundens inloggning, nytt konto och glömt lösenord (/mina-sidor).
// "tillbaka" skickas med så att man hamnar där man var – t.ex. på bokningen.

import { useActionState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import type { KundFormState } from "@/app/mina-sidor/actions";
import { KUND_LIMITS } from "@/lib/kund";
import { PASSWORD_MIN } from "@/lib/password-rules";
import { AuthCard, Field, FormError } from "./form-bits";

type Action = (prev: KundFormState, f: FormData) => Promise<KundFormState>;

const withBack = (path: string, back: string) => (back && back !== "/mina-sidor" ? `${path}?tillbaka=${encodeURIComponent(back)}` : path);

export function KundLoginForm({ action: login, back, notice }: { action: Action; back: string; notice?: string }) {
  const [state, action, pending] = useActionState<KundFormState, FormData>(login, null);
  return (
    <AuthCard title="Logga in" intro="Logga in för att boka och se dina bokningar.">
      {notice && (
        <p className="mt-4 rounded-ui bg-canvas px-4 py-3 text-sm" role="status">
          {notice}
        </p>
      )}
      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="tillbaka" value={back} />
        <Field name="mejl" label="Mejladress" type="email" required autoComplete="username" defaultValue={state?.values?.mejl} placeholder="namn@gmail.com" maxLength={KUND_LIMITS.mejl} />
        <Field name="losenord" label="Lösenord" type="password" required autoComplete="current-password" />
        <FormError>{state?.error}</FormError>
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Loggar in…" : "Logga in"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        <Link href="/mina-sidor/glomt-losenord" className="font-medium underline underline-offset-4">
          Glömt lösenord?
        </Link>
      </p>
      <div className="mt-5 border-t border-line pt-5 text-sm text-muted">
        Inget konto än?{" "}
        <Link href={withBack("/mina-sidor/skapa-konto", back)} className="font-medium text-ink underline underline-offset-4">
          Skapa konto
        </Link>
      </div>
    </AuthCard>
  );
}

export function KundSignupForm({ action: create, back }: { action: Action; back: string }) {
  const [state, action, pending] = useActionState<KundFormState, FormData>(create, null);
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  return (
    <AuthCard title="Skapa konto" intro="Med ett konto kan du boka och se dina bokningar.">
      <form action={action} className="mt-6 space-y-4" noValidate>
        <input type="hidden" name="tillbaka" value={back} />
        <Field name="namn" label="Namn" autoComplete="name" required defaultValue={v.namn} error={e.namn} maxLength={KUND_LIMITS.namn} />
        <Field name="telefon" label="Telefonnummer" type="tel" autoComplete="tel" required defaultValue={v.telefon} error={e.telefon} placeholder="070-123 45 67" maxLength={KUND_LIMITS.telefon} />
        <Field name="mejl" label="Mejladress" type="email" autoComplete="email" required defaultValue={v.mejl} error={e.mejl} placeholder="namn@gmail.com" maxLength={KUND_LIMITS.mejl} />
        <Field name="losenord" label="Lösenord" type="password" autoComplete="new-password" required minLength={PASSWORD_MIN} error={e.losenord} hint={`Minst ${PASSWORD_MIN} tecken.`} />
        <Field name="upprepa" label="Skriv lösenordet igen" type="password" autoComplete="new-password" required error={e.upprepa} />
        <FormError>{state?.error}</FormError>
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Skapar konto…" : "Skapa konto"}
        </button>
        <p className="text-sm text-muted">
          Vi sparar uppgifterna för att du ska kunna boka.{" "}
          <Link href="/integritet" className="underline underline-offset-4">
            Så hanterar vi personuppgifter
          </Link>
          .
        </p>
      </form>
      <div className="mt-5 border-t border-line pt-5 text-sm text-muted">
        Har du redan ett konto?{" "}
        <Link href={withBack("/mina-sidor/logga-in", back)} className="font-medium text-ink underline underline-offset-4">
          Logga in
        </Link>
      </div>
    </AuthCard>
  );
}

export function ResetRequestForm({ action: request }: { action: Action }) {
  const [state, action, pending] = useActionState<KundFormState, FormData>(request, null);
  if (state?.ok) {
    return (
      <AuthCard title="Kolla din mejl">
        <p className="mt-4 flex items-start gap-3 text-muted">
          <Mail className="mt-0.5 size-5 shrink-0 text-ink" strokeWidth={2} aria-hidden />
          <span>
            Om det finns ett konto med <strong className="font-medium text-ink">{state.values?.mejl}</strong> har vi skickat en länk dit. Den gäller i 30 minuter.
          </span>
        </p>
        {state.devLink && (
          <p className="mt-4 text-sm break-all">
            Bara lokalt: <a href={state.devLink} className="underline">{state.devLink}</a>
          </p>
        )}
        <Link href="/mina-sidor/logga-in" className="btn-secondary mt-6 w-full">
          Tillbaka till inloggningen
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Glömt lösenord" intro="Skriv mejladressen du skapade kontot med, så skickar vi en länk där du väljer ett nytt lösenord.">
      <form action={action} className="mt-6 space-y-4">
        <Field name="mejl" label="Mejladress" type="email" required autoComplete="email" defaultValue={state?.values?.mejl} error={state?.errors?.mejl} placeholder="namn@gmail.com" />
        <FormError>{state?.error}</FormError>
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Skickar…" : "Skicka länk"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        <Link href="/mina-sidor/logga-in" className="font-medium underline underline-offset-4">
          Tillbaka till inloggningen
        </Link>
      </p>
    </AuthCard>
  );
}

export function ResetForm({ action: reset, token }: { action: Action; token: string }) {
  const [state, action, pending] = useActionState<KundFormState, FormData>(reset, null);
  const e = state?.errors ?? {};
  return (
    <AuthCard title="Välj ett nytt lösenord">
      <form action={action} className="mt-6 space-y-4">
        <input type="hidden" name="t" value={token} />
        <Field name="losenord" label="Nytt lösenord" type="password" autoComplete="new-password" required minLength={PASSWORD_MIN} error={e.losenord} hint={`Minst ${PASSWORD_MIN} tecken.`} />
        <Field name="upprepa" label="Skriv det igen" type="password" autoComplete="new-password" required error={e.upprepa} />
        <FormError>{state?.error}</FormError>
        {state?.error && (
          <Link href="/mina-sidor/glomt-losenord" className="block text-sm font-medium underline underline-offset-4">
            Be om en ny länk
          </Link>
        )}
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "Sparar…" : "Spara och logga in"}
        </button>
      </form>
    </AuthCard>
  );
}
