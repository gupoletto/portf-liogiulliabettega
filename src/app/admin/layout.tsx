import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Painel",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#f6f4f0",
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-svh bg-[#f6f4f0] text-ink">{children}</div>;
}
