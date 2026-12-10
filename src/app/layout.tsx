import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { cn } from "@/lib/utils";
import { AssistantWidget } from "@/components/shared/AssistantWidget";
import { ExtensionErrorGuard } from "@/components/shared/ExtensionErrorGuard";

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
        <Script id="extension-error-guard" strategy="beforeInteractive">
          {`(function () {
  function blob(err) {
    if (!err) return "";
    return [err.message, err.filename, err.stack, err.reason && (err.reason.stack || err.reason.message || err.reason)].join("\\n");
  }
  function fromExtension(err) {
    var text = blob(err);
    return text.indexOf("chrome-extension://") !== -1 || String(err && err.message || "").indexOf("Minified React error #299") !== -1;
  }
  window.addEventListener("error", function (event) {
    if (!fromExtension(event) && !fromExtension(event.error)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  window.addEventListener("unhandledrejection", function (event) {
    if (!fromExtension(event) && !fromExtension(event.reason)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
})();`}
        </Script>
        <ExtensionErrorGuard />
        {children}
        <AssistantWidget />
      </body>
    </html>
  );
}
