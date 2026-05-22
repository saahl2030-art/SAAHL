"use client";

import { useEffect, useState, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { api, SubscriptionStatusResponse } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface SubscriptionGuardProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function SubscriptionGuard({
  children,
  fallback,
}: SubscriptionGuardProps) {
  const t = useTranslations("Dashboard.components.SubscriptionGuard");
  const [subscriptionData, setSubscriptionData] =
    useState<SubscriptionStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    fetchSubscriptionStatus();
  }, []);

  const fetchSubscriptionStatus = async () => {
    try {
      const data = await api.getSubscriptionStatus();
      setSubscriptionData(data);
    } catch (error) {
      console.error("Failed to fetch subscription status:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    setSubscribing(true);
    try {
      const result = await api.startSubscription();
      window.location.href = result.checkout_url;
    } catch (error) {
      console.error("Failed to start subscription:", error);
      toast.error(t("failedStart"));
      setSubscribing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const isActive = subscriptionData?.has_active_subscription ?? false;

  if (!isActive) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="flex items-center justify-center min-h-[400px] p-6">
        <Card className="max-w-md w-full border-destructive">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle className="text-xl">{t("expiredTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-muted-foreground">{t("expiredDesc")}</p>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-2xl font-bold">{t("price")}</p>
              <p className="text-sm text-muted-foreground">{t("period")}</p>
            </div>
            <ul className="text-sm text-right space-y-2 rtl:text-right ltr:text-left">
              <li className="flex items-center gap-2 justify-end ltr:justify-start">
                <span>{t("benefits.unlimitedWorkers")}</span>
                <span className="text-primary">✓</span>
              </li>
              <li className="flex items-center gap-2 justify-end ltr:justify-start">
                <span>{t("benefits.bookingMessages")}</span>
                <span className="text-primary">✓</span>
              </li>
              <li className="flex items-center gap-2 justify-end ltr:justify-start">
                <span>{t("benefits.dashboard")}</span>
                <span className="text-primary">✓</span>
              </li>
              <li className="flex items-center gap-2 justify-end ltr:justify-start">
                <span>{t("benefits.searchResults")}</span>
                <span className="text-primary">✓</span>
              </li>
            </ul>
            <Button
              className="w-full"
              size="lg"
              onClick={handleSubscribe}
              disabled={subscribing}
            >
              {subscribing ? (
                <>
                  <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                  {t("subscribing")}
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 ml-2" />
                  {t("subscribeBtn")}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
