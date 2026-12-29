import type { Metadata } from "next";
import { DemoBanner } from "@/components/demo-banner";
import { APP_NAME } from "@/lib/app-info";
import { shouldShowDemoBanner } from "@/lib/demo-banner";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: APP_NAME,
  description:
    "Platform open source untuk mengelola event komunitas Indonesia. Demo portofolio, tanpa biaya operasional.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">
        {shouldShowDemoBanner() ? <DemoBanner /> : null}
        {children}
      </body>
    </html>
  );
}
