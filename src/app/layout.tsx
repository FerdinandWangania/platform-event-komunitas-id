import type { Metadata } from "next";
import { APP_NAME } from "@/lib/app-info";
import "./globals.css";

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
        {children}
      </body>
    </html>
  );
}
