import Link from "next/link";

// Gemensamma byggstenar för adminpanelen och företagens sida (/konto).

/** Vit ruta för innehåll. */
export function Panel({ title, description, action, children, className = "" }: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-canvas ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Siffra med rubrik (översikten). */
export function Stat({ label, value, hint, href, tone = "plain" }: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  tone?: "plain" | "flame";
}) {
  const body = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 text-4xl font-bold tracking-tight ${tone === "flame" ? "text-flame" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </>
  );
  const cls = "block rounded-2xl border border-line bg-canvas p-5";
  return href ? (
    <Link href={href} className={`${cls} transition-shadow hover:shadow-float`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "green" | "flame" | "red" | "dark" }) {
  const tones = {
    neutral: "bg-fill text-ink",
    green: "bg-[#e7efe1] text-[#3f6b2a]",
    flame: "bg-[#fff1ea] text-[#c2410c]",
    red: "bg-[#fbe9e7] text-[#b3261e]",
    dark: "bg-ink text-canvas",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function ComingSoon({ children = "Kommer snart" }: { children?: React.ReactNode }) {
  return <Badge tone="flame">{children}</Badge>;
}
