"use client";

import { useRouter } from "next/navigation";
import { Search, Zap, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useState, useEffect } from "react";
import { authHelpers, User } from "@/lib/api";

import { useTranslations } from "next-intl";

export default function SponsorDashboard() {
  const router = useRouter();
  const t = useTranslations("Dashboard.Sponsor.Home");
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const currentUser = authHelpers.getUser();
    setUser(currentUser);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto">
        {/* Welcome Section */}
        <div className="text-center mb-12 sm:mb-16">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 bg-gradient-to-r from-foreground to-primary bg-clip-text text-transparent">
            {t("welcome", { name: user?.first_name || t("guest") })}
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
            {t("subtitle")}
          </p>
        </div>

        {/* CTAs */}
        <div className="grid grid-cols-2 gap-3 sm:gap-8 max-w-5xl mx-auto">
          {/* AI Smart Search Card */}
          <Card className="group hover:shadow-2xl transition-all duration-300 border-2 hover:border-primary/50 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <CardContent className="p-4 sm:p-10 relative">
              <div className="flex items-center justify-center w-12 h-12 sm:w-20 sm:h-20 rounded-full bg-primary/10 mb-4 sm:mb-6 mx-auto group-hover:scale-110 transition-transform duration-300">
                <Zap className="w-6 h-6 sm:w-10 sm:h-10 text-primary" />
              </div>
              <h2 className="text-lg sm:text-3xl font-bold text-center mb-2 sm:mb-4">
                {t("aiSearch.title")}
              </h2>
              <div className="space-y-3 mb-8">
                <div className="flex items-start gap-3 text-sm">
                  <Sparkles className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-muted-foreground">
                    {t("aiSearch.description")}
                  </span>
                </div>
              </div>
              <Button
                onClick={() => router.push("/dashboard/sponsor/ai-search")}
                className="w-full bg-primary hover:bg-primary/90 text-white h-10 sm:h-12 text-sm sm:text-base font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
              >
                {t("aiSearch.button")}
              </Button>
            </CardContent>
          </Card>

          {/* Regular Search Card */}
          <Card className="group hover:shadow-2xl transition-all duration-300 border-2 hover:border-primary/50 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            <CardContent className="p-4 sm:p-10 relative">
              <div className="flex items-center justify-center w-12 h-12 sm:w-20 sm:h-20 rounded-full bg-primary/10 mb-4 sm:mb-6 mx-auto group-hover:scale-110 transition-transform duration-300">
                <Search className="w-6 h-6 sm:w-10 sm:h-10 text-primary" />
              </div>
              <h2 className="text-lg sm:text-3xl font-bold text-center mb-2 sm:mb-4">
                {t("regularSearch.title")}
              </h2>
              <div className="space-y-3 mb-8">
                <div className="flex items-start gap-3 text-sm">
                  <Sparkles className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-muted-foreground">
                    {t("regularSearch.description")}
                  </span>
                </div>
              </div>
              <Button
                onClick={() => router.push("/dashboard/sponsor/search")}
                variant="outline"
                className="w-full h-10 sm:h-12 text-sm sm:text-base font-semibold border-2 hover:bg-primary hover:text-white hover:border-primary transition-all duration-300"
              >
                {t("regularSearch.button")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
