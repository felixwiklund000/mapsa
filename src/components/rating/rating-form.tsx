"use client";

// Betygsätt en utövare: välj 1–5 stjärnor och skriv din mejl. Betyget räknas
// först när du tryckt på länken i mejlet vi skickar.

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Mail, Star } from "lucide-react";
import { submitRating, type RatingState } from "@/app/utovare/[slug]/actions";

const LABELS = ["", "Dåligt", "Mindre bra", "Okej", "Bra", "Mycket bra"];

export function RatingForm({ slug, name }: { slug: string; name: string }) {
  const [state, action, pending] = useActionState<RatingState, FormData>(submitRating, null);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const shown = hover || stars;
  // Bekräftelselänken skickar hit med ?betyg=tack.
  const thanks = useSearchParams().get("betyg") === "tack";

  if (thanks) {
    return (
      <p className="flex items-center gap-3 text-base font-medium" role="status">
        <span className="flex size-8 items-center justify-center rounded-full bg-ink text-white">
          <Check className="size-4" strokeWidth={2.5} aria-hidden />
        </span>
        Tack! Ditt betyg är bekräftat.
      </p>
    );
  }

  if (state?.sent) {
    return (
      <div className="flex gap-4" role="status">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas">
          <Mail className="size-5" strokeWidth={2} aria-hidden />
        </span>
        <div>
          <p className="text-base font-medium">Kolla din mejl</p>
          <p className="mt-1 text-sm text-muted">Tryck på länken vi skickade{state.email ? ` till ${state.email}` : ""} så räknas ditt betyg.</p>
          {state.devLink && (
            <a href={state.devLink} className="btn-secondary btn-sm mt-3">
              Bekräfta (bara lokalt)
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="betyg" value={stars || ""} />
      <input type="text" name="webbplats" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <fieldset>
        <legend className="text-base font-medium">Har du varit hos {name}?</legend>
        <div className="mt-3 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setStars(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} av 5 stjärnor`}
              aria-pressed={stars === n}
              className="pressable -m-1 flex size-11 items-center justify-center"
            >
              <Star className={`size-8 ${n <= shown ? "fill-accent text-accent" : "text-line"}`} strokeWidth={1.5} aria-hidden />
            </button>
          ))}
          <span className="ml-3 text-sm text-muted">{LABELS[shown]}</span>
        </div>
      </fieldset>
      <label htmlFor="betyg-mejl" className="mt-5 block text-sm font-medium">
        Din mejl
      </label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input id="betyg-mejl" name="mejl" type="email" required autoComplete="email" defaultValue={state?.email ?? ""} placeholder="namn@mejl.se" className="field" />
        <button type="submit" disabled={pending || stars === 0} className="btn-primary shrink-0">
          {pending ? "Skickar…" : "Skicka betyg"}
        </button>
      </div>
      {state?.error && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
      <p className="mt-3 text-sm text-muted">Vi skickar en länk för att bekräfta. Ett betyg per mejladress. Mejlen visas aldrig.</p>
    </form>
  );
}
