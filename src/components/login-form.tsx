"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Mail } from "lucide-react";
import { MapsaLogo } from "@/components/brand";

// Inloggning med länk på mejl – samma formulär för adminpanelen och företagens sida.

export type LoginState = { sent: boolean; email: string; devLink?: string; error?: string } | null;

export function LoginForm({
  action: requestLink,
  badge,
  intro,
  placeholder = "namn@gmail.com",
}: {
  action: (prev: LoginState, formData: FormData) => Promise<LoginState>;
  badge: string;
  intro: string;
  placeholder?: string;
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLink, null);

  return (
    <div className="w-full max-w-[400px] rounded-3xl border border-line bg-canvas p-7 shadow-float sm:p-9">
      <div className="flex items-center gap-2">
        <MapsaLogo className="h-[22px]" />
        <span className="rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-canvas">{badge}</span>
      </div>

      {state?.sent ? (
        <div className="mt-8" role="status">
          <span className="flex size-12 items-center justify-center rounded-full bg-fill">
            <Mail className="size-6" strokeWidth={2} aria-hidden />
          </span>
          <h1 className="mt-5 text-2xl font-bold">Kolla din mejl</h1>
          <p className="mt-2 text-muted">
            Om <strong className="text-ink">{state.email}</strong> har tillgång har vi skickat en inloggningslänk. Den gäller i 15 minuter.
          </p>
          {state.devLink && (
            <a href={state.devLink} className="btn-secondary mt-6 w-full">
              Logga in (bara lokalt)
            </a>
          )}
        </div>
      ) : (
        <form action={action} className="mt-8">
          <h1 className="text-2xl font-bold">Logga in</h1>
          <p className="mt-2 text-muted">{intro}</p>
          <Suspense>
            <LinkError />
          </Suspense>
          <label htmlFor="mejl" className="mt-6 block text-sm font-semibold">
            Mejladress
          </label>
          <input
            id="mejl"
            name="mejl"
            type="email"
            required
            autoComplete="email"
            defaultValue={state?.email ?? ""}
            placeholder={placeholder}
            className="mt-2 h-12 w-full rounded-xl border border-line bg-canvas px-4 text-base outline-none focus:border-ink"
          />
          {state?.error && (
            <p className="mt-2 text-sm text-[#b3261e]" role="alert">
              {state.error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn-primary mt-5 w-full disabled:opacity-60">
            {pending ? "Skickar…" : "Skicka inloggningslänk"}
          </button>
        </form>
      )}
    </div>
  );
}

function LinkError() {
  const params = useSearchParams();
  if (params.get("fel") !== "lank") return null;
  return (
    <p className="mt-4 rounded-xl bg-[#fbe9e7] px-4 py-3 text-sm text-[#b3261e]" role="alert">
      Länken har gått ut eller är ogiltig. Be om en ny nedan.
    </p>
  );
}
