import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ReproBridge AI — Bugs in. Reproductions out.",
  description:
    "Turn customer-reported bugs into reproducible engineering fixes. ReproBridge AI analyzes support tickets into evidence-backed facts, drafts reproduction kits with a hard evidence gate, blocks duplicate bugs, and tracks verified customer resolution. Every claim carries evidence; hypotheses are always labeled.",
  keywords: [
    "ReproBridge AI",
    "Atlassian Forge",
    "Codegeist 2026",
    "reproduction kit",
    "support to engineering",
    "evidence-backed AI",
    "Jira Service Management",
    "Rovo",
  ],
  authors: [{ name: "ReproBridge AI" }],
  openGraph: {
    title: "ReproBridge AI",
    description: "Turn customer-reported bugs into reproducible engineering fixes.",
    siteName: "ReproBridge AI",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1020",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${geistMono.variable} antialiased bg-background text-foreground`}>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
