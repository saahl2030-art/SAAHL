"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Loader2,
  RefreshCw,
  CreditCard,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  StripeAccount,
  initiateStripeOnboarding,
  getStripeAccountStatus,
} from "@/lib/api/payments";

export function StripeOnboardingCard() {
  const t = useTranslations("Dashboard.components.StripeOnboarding");
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [stripeAccount, setStripeAccount] = useState<StripeAccount | null>(
    null
  );
  const [hasAccount, setHasAccount] = useState<boolean | null>(null);

  useEffect(() => {
    fetchAccountStatus();
  }, []);

  const fetchAccountStatus = async () => {
    setIsRefreshing(true);
    try {
      const result = await getStripeAccountStatus();
      if (result.account) {
        setStripeAccount(result.account);
        setHasAccount(true);
      } else {
        setHasAccount(result.has_account || false);
      }
    } catch (error) {
      console.error("Failed to fetch Stripe account status", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOnboard = async () => {
    setIsLoading(true);
    try {
      const result = await initiateStripeOnboarding();
      // Redirect to Stripe onboarding
      window.location.href = result.onboarding_url;
    } catch (error: any) {
      console.error("Failed to initiate onboarding", error);
      toast.error(error.message || t("toastStartError"));
      setIsLoading(false);
    }
  };

  const getStatusBadge = () => {
    if (!stripeAccount) return null;

    switch (stripeAccount.onboarding_status) {
      case "COMPLETED":
        return (
          <Badge className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle className="w-3 h-3 ml-1" />
            مفعل
          </Badge>
        );
      case "IN_PROGRESS":
        return (
          <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
            <AlertCircle className="w-3 h-3 ml-1" />
            قيد التسجيل
          </Badge>
        );
      case "RESTRICTED":
        return (
          <Badge className="bg-orange-100 text-orange-800 border-orange-200">
            <AlertCircle className="w-3 h-3 ml-1" />
            يتطلب مراجعة
          </Badge>
        );
      default:
        return (
          <Badge className="bg-gray-100 text-gray-800 border-gray-200">
            غير مفعل
          </Badge>
        );
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            <CardTitle>إعدادات الدفع</CardTitle>
          </div>
          {getStatusBadge()}
        </div>
        <CardDescription>
          ربط حسابك بـ Stripe لاستقبال المدفوعات من الكفلاء
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Account Status */}
        {stripeAccount ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">
                  استقبال المدفوعات
                </div>
                <div className="flex items-center gap-2">
                  {stripeAccount.charges_enabled ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-green-600">مفعل</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-yellow-600" />
                      <span className="font-medium text-yellow-600">
                        غير مفعل
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="p-4 border rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">
                  السحب والتحويلات
                </div>
                <div className="flex items-center gap-2">
                  {stripeAccount.payouts_enabled ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-green-600">مفعل</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-yellow-600" />
                      <span className="font-medium text-yellow-600">
                        غير مفعل
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {!stripeAccount.is_fully_onboarded && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-yellow-800">
                      أكمل إعداد حسابك
                    </p>
                    <p className="text-sm text-yellow-700 mt-1">
                      لن تتمكن من استقبال المدفوعات حتى تكمل جميع المتطلبات في
                      Stripe.
                    </p>
                    <Button
                      className="mt-3"
                      size="sm"
                      onClick={handleOnboard}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin ml-2" />
                      ) : (
                        <ExternalLink className="w-4 h-4 ml-2" />
                      )}
                      إكمال التسجيل
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {stripeAccount.is_fully_onboarded && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="font-medium text-green-800">
                      حسابك مفعل بالكامل
                    </p>
                    <p className="text-sm text-green-700">
                      يمكنك الآن استقبال المدفوعات من الكفلاء
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={fetchAccountStatus}
                disabled={isRefreshing}
              >
                {isRefreshing ? (
                  <Loader2 className="w-4 h-4 animate-spin ml-2" />
                ) : (
                  <RefreshCw className="w-4 h-4 ml-2" />
                )}
                تحديث الحالة
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleOnboard}
                disabled={isLoading}
              >
                <ExternalLink className="w-4 h-4 ml-2" />
                لوحة تحكم Stripe
              </Button>
            </div>
          </div>
        ) : hasAccount === false ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">
              ابدأ استقبال المدفوعات
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              قم بربط حسابك مع Stripe لاستقبال المدفوعات بشكل آمن من الكفلاء.
              العملية تستغرق دقائق قليلة.
            </p>

            <div className="flex flex-col items-center gap-4">
              <Button onClick={handleOnboard} disabled={isLoading} size="lg">
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin ml-2" />
                ) : (
                  <CreditCard className="w-4 h-4 ml-2" />
                )}
                إعداد حساب الدفع
              </Button>

              <p className="text-xs text-muted-foreground">
                مدعوم بواسطة Stripe • PCI DSS Level 1 Certified
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        <Separator />

        {/* Info Section */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">معلومات هامة:</h4>
          <ul className="text-sm text-muted-foreground space-y-2">
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
              <span>جميع المدفوعات تتم عبر Stripe بتشفير كامل وأمان عالي</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
              <span>
                يتم تحويل المبالغ مباشرة إلى حسابك بعد خصم رسوم الخدمة
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
              <span>
                يمكنك متابعة جميع المعاملات والتحويلات من لوحة تحكم Stripe
              </span>
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
