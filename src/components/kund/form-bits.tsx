// Små byggstenar för kundens formulär (/mina-sidor): fält med etikett och fel.

import type { InputHTMLAttributes, ReactNode } from "react";
import { MapsaLogo } from "@/components/brand";

export function Field({
  name,
  label,
  error,
  hint,
  ...input
}: { name: string; label: string; error?: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const id = `f-${name}`;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-fel` : hint ? `${id}-hjalp` : undefined}
        className="field mt-2"
        {...input}
      />
      {error ? (
        <p id={`${id}-fel`} className="mt-1.5 text-sm text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hjalp`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p className="text-sm text-danger" role="alert">
      {children}
    </p>
  );
}

/** Rutan runt inloggning, skapa konto och nytt lösenord. */
export function AuthCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="w-full max-w-[420px] rounded-panel bg-fill p-7 sm:p-10">
      <div className="flex items-center gap-2">
        <MapsaLogo className="h-[22px]" />
        <span className="rounded-full border border-line bg-canvas px-2.5 py-0.5 text-sm font-medium text-muted">Mina sidor</span>
      </div>
      <h1 className="mt-8 text-2xl font-medium">{title}</h1>
      {intro && <p className="mt-2 text-muted">{intro}</p>}
      {children}
    </div>
  );
}
