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
    <div className="w-full max-w-[420px] rounded-panel bg-fill p-7 sm:p-10">
      <div className="flex items-center gap-2">
        <MapsaLogo className="h-[22px]" />
        <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-sm font-medium text-muted">{badge}</span>
      </div>

      {state?.sent ? (
        <div className="mt-8" role="status">
          <span className="flex size-12 items-center justify-center rounded-full bg-canvas">
            <Mail className="size-6" strokeWidth={2} aria-hidden />
          </span>
          <h1 className="mt-5 text-2xl font-medium">Kolla din mejl</h1>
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
          <h1 className="text-2xl font-medium">Logga in</h1>
          <p className="mt-2 text-muted">{intro}</p>
          <Suspense>
            <LinkError />
          </Suspense>
          <label htmlFor="mejl" className="mt-6 block text-sm font-medium">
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
            className="field mt-2"
          />
          {state?.error && (
            <p className="mt-2 text-sm text-danger" role="alert">
              {state.error}
            </p>
          )}
          <button type="submit" disabled={pending} className="btn-primary mt-5 w-full">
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
    <p className="mt-4 rounded-ui bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">
      Länken har gått ut eller är ogiltig. Be om en ny nedan.
    </p>
  );
}
