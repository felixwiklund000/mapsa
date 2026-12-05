import Link from "next/link";

// Välj företag när samma mejladress har flera (Redigera, Bokningar, Schema).
export function CompanyPicker({ companies, current, href }: { companies: { id: number; name: string }[]; current: number; href: (id: number) => string }) {
  if (companies.length < 2) return null;
  return (
    <nav aria-label="Välj företag" className="mb-5 flex flex-wrap gap-2">
      {companies.map((c) => (
        <Link
          key={c.id}
          href={href(c.id)}
          aria-current={c.id === current ? "page" : undefined}
          className={`h-9 rounded-full px-4 text-sm leading-9 font-medium ${c.id === current ? "bg-ink text-canvas" : "bg-canvas ring-1 ring-line"}`}
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}
