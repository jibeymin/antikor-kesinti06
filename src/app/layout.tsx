import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";

import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

import "leaflet/dist/leaflet.css";
import "./globals.css";

/* =========================================
   THEME INITIALIZATION
========================================= */

const themeInitializationScript = `
  (function () {
    try {
      var savedTheme = localStorage.getItem(
        "antikor-kesinti-theme"
      );

      var theme =
        savedTheme === "light"
          ? "light"
          : "dark";

      document.documentElement.setAttribute(
        "data-theme",
        theme
      );

    } catch (error) {
      document.documentElement.setAttribute(
        "data-theme",
        "dark"
      );
    }
  })();
`;

/* =========================================
   FONT
========================================= */

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

/* =========================================
   METADATA
========================================= */

export const metadata: Metadata = {
  title: "Antikor | Ankara ve Adıyaman Elektrik ve Su Kesintileri",

  description:
    "Ankara ve Adıyaman'ın toplam 34 ilçesindeki elektrik ve su kesintilerini takip edin. Aktif, planlı ve tamamlanan kesintileri inceleyin.",

  applicationName: "Antikor Kesinti",

  keywords: [
    "Antikor",
    "Ankara",
    "Adıyaman",
    "Elektrik kesintisi",
    "Su kesintisi",
    "ASKİ",
    "Başkent EDAŞ",
    "AKEDAŞ",
    "Ankara kesintileri",
    "Adıyaman kesintileri",
    "Planlı kesintiler",
    "Güncel kesintiler",
  ],

  icons: {
    icon: "/branding/antikor-logo.png",
    apple: "/branding/antikor-logo.png",
  },
};

/* =========================================
   ROOT LAYOUT
========================================= */

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: themeInitializationScript,
          }}
        />
      </head>

      <body
        className={`
          ${plusJakartaSans.variable}
          ${plusJakartaSans.className}
          min-h-screen
          bg-[var(--bg-canvas)]
          text-[var(--text-primary)]
          antialiased
        `}
      >
        <ThemeProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />

            <div className="flex-1">{children}</div>

            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
