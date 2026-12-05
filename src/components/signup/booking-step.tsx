"use client";

// Steg 5 i anmälan: hur kunderna ska boka. Antingen en egen bokningslänk
// (samma fält som tidigare) eller Mapsas bokningssystem – nu eller senare.
// Bara fälten för det valda alternativet visas och skickas med.

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { PAYMENT_METHODS, getPaymentMethod, type SignupErrors, type SignupFields } from "@/lib/signup";

type Props = {
  fields: SignupFields;
  set: <K extends keyof SignupFields>(key: K, value: SignupFields[K]) => void;
  errors: SignupErrors;
  err: (k: keyof SignupErrors) => ReactNode;
  label: string;
  input: string;
};

const CHOICES = [
  { id: "egen_lank", name: "Egen bokningslänk", hint: "Har ni redan Bokadirekt, Fresha eller egen sida?" },
  { id: "mapsa", name: "Mapsas bokningssystem", hint: "Skapa ett nytt" },
] as const;

const WHEN = [
  { id: "nu", name: "Gör det nu" },
  { id: "senare", name: "Gör det senare" },
] as const;

// Valt kort markeras med sajtens orange accentfärg.
const card = (on: boolean) =>
  `pressable relative flex min-h-[72px] flex-col items-start justify-center rounded-ui px-4 py-3 pr-11 text-left transition-colors ${
    on ? "bg-accent/5 text-ink ring-2 ring-accent" : "bg-white text-ink ring-1 ring-line hover:ring-ink/40"
  }`;

const pill = (on: boolean) =>
  `pressable h-11 rounded-full px-5 text-base font-medium transition-colors ${
    on ? "bg-accent/5 text-ink ring-2 ring-accent" : "bg-white text-ink ring-1 ring-line hover:ring-ink/40"
  }`;

export function BookingStep({ fields, set, errors, err, label, input }: Props) {
  const type = fields.bokningstyp;
  const method = getPaymentMethod(fields.betalningsmetod);

  return (
    <>
      <input type="hidden" name="bokningstyp" value={type} />
      <div role="radiogroup" aria-labelledby="bokning-rubrik" aria-describedby={errors.bokningstyp ? "fel-bokningstyp" : undefined}>
        <p id="bokning-rubrik" className={label}>
          Hur ska kunderna boka?
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {CHOICES.map((c) => {
            const on = type === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-invalid={Boolean(errors.bokningstyp) && !type}
                onClick={() => set("bokningstyp", c.id)}
                className={card(on)}
              >
                <span className="text-base font-medium">{c.name}</span>
                <span className="mt-0.5 text-sm text-muted">{c.hint}</span>
                {on && (
                  <span className="absolute top-3 right-3 flex size-6 items-center justify-center rounded-full bg-accent text-white">
                    <Check className="size-4" strokeWidth={2.5} aria-hidden />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {err("bokningstyp")}
      </div>

      {type === "egen_lank" && (
        <div>
          <label htmlFor="bokningslank" className={label}>
            Länk till din bokning
          </label>
          <input
            id="bokningslank"
            name="bokningslank"
            className={input}
            value={fields.bokningslank}
            onChange={(e) => set("bokningslank", e.target.value)}
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="bokadirekt.se/places/…"
            aria-invalid={Boolean(errors.bokningslank)}
            aria-describedby={errors.bokningslank ? "fel-bokningslank" : "bokning-hjalp"}
            maxLength={300}
          />
          {err("bokningslank") ?? (
            <p id="bokning-hjalp" className="mt-2 text-sm text-muted">
              Bokadirekt, Fresha, egen hemsida, Instagram – eller ett telefonnummer.
            </p>
          )}
        </div>
      )}

      {type === "mapsa" && (
        <>
          <div role="radiogroup" aria-labelledby="mapsa-nar-rubrik" aria-describedby={errors.mapsaNar ? "fel-mapsaNar" : undefined}>
            <input type="hidden" name="mapsaNar" value={fields.mapsaNar} />
            <p id="mapsa-nar-rubrik" className={label}>
              När vill du sätta upp bokningen?
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {WHEN.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  role="radio"
                  aria-checked={fields.mapsaNar === w.id}
                  data-invalid={Boolean(errors.mapsaNar) && !fields.mapsaNar}
                  onClick={() => set("mapsaNar", w.id)}
                  className={pill(fields.mapsaNar === w.id)}
                >
                  {w.name}
                </button>
              ))}
            </div>
            {err("mapsaNar")}
          </div>

          {fields.mapsaNar === "senare" && (
            <p className="rounded-ui bg-fill px-4 py-3 text-sm text-muted">
              Inga problem – du kan sätta upp bokningen i ditt konto när du vill.
            </p>
          )}

          {fields.mapsaNar === "nu" && (
            <>
              <div role="radiogroup" aria-labelledby="betalning-rubrik" aria-describedby={errors.betalningsmetod ? "fel-betalningsmetod" : undefined}>
                <input type="hidden" name="betalningsmetod" value={fields.betalningsmetod} />
                <p id="betalning-rubrik" className={label}>
                  Betalningsmetod
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={fields.betalningsmetod === m.id}
                      data-invalid={Boolean(errors.betalningsmetod) && !fields.betalningsmetod}
                      onClick={() => set("betalningsmetod", m.id)}
                      className={pill(fields.betalningsmetod === m.id)}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
                {err("betalningsmetod")}
              </div>

              {method && (
                <div>
                  <label htmlFor={method.field} className={label}>
                    {method.label}
                  </label>
                  <input
                    id={method.field}
                    name={method.field}
                    className={input}
                    value={fields[method.field]}
                    onChange={(e) => set(method.field, e.target.value)}
                    inputMode={method.inputMode}
                    autoComplete="off"
                    placeholder={method.placeholder}
                    aria-required
                    aria-invalid={Boolean(errors[method.field])}
                    aria-describedby={errors[method.field] ? `fel-${method.field}` : undefined}
                    maxLength={20}
                  />
                  {err(method.field)}
                </div>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
