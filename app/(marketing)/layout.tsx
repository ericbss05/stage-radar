import type { ReactNode } from "react";
import { Banner } from "@/components/marketing/Banner";
import { Footer } from "@/components/marketing/Footer";
import { GlassPointer } from "@/components/marketing/GlassPointer";
import { Header } from "@/components/marketing/Header";
import { JsonLd } from "@/components/marketing/JsonLd";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-medium focus:text-ink focus:shadow-relief"
      >
        Aller au contenu
      </a>
      <JsonLd />
      <GlassPointer />
      <Banner />
      <Header />
      {children}
      <Footer />
    </>
  );
}
