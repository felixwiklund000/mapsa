"use client";

// Formuläret där företaget ändrar sin profil. Kontrolleras igen på servern
// (saveCompany). Fält som inte ingår i planen visas låsta med vad som krävs.

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { Check, Lock, MapPin, Plus, Trash2 } from "lucide-react";
import { saveCompany, type SaveState } from "@/app/konto/actions";
import { BookingSettings, type BookingSettingsValue } from "./booking-settings";

type Service = { name: string; price: string; duration: string };
type Company = {
  id: number;
  name: string;
  category: string;
  address: string;
  lat: number;
  lng: number;
  booking_url: string;
  booking: BookingSettingsValue;
  email: string;
  phone: string;
  opening_hours: string;
  description: string;
  campaign: string;
  video_url: string;
  services: Service[];
};

const input =
  "h-12 w-full rounded-ui border border-line bg-canvas px-4 text-base outline-none focus:border-ink aria-[invalid=true]:border-danger";
const labelCls = "mb-1.5 block text-sm font-medium";

export function EditForm({
  company,
  categories,
  plan,
}: {
  company: Company;
  categories: { slug: string; name: string }[];
  plan: { name: string; description: number; campaign: boolean; video: boolean };
}) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveCompany, null);
  const [services, setServices] = useState<Service[]>(company.services.length ? company.services : [{ name: "", price: "", duration: "" }]);
  const [description, setDescription] = useState(company.description);
  const e = state?.errors ?? {};

  return (
    <form action={action} className="space-y-6" noValidate>
      <input type="hidden" name="id" value={company.id} />

      <Section title="Företaget">
        <Field label="Företagsnamn" error={e.name}>
          <input name="name" defaultValue={company.name} maxLength={80} className={input} aria-invalid={Boolean(e.name)} />
        </Field>
        <Field label="Kategori" error={e.category}>
          <select name="category" defaultValue={company.category} className={`${input} appearance-none`}>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <AddressInput initial={company} error={e.address} />
        <Field label="Öppettider" hint="T.ex. Mån–fre 9–18, lör 10–14" error={e.opening_hours}>
          <input name="opening_hours" defaultValue={company.opening_hours} maxLength={200} className={input} />
        </Field>
        <Field label={`Beskrivning (${description.length}/${plan.description})`} error={e.description}>
          <textarea
            name="description"
            value={description}
            onChange={(ev) => setDescription(ev.target.value)}
            maxLength={plan.description}
            rows={5}
            className={`${input} h-auto py-3`}
            placeholder="Berätta kort om dig och det du erbjuder."
          />
        </Field>
      </Section>

      <Section title="Bokning och kontakt">
        <BookingSettings
          initial={company.booking}
          errors={e}
          input={input}
          hasTimedService={services.some((sv) => sv.name.trim().length >= 2 && /^\d+$/.test(sv.price.trim()) && /^\d+$/.test(sv.duration.trim()))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Telefon" error={e.phone}>
            <input name="phone" defaultValue={company.phone} maxLength={40} className={input} inputMode="tel" />
          </Field>
          <Field label="Mejl" hint="Du loggar in med den här adressen." error={e.email}>
            <input name="email" type="email" defaultValue={company.email} maxLength={160} className={input} />
          </Field>
        </div>
      </Section>

      <Section title="Tjänster och priser" description="Det lägsta priset visas på din prislapp på kartan. Med Mapsas bokningssystem går bara tjänster med minuter att boka.">
        {e.services && <p className="text-sm text-danger">{e.services}</p>}
        <ul className="space-y-3">
          {services.map((s, i) => (
            <li key={i}>
              <div className="grid grid-cols-[minmax(0,1fr)_96px_40px] gap-2 sm:grid-cols-[minmax(0,1fr)_110px_110px_40px]">
                <input
                  name="service_name"
                  aria-label={`Tjänst ${i + 1}`}
                  placeholder="Tjänst"
                  value={s.name}
                  onChange={(ev) => setServices(services.map((x, j) => (j === i ? { ...x, name: ev.target.value } : x)))}
                  maxLength={80}
                  className={input}
                  aria-invalid={Boolean(e[`service_${i}`])}
                />
                <input
                  name="service_price"
                  aria-label={`Pris för tjänst ${i + 1} (kr)`}
                  placeholder="Pris, kr"
                  inputMode="numeric"
                  value={s.price}
                  onChange={(ev) => setServices(services.map((x, j) => (j === i ? { ...x, price: ev.target.value } : x)))}
                  maxLength={7}
                  className={input}
                />
                <input
                  name="service_duration"
                  aria-label={`Längd för tjänst ${i + 1} (minuter)`}
                  placeholder="Minuter"
                  inputMode="numeric"
                  value={s.duration}
                  onChange={(ev) => setServices(services.map((x, j) => (j === i ? { ...x, duration: ev.target.value } : x)))}
                  maxLength={3}
                  className={`${input} max-sm:col-span-2 max-sm:row-start-2`}
                />
                <button
                  type="button"
                  onClick={() => setServices(services.length > 1 ? services.filter((_, j) => j !== i) : [{ name: "", price: "", duration: "" }])}
                  aria-label={`Ta bort tjänst ${i + 1}`}
                  className="flex size-12 items-center justify-center rounded-ui text-muted hover:bg-fill hover:text-ink max-sm:col-start-3 max-sm:row-start-1 max-sm:size-10 max-sm:self-center"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
              {e[`service_${i}`] && <p className="mt-1 text-sm text-danger">{e[`service_${i}`]}</p>}
            </li>
          ))}
        </ul>
        {services.length < 12 && (
          <button
            type="button"
            onClick={() => setServices([...services, { name: "", price: "", duration: "" }])}
            className="btn-secondary btn-sm"
          >
            <Plus className="size-4" aria-hidden /> Lägg till tjänst
          </button>
        )}
      </Section>

      <Section title="Kampanj och video">
        {plan.campaign ? (
          <Field label="Erbjudande" hint="Visas på din profil, t.ex. ”20 % på första besöket i december”. Högst 140 tecken." error={e.campaign}>
            <input name="campaign" defaultValue={company.campaign} maxLength={140} className={input} />
          </Field>
        ) : (
          <Locked title="Erbjudande på profilen" plan="Bas" />
        )}
        {plan.video ? (
          <Field label="Video" hint="Länk till YouTube eller Vimeo." error={e.video_url}>
            <input name="video_url" defaultValue={company.video_url} maxLength={400} className={input} inputMode="url" />
          </Field>
        ) : (
          <Locked title="Video på profilen" plan="VIP" />
        )}
      </Section>

      <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-fill/95 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-ui sm:border sm:bg-canvas sm:px-5">
        <button type="submit" disabled={pending} className="btn-primary h-12 px-8 disabled:opacity-60 max-sm:flex-1">
          {pending ? "Sparar…" : "Spara ändringar"}
        </button>
        {state?.ok && !pending && (
          <p className="flex items-center gap-1.5 text-sm font-medium text-success" role="status">
            <Check className="size-4" aria-hidden /> Sparat – syns direkt på Mapsa.
          </p>
        )}
        {state?.errors && !pending && (
          <p className="text-sm font-medium text-danger" role="alert">
            {e.form ?? "Kontrollera fälten som är markerade."}
          </p>
        )}
      </div>
    </form>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-ui border border-line bg-canvas p-5">
      <h2 className="font-medium">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
      {error ? <span className="mt-1 block text-sm text-danger">{error}</span> : hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

function Locked({ title, plan }: { title: string; plan: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-ui bg-fill px-4 py-3">
      <span className="flex items-center gap-2 text-sm font-medium">
        <Lock className="size-4 text-muted" aria-hidden /> {title}
      </span>
      <Link href="/konto/prenumeration" className="shrink-0 text-sm font-medium underline underline-offset-4">
        Ingår i {plan}
      </Link>
    </div>
  );
}

// Adress med förslag (samma källa som anmälan: /api/adress, bara Blekinge).
type Suggestion = { label: string; lat: number; lng: number };

function AddressInput({ initial, error }: { initial: { address: string; lat: number; lng: number }; error?: string }) {
  const [value, setValue] = useState(initial.address);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>({ lat: initial.lat, lng: initial.lng });
  const [results, setResults] = useState<Suggestion[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function search(q: string) {
    clearTimeout(timer.current);
    if (q.trim().length < 3) return setResults([]);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/adress?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as { results: Suggestion[] };
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      }
    }, 300);
  }

  return (
    <div className="relative">
      <label htmlFor="address" className={labelCls}>
        Adress
      </label>
      <input
        id="address"
        name="address"
        value={value}
        onChange={(ev) => {
          setValue(ev.target.value);
          setCoords(null);
          search(ev.target.value);
        }}
        onBlur={() => setTimeout(() => setResults([]), 150)}
        autoComplete="off"
        maxLength={160}
        className={`${input} pr-11`}
        aria-invalid={Boolean(error)}
      />
      {coords && <MapPin className="absolute top-[46px] right-4 size-5 text-accent" aria-label="Placerad på kartan" />}
      <input type="hidden" name="lat" value={coords?.lat ?? ""} />
      <input type="hidden" name="lng" value={coords?.lng ?? ""} />
      {results.length > 0 && (
        <ul role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-ui border border-line bg-canvas py-1 shadow-float">
          {results.map((r) => (
            <li
              key={r.label}
              role="option"
              aria-selected={false}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={() => {
                setValue(r.label);
                setCoords({ lat: r.lat, lng: r.lng });
                setResults([]);
              }}
              className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm hover:bg-fill"
            >
              <MapPin className="size-4 text-muted" aria-hidden />
              {r.label}
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p className="mt-1 text-sm text-danger">{error}</p>
      ) : (
        !coords && <p className="mt-1 text-sm text-muted">Välj adressen i listan så hamnar du rätt på kartan.</p>
      )}
    </div>
  );
}
