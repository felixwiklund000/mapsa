"use client";

// Steg 1 i anmälan: företagsform (AB, enskild firma eller UF-företag) och
// uppgifterna som hör till den. Bara fälten för den valda formen visas – och
// bara de skickas med, eftersom de andra inte finns i formuläret.

import type { ReactNode } from "react";
import { Info, Plus, X } from "lucide-react";
import { FORETAGSFORMER, type SignupErrors, type SignupFields } from "@/lib/signup";

type Props = {
  fields: SignupFields;
  set: <K extends keyof SignupFields>(key: K, value: SignupFields[K]) => void;
  errors: SignupErrors;
  err: (k: keyof SignupErrors) => ReactNode;
  label: string;
  input: string;
};

export function CompanyFormStep({ fields, set, errors, err, label, input }: Props) {
  const form = fields.foretagsform;

  // Det registrerade namnet fyller i "Företagsnamn" (steg 2) så länge man inte skrivit något eget där.
  function setName(key: "registreratNamn" | "ufNamn", value: string) {
    if (!fields.foretagsnamn.trim() || fields.foretagsnamn === fields[key]) set("foretagsnamn", value.slice(0, 80));
    set(key, value);
  }

  const field = (key: keyof SignupFields, text: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={key} className={label}>
        {text}
      </label>
      <input
        id={key}
        name={key}
        className={input}
        value={fields[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `fel-${key}` : undefined}
        {...extra}
      />
      {err(key)}
    </div>
  );

  return (
    <>
      <input type="hidden" name="foretagsform" value={form} />
      <div role="radiogroup" aria-labelledby="foretagsform-rubrik" aria-describedby={errors.foretagsform ? "fel-foretagsform" : undefined}>
        <p id="foretagsform-rubrik" className={label}>
          Företagsform
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {FORETAGSFORMER.map((f) => {
            const on = form === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-invalid={Boolean(errors.foretagsform) && !form}
                onClick={() => set("foretagsform", f.id)}
                className={`pressable flex min-h-[72px] flex-col items-start justify-center rounded-ui px-4 py-3 text-left transition-colors ${
                  on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-line hover:ring-ink/40"
                }`}
              >
                <span className="text-base font-medium">{f.name}</span>
                <span className={`mt-0.5 text-sm ${on ? "text-white/70" : "text-muted"}`}>{f.hint}</span>
              </button>
            );
          })}
        </div>
        {err("foretagsform")}
      </div>

      {(form === "ab" || form === "enskild") && (
        <>
          {field("orgnr", "Organisationsnummer", {
            inputMode: "numeric",
            autoComplete: "off",
            placeholder: form === "ab" ? "556677-8899" : "ÅÅMMDD-NNNN",
            maxLength: 20,
          })}
          {field("registreratNamn", "Registrerat företagsnamn", { autoComplete: "organization", maxLength: 120 })}
          <div role="radiogroup" aria-labelledby="fskatt-rubrik">
            <input type="hidden" name="fSkatt" value={fields.fSkatt} />
            <p id="fskatt-rubrik" className={label}>
              Har F-skatt
            </p>
            <div className="mt-2 flex gap-2">
              {(["ja", "nej"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={fields.fSkatt === v}
                  onClick={() => set("fSkatt", fields.fSkatt === v ? "" : v)}
                  className={`pressable h-11 min-w-20 rounded-full px-5 text-base font-medium transition-colors ${
                    fields.fSkatt === v ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-line hover:ring-ink/40"
                  }`}
                >
                  {v === "ja" ? "Ja" : "Nej"}
                </button>
              ))}
            </div>
            {err("fSkatt")}
          </div>
        </>
      )}

      {form === "uf" && (
        <>
          <p className="flex items-start gap-2 rounded-ui bg-fill px-4 py-3 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden />
            UF-företag har inget organisationsnummer och ingen F-skatt.
          </p>
          <div>
            <label htmlFor="ufNamn" className={label}>
              UF-företagets namn
            </label>
            <input
              id="ufNamn"
              name="ufNamn"
              className={input}
              value={fields.ufNamn}
              onChange={(e) => setName("ufNamn", e.target.value)}
              autoComplete="organization"
              maxLength={120}
              aria-invalid={Boolean(errors.ufNamn)}
              aria-describedby={errors.ufNamn ? "fel-ufNamn" : undefined}
            />
            {err("ufNamn")}
          </div>
          {field("skolaOrt", "Skola och ort", { placeholder: "t.ex. Af Chapman, Karlskrona", maxLength: 160 })}
          <Owners fields={fields} set={set} errors={errors} err={err} label={label} input={input} />
          {field("lararNamn", "Kontaktlärarens namn", { autoComplete: "off", maxLength: 80 })}
          {field("lararMejl", "Kontaktlärarens mejl", { type: "email", inputMode: "email", autoCapitalize: "off", autoComplete: "off", maxLength: 160 })}
          {field("lasar", "Läsår", { inputMode: "numeric", placeholder: "2026/2027", maxLength: 9 })}
        </>
      )}
    </>
  );
}

// Delägare: ett fält per namn, lägg till och ta bort. Skickas som en rad per namn.
function Owners({ fields, set, errors, err, label, input }: Props) {
  const rows = fields.delagare === "" ? [""] : fields.delagare.split("\n");
  const update = (next: string[]) => set("delagare", next.join("\n"));

  return (
    <fieldset aria-describedby={errors.delagare ? "fel-delagare" : undefined}>
      <legend className={label}>Delägare</legend>
      <input type="hidden" name="delagare" value={fields.delagare} />
      <ul className="mt-2 space-y-2">
        {rows.map((name, i) => (
          <li key={i} className="flex items-center gap-2">
            <input
              aria-label={`Delägare ${i + 1}`}
              className={input.replace("mt-2 ", "")}
              value={name}
              onChange={(e) => update(rows.map((r, j) => (j === i ? e.target.value.replace(/\n/g, " ") : r)))}
              autoComplete="off"
              maxLength={80}
              placeholder="För- och efternamn"
              aria-invalid={Boolean(errors.delagare) && !name.trim()}
            />
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => update(rows.filter((_, j) => j !== i))}
                aria-label={`Ta bort ${name.trim() || `delägare ${i + 1}`}`}
                className="pressable flex size-14 shrink-0 items-center justify-center rounded-ui text-muted ring-1 ring-line hover:text-ink hover:ring-ink/40"
              >
                <X className="size-5" strokeWidth={2} aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      {rows.length < 20 && (
        <button
          type="button"
          onClick={() => update([...rows, ""])}
          className="pressable mt-3 inline-flex h-11 items-center gap-2 rounded-full px-4 text-base font-medium ring-1 ring-line hover:ring-ink/40"
        >
          <Plus className="size-4" strokeWidth={2.25} aria-hidden />
          Lägg till delägare
        </button>
      )}
      {err("delagare")}
    </fieldset>
  );
}
