import { useRef } from "react";

import { useRevealOnScroll } from "@/hooks/useRevealOnScroll";

import PublicHeader from "./PublicHeader";
import PublicHero from "./PublicHero";
import PublicHighlights from "./PublicHighlights";
import PublicSteps from "./PublicSteps";
import PublicCadreService from "./PublicCadreService";
import PublicFinancePreview from "./PublicFinancePreview";
import PublicPayments from "./PublicPayments";
import PublicFaq from "./PublicFaq";
import PublicCta from "./PublicCta";
import PublicFooter from "./PublicFooter";
import "./PublicHome.css";

const PublicHome = () => {
  const revealRoot = useRef<HTMLDivElement>(null);
  useRevealOnScroll(revealRoot);

  return (
    <div ref={revealRoot} className="public-home min-h-screen">
      <PublicHeader />

      <main className="mx-auto w-full max-w-7xl px-[var(--vs-space-4)] pt-17 sm:px-[var(--vs-space-6)] lg:px-[var(--vs-space-12)]">
        <PublicHero />
        <PublicHighlights />
        <PublicSteps />
        <PublicCadreService />
        <PublicFinancePreview />
        <PublicPayments />
        <PublicFaq />
        <PublicCta />
      </main>

      <PublicFooter />
    </div>
  );
};

export default PublicHome;
