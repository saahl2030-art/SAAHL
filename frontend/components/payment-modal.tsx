"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslations } from "next-intl";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  CreditCard,
  Truck,
  FileText,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Booking } from "@/lib/api/bookings";
import {
  PaymentSummary,
  createTrialDeposit,
  createCompletionPayment,
  getPaymentSummary,
} from "@/lib/api/payments";

interface PaymentModalProps {
  booking: Booking | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  paymentType: "TRIAL_DEPOSIT" | "COMPLETION";
}

export function PaymentModal({
  booking,
  isOpen,
  onClose,
  onSuccess,
  paymentType,
}: PaymentModalProps) {
  const [step, setStep] = useState(1);
  const t = useTranslations("Dashboard.components.PaymentModal");
  const [isLoading, setIsLoading] = useState(false);
  const [paymentSummary, setPaymentSummary] = useState<PaymentSummary | null>(
    null
  );

  // Delivery options
  const [deliveryMethod, setDeliveryMethod] = useState<"PICKUP" | "DELIVERY">(
    "PICKUP"
  );
  const [deliveryAddress, setDeliveryAddress] = useState({
    emirate: "Dubai",
    area: "",
    phone: "",
  });

  // Additional services
  const [includeDelivery, setIncludeDelivery] = useState(false);
  const [includeVisaProcessing, setIncludeVisaProcessing] = useState(false);

  // Terms acceptance
  const [acceptedTerms, setAcceptedTerms] = useState({
    contract: false,
    returnPolicy: false,
    platformRole: false,
  });

  // Fetch payment summary when modal opens
  useEffect(() => {
    if (isOpen && booking) {
      fetchPaymentSummary();
    }
  }, [isOpen, booking]);

  const fetchPaymentSummary = async () => {
    if (!booking) return;
    try {
      const summary = await getPaymentSummary(booking.id);
      setPaymentSummary(summary);
    } catch (error: any) {
      console.error("Failed to fetch payment summary", error);
      toast.error(error.message || t("toastLoadError"));
    }
  };

  const handleTrialDeposit = async () => {
    if (!booking) return;

    setIsLoading(true);
    try {
      const result = await createTrialDeposit(booking.id);
      // Redirect to Stripe Checkout
      window.location.href = result.checkout_url;
    } catch (error: any) {
      console.error("Failed to create trial deposit", error);
      toast.error(error.message || t("toastCreateError"));
      setIsLoading(false);
    }
  };

  const handleCompletionPayment = async () => {
    if (!booking) return;

    // Verify all terms are accepted
    if (
      !acceptedTerms.contract ||
      !acceptedTerms.returnPolicy ||
      !acceptedTerms.platformRole
    ) {
      toast.error(t("toastTermsError"));
      return;
    }

    setIsLoading(true);
    try {
      const result = await createCompletionPayment({
        booking_id: booking.id,
        include_delivery: includeDelivery,
        delivery_address:
          includeDelivery && deliveryMethod === "DELIVERY"
            ? deliveryAddress
            : undefined,
        include_visa_processing: includeVisaProcessing,
        accept_terms: true,
      });

      // Redirect to Stripe Checkout
      window.location.href = result.checkout_url;
    } catch (error: any) {
      console.error("Failed to create completion payment", error);
      toast.error(error.message || t("toastCreateError"));
      setIsLoading(false);
    }
  };

  const handleSubmit = () => {
    if (paymentType === "TRIAL_DEPOSIT") {
      handleTrialDeposit();
    } else {
      handleCompletionPayment();
    }
  };

  const allTermsAccepted =
    acceptedTerms.contract &&
    acceptedTerms.returnPolicy &&
    acceptedTerms.platformRole;

  const maxSteps = paymentType === "TRIAL_DEPOSIT" ? 2 : 4;

  if (!booking) return null;

  // Check if this is a full payment upfront (guarantee_amount is 0 or equals office_fee)
  const isFullPaymentUpfront =
    parseFloat(booking.maid_details.guarantee_amount) === 0 ||
    parseFloat(booking.maid_details.guarantee_amount) >=
      parseFloat(booking.maid_details.office_fee);

  // Check if this is an ABROAD maid with visa price
  const isAbroadMaid = booking.maid_details.maid_type === "ABROAD";
  const visaPrice = isAbroadMaid
    ? parseFloat(booking.maid_details.visa_price || "0")
    : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {paymentType === "TRIAL_DEPOSIT"
              ? "دفع الدفعة المقدمة"
              : "استكمال الدفع النهائي"}
          </DialogTitle>
          <DialogDescription>
            {paymentType === "TRIAL_DEPOSIT"
              ? "قم بدفع الدفعة المقدمة لتأكيد حجز فترة التجربة"
              : "راجع التفاصيل المالية وأكمل عملية الدفع"}
          </DialogDescription>
        </DialogHeader>

        {/* Progress Indicator */}
        <div className="flex items-center justify-center gap-2 py-4">
          {Array.from({ length: maxSteps }).map((_, i) => (
            <div
              key={i}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                i + 1 === step
                  ? "bg-primary text-primary-foreground"
                  : i + 1 < step
                  ? "bg-green-500 text-white"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {i + 1 < step ? <CheckCircle className="w-6 h-6" /> : i + 1}
            </div>
          ))}
        </div>

        {/* Trial Deposit Flow */}
        {paymentType === "TRIAL_DEPOSIT" && (
          <>
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">تفاصيل الحجز</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg bg-muted/20">
                    <span className="text-sm text-muted-foreground">
                      اسم العاملة
                    </span>
                    <div className="font-bold">
                      {booking.maid_details.full_name}
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg bg-muted/20">
                    <span className="text-sm text-muted-foreground">
                      المكتب
                    </span>
                    <div className="font-bold">
                      {booking.maid_details.office_name}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg bg-muted/20">
                    <span className="text-sm text-muted-foreground">
                      الراتب الشهري
                    </span>
                    <div className="font-bold text-lg">
                      {booking.maid_details.monthly_salary} درهم
                    </div>
                  </div>
                  <div className="p-4 border rounded-lg bg-muted/20">
                    <span className="text-sm text-muted-foreground">
                      فترة التجربة
                    </span>
                    <div className="font-bold text-lg">
                      {booking.maid_details.trial_period_days} يوم
                    </div>
                  </div>
                </div>

                {/* Show visa price for ABROAD maids */}
                {isAbroadMaid && visaPrice > 0 && (
                  <div className="p-3 border rounded-lg bg-blue-50/50 flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">
                      رسوم التأشيرة:
                    </span>
                    <span className="font-semibold">
                      {visaPrice.toFixed(2)} درهم
                    </span>
                  </div>
                )}

                {/* Show VAT for Full Upfront payments */}
                {isFullPaymentUpfront &&
                  paymentSummary &&
                  parseFloat(paymentSummary.vat_amount) > 0 && (
                    <div className="p-3 border rounded-lg bg-orange-50/30 flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">
                        ضريبة القيمة المضافة ({paymentSummary.vat_rate}%):
                      </span>
                      <span className="font-semibold">
                        {paymentSummary.vat_amount} درهم
                      </span>
                    </div>
                  )}

                {/* Platform Fee - Always charged at first payment */}
                <div className="p-3 border rounded-lg bg-purple-50/30 flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">رسوم الخدمة:</span>
                  <span className="font-semibold">65.00 درهم</span>
                </div>

                <div className="p-4 border-2 border-primary rounded-lg bg-primary/5">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">
                      {isFullPaymentUpfront
                        ? "المبلغ الإجمالي المطلوب"
                        : "الدفعة المقدمة المطلوب"}
                    </span>
                    <span className="text-2xl font-bold text-primary">
                      {paymentSummary
                        ? isFullPaymentUpfront
                          ? (
                              parseFloat(paymentSummary.total_amount) + 65
                            ).toFixed(2)
                          : (
                              parseFloat(paymentSummary.guarantee_amount) + 65
                            ).toFixed(2)
                        : (
                            parseFloat(booking.maid_details.guarantee_amount) +
                            65
                          ).toFixed(2)}{" "}
                      درهم
                    </span>
                  </div>
                  {isFullPaymentUpfront ? (
                    <p className="text-sm text-muted-foreground mt-2">
                      هذا المبلغ يشمل كامل رسوم استقدام العاملة
                      {isAbroadMaid &&
                        visaPrice > 0 &&
                        " بما في ذلك رسوم التأشيرة"}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground mt-2">
                      سيتم خصم {booking.maid_details.trial_period_fee || 50}{" "}
                      درهم عن كل يوم تجربة في حال الإرجاع
                    </p>
                  )}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4 text-center py-6">
                <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <CreditCard className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold">جاهز للدفع</h3>
                <p className="text-muted-foreground">
                  سيتم تحويلك إلى صفحة الدفع الآمنة عبر Stripe
                </p>

                <div className="bg-muted p-4 rounded-lg">
                  <div className="text-2xl font-bold">
                    {(
                      parseFloat(booking.maid_details.guarantee_amount) + 65
                    ).toFixed(2)}{" "}
                    درهم
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {isFullPaymentUpfront
                      ? "المبلغ الإجمالي للاستقدام"
                      : "الدفعة المقدمة / الحجز المبدئي"}
                  </div>
                </div>

                <div className="flex items-start gap-2 p-3 bg-yellow-50 text-yellow-800 rounded-lg text-sm text-right">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    {isFullPaymentUpfront
                      ? "بعد الدفع الناجح، ستبدأ فترة التجربة. هذا المبلغ يشمل كامل تكلفة الاستقدام."
                      : "بعد الدفع الناجح، ستبدأ فترة التجربة وسيتم إرسال تفاصيل العقد والإيصال إلى بريدك الإلكتروني."}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Completion Payment Flow */}
        {paymentType === "COMPLETION" && (
          <>
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  بيانات العاملة والمكتب
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                      معلومات العاملة
                    </h4>
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          الاسم:
                        </span>
                        <span className="font-medium">
                          {booking.maid_details.full_name}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          الجنسية:
                        </span>
                        <span className="font-medium">
                          {booking.maid_details.nationality}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          الراتب:
                        </span>
                        <span className="font-medium">
                          {booking.maid_details.monthly_salary} درهم
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                      معلومات المكتب
                    </h4>
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          المكتب:
                        </span>
                        <span className="font-medium">
                          {booking.maid_details.office_name}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">
                          الهاتف:
                        </span>
                        <span className="font-medium">
                          {booking.maid_details.office_phone}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-yellow-50 p-4 rounded-lg text-sm text-yellow-800">
                  <p className="font-bold mb-1">شروط التجربة والاسترجاع:</p>
                  <p>
                    يتم خصم مبلغ التجربة (
                    {booking.maid_details.trial_period_fee || 50} درهم) عن كل
                    يوم تجربة في حال الاسترجاع.
                  </p>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">
                  خيارات إضافية (اختيارية)
                </h3>

                {/* Delivery Option */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <Checkbox
                      id="delivery"
                      checked={includeDelivery}
                      onCheckedChange={(checked) =>
                        setIncludeDelivery(checked as boolean)
                      }
                      className="border border-gray-300 shadow-none"
                    />
                    <Label
                      htmlFor="delivery"
                      className="flex items-center gap-2"
                    >
                      <Truck className="w-6 h-6" />
                      توصيل العاملة للمنزل
                    </Label>
                    <Badge variant="secondary" className="mr-auto">
                      {booking.maid_details.delivery_fee_same_area || 100} درهم
                    </Badge>
                  </div>

                  {includeDelivery && (
                    <div className="mr-6 p-4 border rounded-lg space-y-4 animate-in slide-in-from-top-2">
                      <RadioGroup
                        value={deliveryMethod}
                        onValueChange={(v) =>
                          setDeliveryMethod(v as "PICKUP" | "DELIVERY")
                        }
                        className="grid grid-cols-2 gap-4"
                      >
                        <div>
                          <RadioGroupItem
                            value="PICKUP"
                            id="pickup"
                            className="peer sr-only"
                          />
                          <Label
                            htmlFor="pickup"
                            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                          >
                            <span className="mb-2 font-bold">
                              استلام من المكتب
                            </span>
                            <span className="text-sm text-muted-foreground">
                              بدون رسوم إضافية
                            </span>
                          </Label>
                        </div>
                        <div>
                          <RadioGroupItem
                            value="DELIVERY"
                            id="delivery-option"
                            className="peer sr-only"
                          />
                          <Label
                            htmlFor="delivery-option"
                            className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                          >
                            <span className="mb-2 font-bold">توصيل للمنزل</span>
                            <span className="text-sm text-muted-foreground">
                              +{" "}
                              {booking.maid_details.delivery_fee_same_area ||
                                100}{" "}
                              درهم
                            </span>
                          </Label>
                        </div>
                      </RadioGroup>

                      {deliveryMethod === "DELIVERY" && (
                        <div className="space-y-4 animate-in slide-in-from-top-2">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>الإمارة</Label>
                              <Input
                                value={deliveryAddress.emirate}
                                onChange={(e) =>
                                  setDeliveryAddress({
                                    ...deliveryAddress,
                                    emirate: e.target.value,
                                  })
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>المنطقة</Label>
                              <Input
                                value={deliveryAddress.area}
                                onChange={(e) =>
                                  setDeliveryAddress({
                                    ...deliveryAddress,
                                    area: e.target.value,
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label>رقم التواصل</Label>
                            <Input
                              value={deliveryAddress.phone}
                              onChange={(e) =>
                                setDeliveryAddress({
                                  ...deliveryAddress,
                                  phone: e.target.value,
                                })
                              }
                              placeholder="05xxxxxxxx"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Visa Processing Option */}
                <div className="flex items-center space-x-2 space-x-reverse">
                  <Checkbox
                    id="visa"
                    checked={includeVisaProcessing}
                    onCheckedChange={(checked) =>
                      setIncludeVisaProcessing(checked as boolean)
                    }
                    className="border border-gray-300 shadow-none"
                  />
                  <Label htmlFor="visa" className="flex items-center gap-2">
                    <FileText className="w-6 h-6" />
                    استكمال إجراءات تعديل الوضع والتأشيرة عبر المكتب
                  </Label>
                  <Badge variant="secondary" className="mr-auto">
                    500 درهم
                  </Badge>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  مراجعة الشروط والأحكام
                </h3>

                <div className="space-y-4">
                  <div className="flex items-start space-x-2 space-x-reverse p-3 border rounded-lg hover:bg-muted/50">
                    <Checkbox
                      id="contract-terms"
                      checked={acceptedTerms.contract}
                      onCheckedChange={(checked) =>
                        setAcceptedTerms({
                          ...acceptedTerms,
                          contract: checked as boolean,
                        })
                      }
                      className="border border-gray-300 shadow-none"
                    />
                    <div className="space-y-1">
                      <Label htmlFor="contract-terms" className="font-medium">
                        شروط العقد
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        أقر بقراءتي وموافقتي على شروط العقد بين الكفيل والمكتب
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2 space-x-reverse p-3 border rounded-lg hover:bg-muted/50">
                    <Checkbox
                      id="return-policy"
                      checked={acceptedTerms.returnPolicy}
                      onCheckedChange={(checked) =>
                        setAcceptedTerms({
                          ...acceptedTerms,
                          returnPolicy: checked as boolean,
                        })
                      }
                      className="border border-gray-300 shadow-none"
                    />
                    <div className="space-y-1">
                      <Label htmlFor="return-policy" className="font-medium">
                        سياسة الإرجاع والاستبدال
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        أقر بفهمي لسياسة الإرجاع والاستبدال الخاصة بالمكتب
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-2 space-x-reverse p-3 border rounded-lg hover:bg-muted/50">
                    <Checkbox
                      id="platform-role"
                      checked={acceptedTerms.platformRole}
                      onCheckedChange={(checked) =>
                        setAcceptedTerms({
                          ...acceptedTerms,
                          platformRole: checked as boolean,
                        })
                      }
                      className="border border-gray-300 shadow-none"
                    />
                    <div className="space-y-1">
                      <Label htmlFor="platform-role" className="font-medium">
                        دور المنصة
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        أفهم أن منصة ساهل تعمل كوسيط تقني بين الكفيل والمكتب
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">ملخص الدفع النهائي</h3>

                <div className="p-4 border rounded-lg space-y-3">
                  {paymentSummary ? (
                    <>
                      {/* Guarantee paid at first payment */}
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          المبلغ المدفوع سابقاً (الضمان):
                        </span>
                        <span className="font-medium text-green-600">
                          -{paymentSummary.deposit_paid} درهم
                        </span>
                      </div>

                      {/* Platform fee note — already paid at first payment */}
                      {parseFloat(paymentSummary.platform_fee_paid || "0") >
                        0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            رسوم الخدمة (مدفوعة مسبقاً):
                          </span>
                          <span className="font-medium text-green-600">
                            ✓ {paymentSummary.platform_fee_paid} درهم
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          اجمالي رسوم استقدام العاملة:
                        </span>
                        <span className="font-medium">
                          {paymentSummary.office_fee} درهم
                        </span>
                      </div>

                      {/* Show visa price for ABROAD maids */}
                      {isAbroadMaid &&
                        parseFloat(paymentSummary.visa_price || "0") > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              رسوم التأشيرة:
                            </span>
                            <span className="font-medium">
                              {paymentSummary.visa_price} درهم
                            </span>
                          </div>
                        )}

                      {includeDelivery && deliveryMethod === "DELIVERY" && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            رسوم التوصيل:
                          </span>
                          <span className="font-medium">
                            {booking.maid_details.delivery_fee_same_area || 100}{" "}
                            درهم
                          </span>
                        </div>
                      )}

                      {includeVisaProcessing && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            رسوم تعديل الوضع والتأشيرة:
                          </span>
                          <span className="font-medium">500 درهم</span>
                        </div>
                      )}

                      <Separator />

                      {parseFloat(paymentSummary.vat_rate) > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            ضريبة القيمة المضافة ({paymentSummary.vat_rate}%):
                          </span>
                          <span className="font-medium">
                            {(
                              parseFloat(paymentSummary.vat_amount) +
                              ((includeDelivery && deliveryMethod === "DELIVERY"
                                ? Number(
                                    booking.maid_details
                                      .delivery_fee_same_area || 100
                                  )
                                : 0) +
                                (includeVisaProcessing ? 500 : 0)) *
                                (parseFloat(paymentSummary.vat_rate) / 100)
                            ).toFixed(2)}{" "}
                            درهم
                          </span>
                        </div>
                      )}

                      <Separator />

                      <div className="flex justify-between text-lg font-bold">
                        <span>المبلغ المتبقي للدفع:</span>
                        <span className="text-primary">
                          {(
                            parseFloat(paymentSummary.remaining_amount) +
                            ((includeDelivery && deliveryMethod === "DELIVERY"
                              ? Number(
                                  booking.maid_details.delivery_fee_same_area ||
                                    100
                                )
                              : 0) +
                              (includeVisaProcessing ? 500 : 0))
                          )
                            // (includeVisaProcessing ? 500 : 0)) *
                            // 1.05
                            .toFixed(2)}{" "}
                          درهم
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-2 p-3 bg-primary/5 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium">إقرار بمراجعة المبالغ</p>
                    <p className="text-muted-foreground">
                      أقر بمراجعتي لجميع تفاصيل المبلغ وأوافق عليها
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        <DialogFooter className="flex gap-2 mt-4">
          {step > 1 && (
            <Button
              variant="outline"
              onClick={() => setStep(step - 1)}
              disabled={isLoading}
            >
              رجوع
            </Button>
          )}
          {step < maxSteps ? (
            <Button onClick={() => setStep(step + 1)}>متابعة</Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={
                isLoading || (paymentType === "COMPLETION" && !allTermsAccepted)
              }
              className="bg-primary hover:bg-primary/90"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin ml-2" />
                  جاري التحميل...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 ml-2" />
                  ادفع الآن
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
