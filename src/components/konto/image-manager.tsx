"use client";

// Bilder: ladda upp (förminskas i webbläsaren till högst 1600 px, WebP),
// välj huvudbild, ta bort. Planen bestämmer hur många som får plats.

import { useActionState, useRef, useTransition } from "react";
import Link from "next/link";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { removeImage, setMainImage, uploadImage } from "@/app/konto/actions";
import { Photo } from "../photo";

type Img = { id: number; path: string };

export function ImageManager({
  companyId,
  name,
  category,
  images,
  max,
  planName,
}: {
  companyId: number;
  name: string;
  category: string;
  images: Img[];
  max: number;
  planName: string;
}) {
  const [state, upload, uploading] = useActionState(uploadImage, null);
  const [busy, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const full = images.length >= max;

  async function onPick(file: File | undefined) {
    if (!file) return;
    const blob = await shrink(file).catch(() => file);
    const fd = new FormData();
    fd.set("id", String(companyId));
    fd.set("bild", blob, "bild.webp");
    start(() => upload(fd));
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <section className="rounded-2xl border border-line bg-canvas p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-semibold">Bilder</h2>
        <span className="text-sm text-muted">
          {images.length} av {max}
        </span>
      </div>
      <p className="mt-0.5 text-sm text-muted">Den första är huvudbild – den syns i listan och på kartkortet.</p>

      {images.length === 0 ? (
        <div className="mt-4 overflow-hidden rounded-xl">
          <Photo alt={name} category={category} className="aspect-[4/3] w-full" />
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {images.map((img, i) => (
            <li key={img.id} className="group relative overflow-hidden rounded-xl">
              <Photo src={img.path} alt={`${name}, bild ${i + 1}`} category={category} className="aspect-square w-full" />
              {i === 0 && <span className="absolute top-2 left-2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-canvas">Huvudbild</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/50 to-transparent p-1.5">
                {i > 0 && (
                  <form action={setMainImage}>
                    <input type="hidden" name="bild_id" value={img.id} />
                    <button type="submit" aria-label="Gör till huvudbild" className="flex size-9 items-center justify-center rounded-full bg-canvas/90 text-ink">
                      <Star className="size-4" aria-hidden />
                    </button>
                  </form>
                )}
                <form action={removeImage} onSubmit={(ev) => !confirm("Ta bort bilden?") && ev.preventDefault()}>
                  <input type="hidden" name="bild_id" value={img.id} />
                  <button type="submit" aria-label="Ta bort bilden" className="flex size-9 items-center justify-center rounded-full bg-canvas/90 text-[#b3261e]">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      {full ? (
        <p className="mt-4 rounded-xl bg-fill px-4 py-3 text-sm">
          {planName} har plats för {max} {max === 1 ? "bild" : "bilder"}.{" "}
          {max < 6 && (
            <Link href="/konto/prenumeration" className="font-semibold underline underline-offset-4">
              Fler bilder ingår i Bas
            </Link>
          )}
        </p>
      ) : (
        <>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" id="bild" onChange={(ev) => onPick(ev.target.files?.[0])} />
          <label
            htmlFor="bild"
            className="mt-4 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink text-sm font-semibold text-canvas aria-disabled:opacity-60"
            aria-disabled={uploading || busy}
          >
            <ImagePlus className="size-4" aria-hidden /> {uploading || busy ? "Laddar upp…" : "Lägg till bild"}
          </label>
        </>
      )}
      {state?.error && (
        <p className="mt-2 text-sm text-[#b3261e]" role="alert">
          {state.error}
        </p>
      )}
    </section>
  );
}

/** Förminska till högst 1600 px och spara som WebP (snabbare sida, mindre data). */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  for (const q of [0.82, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", q));
    if (blob && blob.size < 850_000) return blob;
  }
  throw new Error("för stor");
}
