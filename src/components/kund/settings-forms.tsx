"use client";

// Kundens inställningar: uppgifter, profilbild, lösenord och radera konto.

import { useActionState, useRef, useState, useTransition } from "react";
import { Camera, Check, Trash2 } from "lucide-react";
import {
  changeKundPassword,
  deleteKundAccount,
  removeKundBildAction,
  saveKundProfile,
  uploadKundBild,
  type KundFormState,
} from "@/app/mina-sidor/actions";
import type { Kund } from "@/lib/db/kunder";
import { KUND_LIMITS } from "@/lib/kund";
import { PASSWORD_MIN } from "@/lib/password-rules";
import { KundAvatar } from "./avatar";
import { Field, FormError } from "./form-bits";

function Saved({ children = "Sparat." }: { children?: string }) {
  return (
    <p className="flex items-center gap-2 text-sm font-medium" role="status">
      <Check className="size-4 text-success" strokeWidth={2.5} aria-hidden /> {children}
    </p>
  );
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="card" aria-labelledby={id}>
      <div className="border-b border-line px-5 py-4">
        <h2 id={id} className="font-medium">
          {title}
        </h2>
        {intro && <p className="mt-0.5 text-sm text-muted">{intro}</p>}
      </div>
      <div className="px-5 py-5">{children}</div>
    </section>
  );
}

export function ProfileForm({ kund }: { kund: Kund }) {
  const [state, action, pending] = useActionState<KundFormState, FormData>(saveKundProfile, null);
  const e = state?.errors ?? {};
  const v = state?.values ?? kund;
  return (
    <Section id="uppgifter" title="Dina uppgifter" intro="Visas för företaget när du bokar.">
      <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field name="namn" label="Namn" autoComplete="name" required defaultValue={v.namn} error={e.namn} maxLength={KUND_LIMITS.namn} />
        <Field name="telefon" label="Telefonnummer" type="tel" autoComplete="tel" required defaultValue={v.telefon} error={e.telefon} maxLength={KUND_LIMITS.telefon} />
        <div className="sm:col-span-2">
          <Field name="mejl" label="Mejladress" type="email" autoComplete="email" required defaultValue={v.mejl} error={e.mejl} maxLength={KUND_LIMITS.mejl} hint="Du loggar in med den här adressen." />
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={pending} className="btn-primary btn-sm">
            {pending ? "Sparar…" : "Spara"}
          </button>
          {state?.ok && <Saved />}
          <FormError>{state?.error}</FormError>
        </div>
      </form>
    </Section>
  );
}

export function PictureForm({ kund }: { kund: Kund }) {
  const [state, upload, uploading] = useActionState<KundFormState, FormData>(uploadKundBild, null);
  const [busy, start] = useTransition();
  const [removing, startRemove] = useTransition();
  const [pickError, setPickError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setPickError(null);
    try {
      const blob = await squareWebp(file);
      const fd = new FormData();
      fd.set("bild", blob, "profil.webp");
      start(() => upload(fd));
    } catch {
      setPickError("Bilden gick inte att läsa. Prova en JPG eller PNG.");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  const working = uploading || busy;
  return (
    <Section id="profilbild" title="Profilbild">
      <div className="flex flex-wrap items-center gap-5">
        <KundAvatar kund={kund} size={88} />
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} id="profilbild-fil" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onPick(e.target.files?.[0])} />
          <label htmlFor="profilbild-fil" className={`btn-secondary btn-sm cursor-pointer ${working ? "pointer-events-none opacity-60" : ""}`}>
            <Camera className="size-4" strokeWidth={2} aria-hidden />
            {working ? "Laddar upp…" : kund.bild_version ? "Byt bild" : "Ladda upp bild"}
          </label>
          {kund.bild_version && (
            <button type="button" disabled={removing} onClick={() => startRemove(() => removeKundBildAction())} className="btn-secondary btn-sm">
              <Trash2 className="size-4" strokeWidth={2} aria-hidden />
              Ta bort
            </button>
          )}
        </div>
      </div>
      <div className="mt-3">
        <FormError>{pickError ?? state?.error}</FormError>
        {state?.ok && !working && <Saved>Bilden är sparad.</Saved>}
      </div>
    </Section>
  );
}

/** Beskär till en kvadrat (mitten), högst 512 px, som WebP. */
async function squareWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(512, side);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  for (const q of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", q));
    if (blob && blob.size < 850_000) return blob;
  }
  throw new Error("för stor");
}

export function ChangePasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<KundFormState, FormData>(changeKundPassword, null);
  const e = state?.errors ?? {};
  return (
    <Section id="losenord" title="Byt lösenord">
      <form action={action} className="grid gap-4 sm:grid-cols-2" noValidate>
        <input type="email" name="mejl" value={email} autoComplete="username" readOnly hidden />
        <div className="sm:col-span-2">
          <Field name="nuvarande" label="Nuvarande lösenord" type="password" autoComplete="current-password" required error={e.nuvarande} />
        </div>
        <Field name="losenord" label="Nytt lösenord" type="password" autoComplete="new-password" required minLength={PASSWORD_MIN} error={e.losenord} hint={`Minst ${PASSWORD_MIN} tecken.`} />
        <Field name="upprepa" label="Skriv det igen" type="password" autoComplete="new-password" required error={e.upprepa} />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={pending} className="btn-primary btn-sm">
            {pending ? "Sparar…" : "Byt lösenord"}
          </button>
          {state?.ok && <Saved>Lösenordet är bytt.</Saved>}
        </div>
      </form>
    </Section>
  );
}

export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<KundFormState, FormData>(deleteKundAccount, null);
  return (
    <Section id="radera" title="Radera konto" intro="Ditt konto, dina uppgifter och din profilbild tas bort. Bokningar som väntar på företaget avbryts. Det går inte att ångra.">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn-secondary btn-sm text-danger">
          Radera mitt konto
        </button>
      ) : (
        <form action={action} className="space-y-4">
          <Field name="bekrafta" label="Skriv ditt lösenord för att bekräfta" type="password" autoComplete="current-password" required error={state?.errors?.bekrafta} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className="btn-primary btn-sm bg-danger!">
              {pending ? "Raderar…" : "Radera kontot"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary btn-sm">
              Avbryt
            </button>
          </div>
        </form>
      )}
    </Section>
  );
}
