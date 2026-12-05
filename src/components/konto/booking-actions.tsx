"use client";

// Knapparna på en bokning i företagets lista. Servern kontrollerar på nytt
// att bokningen är företagets och att statusen tillåter ändringen.

import { Check, X } from "lucide-react";
import { useFormStatus } from "react-dom";
import { changeBookingStatus } from "@/app/konto/actions";
import { ConfirmButton } from "@/components/confirm-button";
import type { BookingStatus } from "@/lib/booking";

export function BookingActions({ id, status, companyId, summary }: { id: number; status: BookingStatus; companyId: number; summary: string }) {
  if (status !== "skickad" && status !== "bekraftad") return null;
  const fields = { id: String(id), foretag: String(companyId) };
  return (
    <div className="flex flex-wrap gap-2">
      {status === "skickad" && (
        <>
          <form action={changeBookingStatus}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="foretag" value={companyId} />
            <Submit name="atgard" value="godkann" primary>
              <Check className="size-4" strokeWidth={2.5} aria-hidden /> Betalning mottagen – godkänn
            </Submit>
          </form>
          <form action={changeBookingStatus}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="foretag" value={companyId} />
            <Submit name="atgard" value="ej_betald">
              Ej betald
            </Submit>
          </form>
        </>
      )}
      <ConfirmButton
        label={
          <>
            <X className="size-4" strokeWidth={2.25} aria-hidden /> Avboka
          </>
        }
        className="btn-secondary btn-sm text-danger"
        title="Avboka bokningen?"
        message={
          <>
            <p>{summary}</p>
            <p className="mt-2">Bokningen får status ”Avbokad av företaget” och tiden blir ledig igen. Det går inte att ångra.</p>
          </>
        }
        confirmLabel="Avboka"
        cancelLabel="Behåll"
        action={changeBookingStatus}
        fields={{ ...fields, atgard: "avboka" }}
      />
    </div>
  );
}

function Submit({ children, name, value, primary = false }: { children: React.ReactNode; name: string; value: string; primary?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={`${primary ? "btn-primary" : "btn-secondary"} btn-sm`}>
      {pending ? "Vänta…" : children}
    </button>
  );
}
