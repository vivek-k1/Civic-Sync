import type { Metadata } from "next";
import { Navbar } from "@/components/shared/Navbar";
import { Footer } from "@/components/shared/Footer";
import { Hero } from "@/components/landing/Hero";
import { TrustedBy } from "@/components/landing/TrustedBy";
import { BentoGrid } from "@/components/landing/BentoGrid";
import { PipelineStrip } from "@/components/landing/PipelineStrip";

export const metadata: Metadata = {
  title: "CivicSync V4 — Democratizing Legal Intelligence with Agentic AI",
};

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <TrustedBy />
        <PipelineStrip />
        <BentoGrid />
      </main>
      <Footer />
    </div>
  );
}
