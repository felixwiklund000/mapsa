import type { Metadata } from "next";

// Adminpanelen: syns aldrig i sökmotorer.
export const metadata: Metadata = {
  title: { default: "Mapsa admin", template: "%s · Mapsa admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-[#f6f4ef] text-ink">{children}</div>;
}
