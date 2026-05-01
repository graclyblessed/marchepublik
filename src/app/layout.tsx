import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MarchePublik — Multi-Agent RFP Analysis",
  description:
    "Multi-agent LLM framework that analyses RFPs (appels d'offre), evaluates feasibility, debates the opportunity, and generates competitive proposals. Built with LangGraph.",
  keywords: [
    "RFP",
    "appel d'offre",
    "marche public",
    "proposal",
    "multi-agent",
    "LLM",
    "LangGraph",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
