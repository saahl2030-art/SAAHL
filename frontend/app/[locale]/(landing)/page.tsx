"use client";

import Header from "@/components/landing/header";
import HeroSection from "@/components/landing/hero-section";
import HowItWorks from "@/components/landing/how-it-works";
import FeaturesSection from "@/components/landing/features-section";
import UserTypeSection from "@/components/landing/user-type-section";
import Footer from "@/components/landing/footer";
import BottomNav from "@/components/landing/bottom-nav";
import WhatIsSahel from "@/components/landing/what-is-sahel";
import ChallengesSection from "@/components/landing/challenges-section";
import SolutionSection from "@/components/landing/solution-section";
import PolicySection from "@/components/landing/policy-section";

const Index = () => {
  return (
    <div className="min-h-screen bg-background scroll-smooth">
      <Header />
      <main>
        <HeroSection />
        <WhatIsSahel />
        <ChallengesSection />
        <SolutionSection />
        <HowItWorks />
        <FeaturesSection />
        <UserTypeSection />
        <PolicySection />
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
};

export default Index;
