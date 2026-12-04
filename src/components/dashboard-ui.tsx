import Link from "next/link";

// Gemensamma byggstenar för adminpanelen och företagens sida (/konto).

/** Kort för innehåll (vit, tunn kant). */
export function Panel({ title, description, action, children, className = "" }: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title && <h2 className="font-medium">{title}</h2>}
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
      <p className={`mt-2 text-2xl font-medium tracking-tight ${tone === "flame" ? "text-accent" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </>
  );
  const cls = "block rounded-ui bg-fill p-5";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:bg-line`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "green" | "flame" | "red" | "dark" }) {
  const tones = {
    neutral: "bg-fill text-ink",
    green: "bg-success-soft text-success",
    flame: "bg-accent-soft text-accent-ink",
    red: "bg-danger-soft text-danger",
    dark: "bg-ink text-canvas",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium ${tones[tone]}`}>{children}</span>;
}

export function ComingSoon({ children = "Kommer snart" }: { children?: React.ReactNode }) {
  return <Badge tone="flame">{children}</Badge>;
}
