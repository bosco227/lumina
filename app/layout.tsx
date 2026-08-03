import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const previewHost = process.env.VERCEL_URL;
const siteUrl = productionHost ?? previewHost;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl ? `https://${siteUrl}` : "http://localhost:3000"),
  title: "Lumina — Editor de código online",
  description: "Crie, teste e compartilhe experiências web direto do navegador.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml", sizes: "any" }],
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "Lumina — Editor de código online",
    description: "Código. Preview. Pronto.",
    images: [{ url: "/og.png", width: 1536, height: 1024, alt: "Lumina — Código. Preview. Pronto." }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lumina",
    description: "Código. Preview. Pronto.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body className={`${geistSans.variable} ${geistMono.variable}`}>{children}</body></html>;
}
