"use client";

import { useTranslations } from "next-intl";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Users, Building2, ExternalLink } from "lucide-react";

export default function ChooseAccountType() {
  const t = useTranslations("Auth.ChooseAccount");

  return (
    <div className="auth-container">
      <div className="w-full max-w-2xl">
        {/* Logo Area */}
        <div className="text-center mb-12 animate-in fade-in duration-700">
          <h1 className="text-4xl md:text-5xl font-bold text-primary mb-2">
            {t("title")}
          </h1>
          <p className="text-muted-foreground text-lg">{t("subtitle")}</p>
        </div>

        {/* Account Type Selection */}
        <div className="grid md:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100">
          {/* Kafeel Card */}
          <Link href="/auth/signup/kafeel">
            <Card className="h-full p-8 cursor-pointer hover:shadow-xl transition-all duration-300 hover:border-primary hover:scale-105 group">
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 p-4 bg-secondary rounded-lg group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <Users className="w-12 h-12" />
                </div>
                <h2 className="text-2xl font-bold mb-2 group-hover:text-primary transition-colors">
                  {t("kafeel.title")}
                </h2>
                <p className="text-muted-foreground">
                  {t("kafeel.description")}
                </p>
              </div>
            </Card>
          </Link>

          {/* Office Card */}
          <Link href="/auth/signup/office">
            <Card className="h-full p-8 cursor-pointer hover:shadow-xl transition-all duration-300 hover:border-primary hover:scale-105 group">
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 p-4 bg-secondary rounded-lg group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <Building2 className="w-12 h-12" />
                </div>
                <h2 className="text-2xl font-bold mb-2 group-hover:text-primary transition-colors">
                  {t("office.title")}
                </h2>
                <p className="text-muted-foreground">
                  {t("office.description")}
                </p>
              </div>
            </Card>
          </Link>

          {/* Kafala Transfer Card */}
          <Link href="/dashboard/kafala-transfer">
            <Card className="h-full p-8 cursor-pointer hover:shadow-xl transition-all duration-300 hover:border-primary hover:scale-105 group">
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 p-4 bg-secondary rounded-lg group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <ExternalLink className="w-12 h-12" />
                </div>
                <h2 className="text-2xl font-bold mb-2 group-hover:text-primary transition-colors">
                  {t("kafala.title")}
                </h2>
                <p className="text-muted-foreground">
                  {t("kafala.description")}
                </p>
              </div>
            </Card>
          </Link>
        </div>

        {/* Already Have Account */}
        <div className="text-center mt-12 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <p className="text-muted-foreground mb-4">
            {t("alreadyHaveAccount")}
          </p>
          <Link href="/auth/login">
            <Button variant="outline" size="lg">
              {t("login")}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
