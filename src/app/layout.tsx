import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ankara Kesinti Sistemi | Elektrik & Su Kesintileri + Açık API",
  description:
    "Ankara il ve 25 ilçe elektrik ve su kesintilerini anlık takip eden, GitHub ve Vercel üzerinden çalışan açık veri & API platformu.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-[var(--bg-canvas)] font-sans text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
