import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MarchePublik — Analyseur de Marchés Publics",
  description:
    "Analysez automatiquement les appels d'offres publics français. Extraction des données, analyse des risques, recommandations stratégiques.",
  keywords: [
    "marché public",
    "appel d'offres",
    "analyse RFP",
    "CCTP",
    "CCAP",
    "DPGF",
    "BPU",
    "marches-publics.gouv.fr",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
