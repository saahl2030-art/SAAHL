"use client";

import Header from "@/components/landing/header";
import Footer from "@/components/landing/footer";
import BottomNav from "@/components/landing/bottom-nav";
import { useTranslations } from "next-intl";

const TermsAndConditionsPage = () => {
  const t = useTranslations("Terms");

  return (
    <div className="min-h-screen bg-background scroll-smooth">
      <Header />
      <main className="pt-32 pb-20">
        <div className="container max-w-4xl mx-auto px-6 md:px-12 bg-card/60 backdrop-blur-sm rounded-3xl shadow-sm border border-border py-12">
          <div
            className="text-foreground"
            dangerouslySetInnerHTML={{ __html: t.raw("content") }}
          />
        </div>
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
};

export default TermsAndConditionsPage;
