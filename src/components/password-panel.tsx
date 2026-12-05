"use client";

// Skapa, byta eller ta bort lösenordet – på /konto och i adminpanelen.

import { useActionState, useState } from "react";
import { Check, KeyRound } from "lucide-react";
import { PASSWORD_MIN, type PasswordState } from "@/lib/password-rules";

export function PasswordPanel({
  email,
  hasPassword,
  setAction,
  removeAction,
  intro,
}: {
  email: string;
  hasPassword: boolean;
  setAction: (prev: PasswordState, f: FormData) => Promise<PasswordState>;
  removeAction: () => Promise<void>;
  intro: string;
}) {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setAction, null);
  const [open, setOpen] = useState(!hasPassword);
  // När ett lösenord sparats: stäng formuläret och visa en bekräftelse.
  const [handled, setHandled] = useState<PasswordState>(null);
  const [saved, setSaved] = useState(false);
  if (state !== handled) {
    setHandled(state);
    if (state?.ok) {
      setSaved(true);
      setOpen(false);
    }
  }
  const has = hasPassword || saved;

  return (
    <section className="card" aria-labelledby="losenord-rubrik">
      <div className="flex items-start gap-4 px-5 py-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-ui bg-fill">
          <KeyRound className="size-5" strokeWidth={2} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="losenord-rubrik" className="font-medium">
            Lösenord
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {has
              ? "Du loggar in med mejl och lösenord. Mejllänken fungerar också om du glömmer det."
              : intro}
          </p>
        </div>
        {has && !open && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setSaved(false);
            }} className="btn-secondary btn-sm shrink-0">
            Byt
          </button>
        )}
      </div>

      {saved && (
        <p className="flex items-center gap-2 border-t border-line px-5 py-4 text-sm font-medium" role="status">
          <Check className="size-4 text-success" strokeWidth={2.5} aria-hidden /> Lösenordet är sparat.
        </p>
      )}
      {open && (
          <form action={action} className="grid gap-4 border-t border-line px-5 py-5 sm:grid-cols-2">
            {/* Hjälper lösenordshanterare att koppla lösenordet till rätt adress. */}
            <input type="email" name="mejl" value={email} autoComplete="username" readOnly hidden />
            <div>
              <label htmlFor="nytt-losenord" className="block text-sm font-medium">
                {has ? "Nytt lösenord" : "Lösenord"}
              </label>
              <input
                id="nytt-losenord"
                name="losenord"
                type="password"
                required
                minLength={PASSWORD_MIN}
                autoComplete="new-password"
                aria-invalid={state?.field === "losenord"}
                aria-describedby="losenord-hjalp"
                className="field mt-2"
              />
              <p id="losenord-hjalp" className="mt-1.5 text-sm text-muted">
                Minst {PASSWORD_MIN} tecken.
              </p>
            </div>
            <div>
              <label htmlFor="upprepa-losenord" className="block text-sm font-medium">
                Skriv det igen
              </label>
              <input
                id="upprepa-losenord"
                name="upprepa"
                type="password"
                required
                autoComplete="new-password"
                aria-invalid={state?.field === "upprepa"}
                className="field mt-2"
              />
            </div>
            {state?.error && (
              <p className="text-sm text-danger sm:col-span-2" role="alert">
                {state.error}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <button type="submit" disabled={pending} className="btn-primary btn-sm">
                {pending ? "Sparar…" : "Spara lösenord"}
              </button>
              {has && (
                <button type="button" onClick={() => setOpen(false)} className="btn-secondary btn-sm">
                  Avbryt
                </button>
              )}
            </div>
          </form>
      )}

      {has && !open && (
        <form action={removeAction} className="border-t border-line px-5 py-3">
          <button type="submit" className="text-sm text-muted underline underline-offset-4 hover:text-ink">
            Ta bort lösenordet och logga bara in med mejllänk
          </button>
        </form>
      )}
    </section>
  );
}
