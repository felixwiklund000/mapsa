"use client";

// Knapp som först visar en bekräftelseruta (en riktig <dialog>, fungerar med
// tangentbord och skärmläsare). Bekräftar man skickas formuläret till servern.

import { useRef } from "react";
import { useFormStatus } from "react-dom";

type Props = {
  label: React.ReactNode;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  action: (formData: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  className?: string;
  danger?: boolean;
};

export function ConfirmButton({ label, title, message, confirmLabel, cancelLabel, action, fields, className = "btn-secondary btn-sm", danger = true }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className={className}>
        {label}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`${fields.id}-${confirmLabel}-rubrik`}
        className="m-auto w-[calc(100%-32px)] max-w-md rounded-panel bg-canvas p-0 text-ink shadow-xl backdrop:bg-ink/40"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close(); // klick utanför rutan
        }}
      >
        <form action={action} className="p-6 sm:p-7">
          {Object.entries(fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <h2 id={`${fields.id}-${confirmLabel}-rubrik`} className="text-lg font-medium">
            {title}
          </h2>
          <div className="mt-2 text-muted">{message}</div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => ref.current?.close()} className="btn-secondary btn-sm" autoFocus>
              {cancelLabel}
            </button>
            <Submit danger={danger}>{confirmLabel}</Submit>
          </div>
        </form>
      </dialog>
    </>
  );
}

function Submit({ children, danger }: { children: React.ReactNode; danger: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`btn-primary btn-sm ${danger ? "bg-danger!" : ""}`}>
      {pending ? "Vänta…" : children}
    </button>
  );
}
