import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Nav from "@/components/Nav";
import "./globals.css";

// Fonts are bundled in the repo (Anek, SIL Open Font License) so the build never needs Google Fonts.
const anekLatin = localFont({ src: "./fonts/anek-latin.woff2", weight: "100 800", variable: "--font-anek-latin", display: "swap", declarations: [{ prop: "font-stretch", value: "75% 125%" }] });
const anekDeva = localFont({ src: "./fonts/anek-devanagari.woff2", weight: "100 800", variable: "--font-anek-deva", display: "swap", declarations: [{ prop: "font-stretch", value: "75% 125%" }] });
const anekKn = localFont({ src: "./fonts/anek-kannada.woff2", weight: "100 800", variable: "--font-anek-kn", display: "swap", declarations: [{ prop: "font-stretch", value: "75% 125%" }] });

export const metadata: Metadata = {
  title: "Awaaz · Speak your problem",
  description: "Voice-first grievance reporting for India. Speak in any language; Awaaz handles the rest.",
  appleWebApp: { capable: true, title: "Awaaz", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#7a2a1d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className={`${anekLatin.variable} ${anekDeva.variable} ${anekKn.variable}`}>
      <body className="min-h-dvh antialiased">
        <Nav />
        <main>{children}</main>
      </body>
    </html>
  );
}
