"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Clock,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { api, SubscriptionStatusResponse } from "@/lib/api";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

export function SubscriptionCard() {
  const t = useTranslations("Dashboard.components.SubscriptionCard");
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
      // Redirect to Stripe checkout
      window.location.href = result.checkout_url;
    } catch (error) {
      console.error("Failed to start subscription:", error);
      toast.error(t("messages.failedStart"));
      setSubscribing(false);
    }
  };

  const handleManageBilling = async () => {
    try {
      const result = await api.getSubscriptionBillingPortal();
      window.location.href = result.portal_url;
    } catch (error) {
      console.error("Failed to open billing portal:", error);
      toast.error(t("messages.failedBilling"));
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const isActive = subscriptionData?.has_active_subscription ?? false;
  const isTrial = subscriptionData?.subscription_status === "TRIAL";
  const isExpired =
    subscriptionData?.subscription_status === "EXPIRED" ||
    (!isActive && !isTrial);
  const daysRemaining = subscriptionData?.days_remaining ?? 0;

  // Calculate progress for trial or subscription
  const progressPercentage = isTrial
    ? ((7 - daysRemaining) / 7) * 100 // 7 day trial
    : isActive
    ? ((30 - daysRemaining) / 30) * 100 // Monthly subscription
    : 100;

  return (
    <Card className={isExpired ? "border-destructive" : ""}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle>{t("title")}</CardTitle>
          {isTrial && isActive && (
            <Badge
              variant="outline"
              className="bg-amber-500/10 text-amber-600 border-amber-500/30"
            >
              <Clock className="w-3 h-3 mx-1" />
              {t("badges.trial")}
            </Badge>
          )}
          {subscriptionData?.subscription_status === "ACTIVE" && (
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30">
              <CheckCircle2 className="w-3 h-3 mx-1" />
              {t("badges.active")}
            </Badge>
          )}
          {isExpired && (
            <Badge variant="destructive">
              <AlertTriangle className="w-3 h-3 mx-1" />
              {t("badges.expired")}
            </Badge>
          )}
        </div>
        {!isExpired && (
          <CardDescription>
            {isTrial ? t("descriptions.trial") : t("descriptions.monthly")}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {!isExpired && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {isTrial ? t("daysRemainingTrial") : t("daysRemaining")}
              </span>
              <span className="font-semibold">
                {daysRemaining}{" "}
                {daysRemaining === 1 ? t("daySingular") : t("dayPlural")}
              </span>
            </div>
            <Progress
              value={Math.max(0, 100 - progressPercentage)}
              className="h-2"
            />
          </div>
        )}

        {isExpired && (
          <div className="p-4 bg-destructive/10 rounded-lg text-center space-y-2">
            <AlertTriangle className="w-8 h-8 mx-auto text-destructive" />
            <p className="text-sm font-medium text-destructive">
              {t("expiredTitle")}
            </p>
            <p className="text-xs text-muted-foreground">{t("expiredDesc")}</p>
          </div>
        )}

        {isTrial && isActive && (
          <div className="p-3 bg-amber-500/10 rounded-lg">
            <p className="text-sm text-amber-700 dark:text-amber-400">
              {t("trialUpsell")}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {(isTrial || isExpired) && (
            <Button
              className="w-full"
              onClick={handleSubscribe}
              disabled={subscribing}
            >
              {subscribing ? (
                <>
                  <Loader2 className="w-4 h-4 mx-2 animate-spin" />
                  {t("buttons.loading")}
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mx-2" />
                  {t("buttons.subscribe")}
                </>
              )}
            </Button>
          )}

          {subscriptionData?.subscription_status === "ACTIVE" &&
            subscriptionData?.stripe_customer_id && (
              <Button
                variant="outline"
                className="w-full"
                onClick={handleManageBilling}
              >
                {t("buttons.manageBilling")}
              </Button>
            )}
        </div>
      </CardContent>
    </Card>
  );
}
