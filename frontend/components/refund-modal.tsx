"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, Loader2, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Booking } from "@/lib/api/bookings";
import {
  createRefundRequest,
  CreateRefundRequestData,
} from "@/lib/api/payments";

interface RefundModalProps {
  booking: Booking | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function RefundModal({
  booking,
  isOpen,
  onClose,
  onSuccess,
}: RefundModalProps) {
  const router = useRouter(); // Initialize router
  const t = useTranslations("Dashboard.components.RefundModal");
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [refundResult, setRefundResult] = useState<{
    original_amount: string;
    trial_days_used: number;
    daily_fee: string;
    trial_deduction: string;
    platform_fee: string;
    refund_amount: string;
  } | null>(null);

  // Form state
  const [refundType, setRefundType] = useState<
    "FULL_RETURN" | "RETURN_WITH_REPLACEMENT"
  >("FULL_RETURN");
  const [reason, setReason] = useState("");
  const [refundMethod, setRefundMethod] = useState<
    "STRIPE_REFUND" | "BANK_TRANSFER" | "OFFICE_PICKUP"
  >("STRIPE_REFUND");
  const [bankDetails, setBankDetails] = useState({
    bank_account_name: "",
    bank_account_number: "",
    bank_name: "",
  });

  const handleSubmit = async () => {
    if (!booking) return;

    if (!reason.trim()) {
      toast.error(t("toastReasonRequired"));
      return;
    }

    if (refundMethod === "BANK_TRANSFER") {
      if (
        !bankDetails.bank_account_name ||
        !bankDetails.bank_account_number ||
        !bankDetails.bank_name
      ) {
        toast.error(t("toastBankInfoRequired"));
        return;
      }
    }

    setIsLoading(true);
    try {
      const data: CreateRefundRequestData = {
        booking_id: booking.id,
        refund_type: refundType,
        reason: reason,
        refund_method: refundMethod,
        ...(refundMethod === "BANK_TRANSFER" && bankDetails),
      };

      const result = await createRefundRequest(data);
      setRefundResult(result.breakdown);
      setStep(3);
      toast.success(result.message);
    } catch (error: any) {
      console.error("Failed to create refund request", error);
      toast.error(error.message || t("toastCreateError"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setRefundResult(null);
    setReason("");
    setRefundType("FULL_RETURN");
    setRefundMethod("STRIPE_REFUND");
    setBankDetails({
      bank_account_name: "",
      bank_account_number: "",
      bank_name: "",
    });
    onClose();
  };

  if (!booking) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>طلب إرجاع / استبدال</DialogTitle>
          <DialogDescription>
            {step === 3
              ? "تم إرسال طلبك بنجاح"
              : "يرجى تعبئة تفاصيل طلب الإرجاع"}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <Label className="text-base font-semibold">نوع الطلب</Label>
              <RadioGroup
                value={refundType}
                onValueChange={(v) =>
                  setRefundType(v as "FULL_RETURN" | "RETURN_WITH_REPLACEMENT")
                }
                className="space-y-3"
              >
                <div
                  className="flex items-start space-x-3 space-x-reverse p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => setRefundType("FULL_RETURN")}
                >
                  <RadioGroupItem
                    value="FULL_RETURN"
                    id="full-return"
                    className="border border-gray-300 shadow-none"
                  />
                  <div className="space-y-1">
                    <Label
                      htmlFor="full-return"
                      className="font-medium cursor-pointer flex items-center gap-2"
                    >
                      <XCircle className="w-4 h-4 text-red-500" />
                      إرجاع نهائي
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      إلغاء الحجز بالكامل واسترداد المبلغ بعد الخصومات
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-start space-x-3 space-x-reverse p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => setRefundType("RETURN_WITH_REPLACEMENT")}
                >
                  <RadioGroupItem
                    value="RETURN_WITH_REPLACEMENT"
                    id="replacement"
                    className="border border-gray-300 shadow-none"
                  />
                  <div className="space-y-1">
                    <Label
                      htmlFor="replacement"
                      className="font-medium cursor-pointer flex items-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4 text-blue-500" />
                      إرجاع مع استبدال
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      إرجاع العاملة الحالية واختيار عاملة بديلة
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">
                سبب الإرجاع <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="يرجى توضيح سبب طلب الإرجاع..."
                rows={4}
              />
            </div>

            <div className="flex items-start gap-2 p-3 bg-yellow-50 text-yellow-800 rounded-lg text-sm">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">معلومة هامة:</p>
                <p>
                  سيتم خصم {booking.maid_details.trial_period_fee || 50} درهم عن
                  كل يوم تجربة من الدفعة المقدمة.
                </p>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 py-4">
            <div className="space-y-4">
              <Label className="text-base font-semibold">
                طريقة استرداد المبلغ
              </Label>
              <RadioGroup
                value={refundMethod}
                onValueChange={(v) =>
                  setRefundMethod(
                    v as "STRIPE_REFUND" | "BANK_TRANSFER" | "OFFICE_PICKUP"
                  )
                }
                className="space-y-3"
              >
                <div
                  className="flex items-start space-x-3 space-x-reverse p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => setRefundMethod("STRIPE_REFUND")}
                >
                  <RadioGroupItem
                    value="STRIPE_REFUND"
                    id="stripe-refund"
                    className="border border-gray-300 shadow-none"
                  />
                  <div className="space-y-1">
                    <Label
                      htmlFor="stripe-refund"
                      className="font-medium cursor-pointer"
                    >
                      استرداد تلقائي
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      استرداد المبلغ إلى بطاقة الدفع الأصلية (2-5 أيام عمل)
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-start space-x-3 space-x-reverse p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => setRefundMethod("BANK_TRANSFER")}
                >
                  <RadioGroupItem
                    value="BANK_TRANSFER"
                    className="border border-gray-300 shadow-none"
                    id="bank-transfer"
                  />
                  <div className="space-y-1">
                    <Label
                      htmlFor="bank-transfer"
                      className="font-medium cursor-pointer"
                    >
                      تحويل بنكي
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      تحويل المبلغ إلى حسابك البنكي (5-7 أيام عمل)
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-start space-x-3 space-x-reverse p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                  onClick={() => setRefundMethod("OFFICE_PICKUP")}
                >
                  <RadioGroupItem
                    value="OFFICE_PICKUP"
                    className="border border-gray-300 shadow-none"
                    id="office-pickup"
                  />
                  <div className="space-y-1">
                    <Label
                      htmlFor="office-pickup"
                      className="font-medium cursor-pointer"
                    >
                      استلام من المكتب
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      استلام المبلغ نقداً من مكتب الاستقدام
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </div>

            {refundMethod === "BANK_TRANSFER" && (
              <div className="space-y-4 p-4 border rounded-lg animate-in slide-in-from-top-2">
                <h4 className="font-medium">بيانات الحساب البنكي</h4>

                <div className="space-y-2">
                  <Label htmlFor="bank-name">اسم البنك</Label>
                  <Input
                    id="bank-name"
                    value={bankDetails.bank_name}
                    onChange={(e) =>
                      setBankDetails({
                        ...bankDetails,
                        bank_name: e.target.value,
                      })
                    }
                    placeholder="مثال: بنك أبوظبي الأول"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="account-name">اسم صاحب الحساب</Label>
                  <Input
                    id="account-name"
                    value={bankDetails.bank_account_name}
                    onChange={(e) =>
                      setBankDetails({
                        ...bankDetails,
                        bank_account_name: e.target.value,
                      })
                    }
                    placeholder="الاسم كما هو في البنك"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="account-number">رقم الحساب / IBAN</Label>
                  <Input
                    id="account-number"
                    value={bankDetails.bank_account_number}
                    onChange={(e) =>
                      setBankDetails({
                        ...bankDetails,
                        bank_account_number: e.target.value,
                      })
                    }
                    placeholder="AE..."
                    dir="ltr"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && refundResult && (
          <div className="space-y-6 py-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-2">تم إرسال الطلب بنجاح</h3>
              <p className="text-muted-foreground">
                سيتم مراجعة طلبك من قبل المكتب
              </p>
            </div>

            <div className="p-4 border rounded-lg space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">المبلغ الأصلي:</span>
                <span className="font-medium">
                  {refundResult.original_amount} درهم
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">أيام التجربة:</span>
                <span className="font-medium">
                  {refundResult.trial_days_used} يوم
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">رسوم اليوم:</span>
                <span className="font-medium">
                  {refundResult.daily_fee} درهم
                </span>
              </div>

              <div className="flex justify-between text-sm text-red-600">
                <span>خصم أيام التجربة:</span>
                <span className="font-medium">
                  -{refundResult.trial_deduction} درهم
                </span>
              </div>

              <div className="flex justify-between text-sm text-red-600">
                <span>رسوم الخدمة (غير مستردة):</span>
                <span className="font-medium">
                  -{refundResult.platform_fee} درهم
                </span>
              </div>

              <Separator />

              <div className="flex justify-between text-lg font-bold">
                <span>المبلغ المستحق للاسترداد:</span>
                <span className="text-primary">
                  {refundResult.refund_amount} درهم
                </span>
              </div>
            </div>

            <p className="text-sm text-muted-foreground text-center">
              ستتلقى إشعاراً عند معالجة طلب الاسترداد
            </p>
          </div>
        )}

        <DialogFooter className="flex gap-2">
          {step === 1 && (
            <>
              <Button variant="outline" onClick={handleClose}>
                إلغاء
              </Button>
              <Button
                onClick={() => {
                  if (refundType === "RETURN_WITH_REPLACEMENT") {
                    handleSubmit();
                  } else {
                    setStep(2);
                  }
                }}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin ml-2" />
                ) : null}
                {refundType === "RETURN_WITH_REPLACEMENT"
                  ? "إرسال الطلب والاستبدال"
                  : "التالي"}
              </Button>
            </>
          )}

          {step === 2 && (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>
                رجوع
              </Button>
              <Button onClick={handleSubmit} disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin ml-2" />
                    جاري الإرسال...
                  </>
                ) : (
                  "إرسال الطلب"
                )}
              </Button>
            </>
          )}

          {step === 3 && (
            <Button
              className="w-full"
              onClick={() => {
                handleClose();
                onSuccess();
                if (refundType === "RETURN_WITH_REPLACEMENT") {
                  router.push("/dashboard/sponsor/search");
                }
              }}
            >
              {refundType === "RETURN_WITH_REPLACEMENT"
                ? "اختيار بديلة الآن"
                : "حسناً"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
