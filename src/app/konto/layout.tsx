import type { Metadata } from "next";

// Företagens egen sida: syns aldrig i sökmotorer.
export const metadata: Metadata = {
  title: { default: "Mitt företag", template: "%s · Mitt företag på Mapsa" },
  robots: { index: false, follow: false },
};

export default function KontoLayout({ children }: LayoutProps<"/konto">) {
  return <div className="min-h-dvh bg-[#f6f4ef] text-ink">{children}</div>;
}
