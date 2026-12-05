import type { Metadata } from "next";

// Kundernas egen sida: syns aldrig i sökmotorer.
export const metadata: Metadata = {
  title: { default: "Mina sidor", template: "%s · Mina sidor på Mapsa" },
  robots: { index: false, follow: false },
};

export default function KundLayout({ children }: LayoutProps<"/mina-sidor">) {
  return <div className="min-h-dvh bg-canvas text-ink">{children}</div>;
}
