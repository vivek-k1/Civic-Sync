import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { AssistantWidget } from "@/components/shared/AssistantWidget";

const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Civic-Sync — Grounded Indian legal intelligence",
    template: "%s · Civic-Sync",
  },
  description:
    "Zero-hallucination public policy intelligence and legal simulation platform. Adversarial courtroom simulation, multi-persona deliberation, and actionable rights verification — grounded in live Indian Kanoon records.",
  keywords: [
    "legal AI",
    "Indian Kanoon",
    "policy intelligence",
    "courtroom simulation",
    "rights checker",
  ],
  icons: {
    icon: [{ url: "/civicsync_icon.png", type: "image/png" }],
    apple: [{ url: "/civicsync_icon.png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-white font-sans text-neutral-950",
          fontSans.variable,
          fontMono.variable
        )}
      >
        {children}
        <AssistantWidget />
      </body>
    </html>
  );
}
