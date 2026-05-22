"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Calendar,
  Phone,
  Mail,
  Clock,
  CheckCircle,
  Star,
  CreditCard,
  RefreshCw,
  AlertCircle,
  Plane,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Booking,
  getBookings,
  cancelBooking,
  submitReview,
  extendBooking,
  completeBooking,
  deleteBooking,
} from "@/lib/api/bookings";
import { api as userApi, type SponsorProfile } from "@/lib/api";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MessageButton } from "@/components/message-button";
import { PaymentModal } from "@/components/payment-modal";
import { RefundModal } from "@/components/refund-modal";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { getBookingPayments, Payment } from "@/lib/api/payments";
import { useTranslations } from "next-intl";

export default function BookingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations("Dashboard.Sponsor.Bookings");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // Selected booking for modals
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<
    "TRIAL_DEPOSIT" | "COMPLETION"
  >("TRIAL_DEPOSIT");

  // Refund Modal State
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);

  // Review Modal State
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Verification State
  const [isVerificationOpen, setIsVerificationOpen] = useState(false);
  const [verificationData, setVerificationData] = useState<
    Partial<SponsorProfile>
  >({
    full_name: "",
    phone_number: "",
  });
  const [isVerifying, setIsVerifying] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    booking: Booking;
    action: "deposit" | "completion";
  } | null>(null);

  // Payment status for bookings
  const [bookingPayments, setBookingPayments] = useState<
    Record<number, Payment[]>
  >({});

  const fetchBookings = async () => {
    setIsLoading(true);
    try {
      const data = await getBookings();
      setBookings(data);

      // Fetch payments for each booking
      for (const booking of data) {
        try {
          const payments = await getBookingPayments(booking.id);
          setBookingPayments((prev) => ({
            ...prev,
            [booking.id]: payments,
          }));
        } catch (e) {
          // Ignore payment fetch errors
        }
      }
    } catch (error) {
      console.error("Failed to fetch bookings", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  // Handle payment success/cancel from URL params
  useEffect(() => {
    const paymentStatus = searchParams.get("payment");
    const bookingId = searchParams.get("booking");

    if (paymentStatus === "success" && bookingId) {
      toast.success(t("toast.paymentSuccess"));
      fetchBookings();
      // Clear URL params
      router.replace("/dashboard/sponsor/bookings");
    } else if (paymentStatus === "cancelled") {
      toast.info(t("toast.paymentCancelled"));
      router.replace("/dashboard/sponsor/bookings");
    } else if (paymentStatus === "complete" && bookingId) {
      toast.success(t("toast.paymentComplete"));
      fetchBookings();
      router.replace("/dashboard/sponsor/bookings");
    }
  }, [searchParams, router, t]);

  const handleCancel = async (bookingId: number) => {
    if (confirm(t("toast.cancelConfirm"))) {
      try {
        await cancelBooking(bookingId);
        toast.success(t("toast.cancelSuccess"));
        fetchBookings();
      } catch (error) {
        console.error("Failed to cancel", error);
        toast.error(t("toast.cancelFailed"));
      }
    }
  };

  const handleDelete = async (bookingId: number) => {
    if (confirm(t("toast.deleteConfirm"))) {
      try {
        await deleteBooking(bookingId);
        toast.success(t("toast.deleteSuccess"));
        fetchBookings();
      } catch (error: any) {
        console.error("Failed to delete", error);
        toast.error(error?.message || t("toast.deleteFailed"));
      }
    }
  };

  const handleExtend = async (bookingId: number) => {
    try {
      await extendBooking(bookingId);
      toast.success(t("toast.extendSuccess"));
      fetchBookings();
    } catch (error) {
      console.error("Failed to extend", error);
      toast.error(t("toast.extendFailed"));
    }
  };

  const checkProfileComplete = async () => {
    try {
      const profile = await userApi.getSponsorProfile();
      if (!profile.full_name || !profile.phone_number) {
        setVerificationData({
          full_name: profile.full_name || "",
          phone_number: profile.phone_number || "",
        });
        setIsVerificationOpen(true);
        return false;
      }
      return true;
    } catch (error) {
      console.error("Failed to check profile", error);
      return false;
    }
  };

  const openPaymentModal = async (
    booking: Booking,
    type: "TRIAL_DEPOSIT" | "COMPLETION"
  ) => {
    const isComplete = await checkProfileComplete();
    if (!isComplete) {
      setPendingAction({
        booking,
        action: type === "TRIAL_DEPOSIT" ? "deposit" : "completion",
      });
      return;
    }
    setSelectedBooking(booking);
    setPaymentType(type);
    setIsPaymentModalOpen(true);
  };

  const openRefundModal = (booking: Booking) => {
    setSelectedBooking(booking);
    setIsRefundModalOpen(true);
  };

  const handleVerificationSubmit = async () => {
    if (!verificationData.full_name || !verificationData.phone_number) {
      toast.error(t("toast.fillRequired"));
      return;
    }

    setIsVerifying(true);
    try {
      const { profile_picture, ...updateData } = verificationData;
      await userApi.updateSponsorProfile(updateData);
      toast.success(t("toast.profileSuccess"));
      setIsVerificationOpen(false);

      // If there was a pending action, execute it
      if (pendingAction) {
        const type =
          pendingAction.action === "deposit" ? "TRIAL_DEPOSIT" : "COMPLETION";
        setSelectedBooking(pendingAction.booking);
        setPaymentType(type);
        setIsPaymentModalOpen(true);
        setPendingAction(null);
      }
    } catch (error) {
      console.error("Failed to update profile", error);
      toast.error(t("toast.profileFailed"));
    } finally {
      setIsVerifying(false);
    }
  };

  const openReviewModal = (booking: Booking) => {
    setSelectedBooking(booking);
    setReviewRating(0);
    setReviewComment("");
    setIsReviewModalOpen(true);
  };

  const handleSubmitReview = async () => {
    if (!selectedBooking) return;
    if (reviewRating === 0) {
      toast.error(t("toast.ratingRequired"));
      return;
    }
    setIsSubmittingReview(true);
    try {
      await submitReview(selectedBooking.id, {
        rating: reviewRating,
        comment: reviewComment,
      });
      setIsReviewModalOpen(false);
      toast.success(t("toast.reviewSuccess"));
      fetchBookings();
    } catch (error) {
      console.error("Failed to submit review", error);
      toast.error(t("toast.reviewFailed"));
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      // Filter by status
      if (activeTab !== "all") {
        if (activeTab === "reserved" && booking.status !== "RESERVED")
          return false;
        if (
          activeTab === "active" &&
          ![
            "CONFIRMED_TRIAL",
            "PROCESSED_FOR_VISA",
            "COMPLETED",
            "CONTRACTED",
          ].includes(booking.status)
        )
          return false;
      }

      // Filter by search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          booking.maid_details.full_name?.toLowerCase().includes(query) ||
          booking.maid_details.nationality?.toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [activeTab, searchQuery, bookings]);

  // Helper to calculate time left
  const getTimeLeft = (expiry?: string | null) => {
    if (!expiry) return "";
    const end = new Date(expiry).getTime();
    const now = new Date().getTime();
    const diff = end - now;
    if (diff <= 0) return t("time.expired");
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    return t("time.timeLeft", { hours, minutes: minutes % 60 });
  };

  // Helper to calculate delivery days left (countdown)
  const getDeliveryDaysLeft = (
    startDate: string | null | undefined,
    duration: number
  ) => {
    if (!startDate) return duration;
    const start = new Date(startDate).getTime();
    const now = new Date().getTime();
    const elapsedDays = Math.floor((now - start) / (1000 * 60 * 60 * 24));
    const remaining = duration - elapsedDays;
    return remaining > 0 ? remaining : 0;
  };

  // Get the latest payment status for a booking
  const getBookingPaymentStatus = (bookingId: number) => {
    const payments = bookingPayments[bookingId] || [];
    if (payments.length === 0) return null;

    const hasSucceededPayment = payments.some((p) => p.status === "SUCCEEDED");
    const hasPendingPayment = payments.some(
      (p) => p.status === "PENDING" || p.status === "PROCESSING"
    );

    if (hasSucceededPayment) {
      const depositPaid = payments.find(
        (p) => p.payment_type === "TRIAL_DEPOSIT" && p.status === "SUCCEEDED"
      );
      const completionPaid = payments.find(
        (p) => p.payment_type === "COMPLETION" && p.status === "SUCCEEDED"
      );

      if (completionPaid) return "FULLY_PAID" as const;
      if (depositPaid) return "PARTIALLY_PAID" as const;
    }

    if (hasPendingPayment) return "PROCESSING" as const;

    return "PENDING" as const;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 sm:p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>

        {/* Search & Filters */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute right-4 top-3.5 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder={t("search.placeholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-12 h-12 text-base bg-muted/50 border-0"
              dir="auto"
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs
          defaultValue="active"
          className="mb-6"
          onValueChange={setActiveTab}
        >
          <TabsList className="bg-transparent w-full justify-start overflow-x-auto">
            <TabsTrigger value="all">{t("tabs.all")}</TabsTrigger>
            <TabsTrigger value="reserved">{t("tabs.reserved")}</TabsTrigger>
            <TabsTrigger value="active">{t("tabs.active")}</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-10">{t("empty.loading")}</div>
          ) : filteredBookings.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-24 h-24 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                <Calendar className="w-12 h-12 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{t("empty.title")}</h3>
              <Button
                className="mt-4"
                onClick={() => router.push("/dashboard/sponsor/search")}
              >
                {t("empty.button")}
              </Button>
            </div>
          ) : (
            filteredBookings.map((booking) => {
              const paymentStatus = getBookingPaymentStatus(booking.id);

              return (
                <Card key={booking.id} className="overflow-hidden py-0">
                  <CardContent className="p-0">
                    <div className="flex flex-col sm:flex-row">
                      {/* Image */}
                      <div className="sm:w-48 bg-muted bg-gradient-to-br from-primary/5 to-primary/10 flex flex-col items-center justify-center p-4 border-b sm:border-b-0 sm:border-l">
                        <img
                          src={
                            booking.maid_details.primary_photo ||
                            "/placeholder.svg"
                          }
                          alt={booking.maid_details.full_name}
                          className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-lg mb-4"
                        />
                        <h2 className="text-lg font-bold text-center">
                          {booking.maid_details.full_name}
                        </h2>
                      </div>

                      {/* Details */}
                      <div className="flex-1 p-4 sm:p-6 flex flex-col justify-between">
                        <div>
                          {/* Maid Info */}
                          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
                            <div className="flex sm:flex-row flex-col gap-6">
                              <div>
                                <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                                  {t("card.maidInfo")}
                                </h3>
                                <div className="space-y-2">
                                  <div className="flex gap-2">
                                    <span className="text-sm text-muted-foreground">
                                      {t("card.nationality")}
                                    </span>
                                    <span className="text-sm font-medium">
                                      {booking.maid_details.nationality}
                                    </span>
                                  </div>
                                  <div className="flex gap-2">
                                    <span className="text-sm text-muted-foreground">
                                      {t("card.age")}
                                    </span>
                                    <span className="text-sm font-medium">
                                      {booking.maid_details.age}{" "}
                                      {t("card.years")}
                                    </span>
                                  </div>
                                  <div className="flex gap-2">
                                    <span className="text-sm text-muted-foreground">
                                      {t("card.experience")}
                                    </span>
                                    <span className="text-sm font-medium">
                                      {
                                        booking.maid_details
                                          .total_experience_years
                                      }{" "}
                                      {t("card.expYears")}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div>
                                <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                                  {t("card.officeInfo")}
                                </h3>
                                <div className="space-y-2">
                                  <div className="flex items-start gap-2">
                                    <span className="text-sm text-muted-foreground min-w-[60px]">
                                      {t("card.office")}
                                    </span>
                                    <span className="text-sm font-medium">
                                      {booking.maid_details.office_name}
                                    </span>
                                  </div>
                                  <div className="flex items-start gap-2">
                                    <Phone className="w-4 h-4 text-muted-foreground mt-0.5" />
                                    <span className="text-sm">
                                      {booking.maid_details.office_phone}
                                    </span>
                                  </div>
                                  <div className="flex items-start gap-2">
                                    <Mail className="w-4 h-4 text-muted-foreground mt-0.5" />
                                    <span className="text-sm">
                                      {booking.maid_details.office_email}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Type Label & Delivery Countdown */}
                            <div className="flex flex-col items-end gap-2 self-stretch sm:self-auto">
                              {booking.maid_details.maid_type === "ABROAD" && (
                                <Badge
                                  variant="outline"
                                  className="bg-purple-50 text-purple-700 border-purple-200 whitespace-nowrap"
                                >
                                  {t("card.fromAbroad")}
                                </Badge>
                              )}

                              {/* Delivery duration for both types */}
                              {((booking.maid_details.maid_type === "ABROAD" &&
                                booking.status === "PROCESSED_FOR_VISA") ||
                                (booking.maid_details.maid_type === "LOCAL" &&
                                  booking.status === "CONFIRMED_TRIAL")) && (
                                <div className="flex items-center gap-2 text-blue-600 font-bold bg-blue-50 p-2 rounded-lg border border-blue-100 shadow-sm animate-pulse">
                                  {booking.maid_details.maid_type ===
                                  "ABROAD" ? (
                                    <Plane className="w-5 h-5" />
                                  ) : (
                                    <Clock className="w-5 h-5" />
                                  )}
                                  <span>
                                    {booking.maid_details.maid_type === "ABROAD"
                                      ? t("card.arrivalAfter")
                                      : t("card.deliveryWithin")}{" "}
                                    (
                                    {getDeliveryDaysLeft(
                                      booking.trial_start_date ||
                                        booking.created_at,
                                      booking.maid_details.delivery_duration
                                    )}
                                    ) {t("card.days")}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Status Badges */}
                          <div className="flex flex-wrap gap-2 mb-4">
                            <Badge
                              variant={
                                booking.status === "RESERVED"
                                  ? "destructive"
                                  : booking.status === "COMPLETED"
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {booking.status === "CONFIRMED_TRIAL"
                                ? t("card.status.trial")
                                : booking.status === "COMPLETED"
                                ? t("card.status.completed")
                                : booking.status === "RESERVED"
                                ? t("card.status.reserved")
                                : booking.status === "RETURNED"
                                ? t("card.status.returned")
                                : booking.status === "REPLACED"
                                ? t("card.status.replaced")
                                : booking.status === "CANCELLED"
                                ? t("card.status.cancelled")
                                : booking.status}
                            </Badge>

                            {paymentStatus && (
                              <PaymentStatusBadge
                                status={
                                  paymentStatus === "FULLY_PAID"
                                    ? "SUCCEEDED"
                                    : paymentStatus === "PARTIALLY_PAID"
                                    ? "SUCCEEDED"
                                    : paymentStatus
                                }
                              />
                            )}

                            <div className="flex items-center gap-1 text-xs text-muted-foreground bg-secondary/20 px-2 py-1 rounded border border-secondary/50">
                              <Calendar className="w-3 h-3" />
                              {new Date(booking.created_at).toLocaleDateString(
                                "ar-AE"
                              )}
                            </div>

                            <div className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-1 rounded border border-green-200">
                              <div className="font-bold">
                                {bookingPayments[booking.id]
                                  ?.filter((p) => p.status === "SUCCEEDED")
                                  .reduce(
                                    (sum, p) => sum + parseFloat(p.amount),
                                    0
                                  )
                                  .toFixed(2) || "0.00"}{" "}
                                {t("card.currency")}
                              </div>
                              <span className="text-[10px]">
                                {t("card.paid")}
                              </span>
                            </div>

                            {paymentStatus === "PARTIALLY_PAID" && (
                              <Badge
                                variant="outline"
                                className="bg-yellow-50 text-yellow-800 border-yellow-200"
                              >
                                <CreditCard className="w-3 h-3 ml-1" />
                                {t("card.depositPaid")}
                              </Badge>
                            )}

                            {/* Review Badge */}
                            {[
                              "CONFIRMED_TRIAL",
                              "COMPLETED",
                              "PROCESSED_FOR_VISA",
                            ].includes(booking.status) &&
                              !booking.has_review && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openReviewModal(booking)}
                                  className="flex items-center gap-1 text-yellow-600 border-yellow-200 hover:bg-yellow-50"
                                >
                                  <Star className="w-6 h-6" />
                                  {t("card.rateOffice")}
                                </Button>
                              )}
                            {booking.has_review && (
                              <div className="flex items-center gap-1 text-sm text-muted-foreground bg-secondary/50 px-2 py-1 rounded">
                                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                                {t("card.reviewed")}
                              </div>
                            )}
                          </div>

                          {/* Timer for Reserved */}
                          {booking.status === "RESERVED" &&
                            booking.reservation_expiry && (
                              <div className="flex items-center gap-2 text-orange-600 font-medium mt-2 bg-orange-50 p-2 rounded w-fit">
                                <Clock className="w-6 h-6" />
                                {t("card.expiresIn")}{" "}
                                {getTimeLeft(booking.reservation_expiry)}
                              </div>
                            )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-3 mt-4">
                          {booking.maid_details.office_user_id ? (
                            <MessageButton
                              userId={booking.maid_details.office_user_id}
                              displayName={booking.maid_details.office_name}
                              className="flex-1 sm:flex-none bg-primary hover:bg-primary/90"
                            >
                              {t("card.actions.contact")}
                            </MessageButton>
                          ) : (
                            <Button
                              className="flex-1 sm:flex-none bg-primary hover:bg-primary/90"
                              onClick={() => router.push(`/dashboard/messages`)}
                            >
                              {t("card.actions.contact")}
                            </Button>
                          )}

                          {/* Actions for RESERVED status */}
                          {booking.status === "RESERVED" && (
                            <>
                              <Button
                                onClick={() =>
                                  openPaymentModal(booking, "TRIAL_DEPOSIT")
                                }
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <CreditCard className="w-4 h-4 ml-2" />
                                {t("card.actions.payDeposit")}
                              </Button>
                              <Button
                                variant="destructive"
                                onClick={() => handleCancel(booking.id)}
                              >
                                {t("card.actions.cancel")}
                              </Button>
                              {!booking.is_extended && (
                                <Button
                                  variant="outline"
                                  onClick={() => handleExtend(booking.id)}
                                  className="border-blue-200 text-blue-700 hover:bg-blue-50"
                                >
                                  <Clock className="w-4 h-4 ml-2" />
                                  {t("card.actions.extend")}
                                </Button>
                              )}
                            </>
                          )}

                          {/* Actions for CONFIRMED_TRIAL status */}
                          {booking.status === "CONFIRMED_TRIAL" && (
                            <>
                              {/* Check if full payment was already made upfront */}
                              {parseFloat(
                                booking.maid_details.guarantee_amount
                              ) >=
                              parseFloat(booking.maid_details.office_fee) ? (
                                <Button
                                  onClick={async () => {
                                    try {
                                      // Full payment already made, just complete the booking
                                      await completeBooking(booking.id);
                                      toast.success(t("toast.approveSuccess"));
                                      fetchBookings();
                                    } catch (error) {
                                      console.error(
                                        "Failed to complete booking",
                                        error
                                      );
                                      toast.error(t("toast.approveFailed"));
                                    }
                                  }}
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                  <CheckCircle className="w-4 h-4 ml-2" />
                                  {t("card.actions.approveCompleted")}
                                </Button>
                              ) : (
                                <Button
                                  onClick={() =>
                                    openPaymentModal(booking, "COMPLETION")
                                  }
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                  <CheckCircle className="w-4 h-4 ml-2" />
                                  {t("card.actions.approvePay")}
                                </Button>
                              )}
                              <Button
                                variant="outline"
                                onClick={() => openRefundModal(booking)}
                                className="text-orange-600 border-orange-200 hover:bg-orange-50"
                              >
                                <RefreshCw className="w-4 h-4 ml-2" />
                                {t("card.actions.returnReplace")}
                              </Button>
                            </>
                          )}

                          {/* Actions for Final/Inactive statuses (Allow Delete) */}
                          {[
                            "CANCELLED",
                            "EXPIRED",
                            "RETURNED",
                            "REPLACED",
                          ].includes(booking.status) && (
                            <Button
                              variant="outline"
                              onClick={() => handleDelete(booking.id)}
                              className="text-destructive border-destructive/20 hover:bg-destructive/10"
                            >
                              <Trash2 className="w-4 h-4 ml-2" />
                              {t("card.actions.delete")}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        booking={selectedBooking}
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setSelectedBooking(null);
        }}
        onSuccess={() => {
          setIsPaymentModalOpen(false);
          fetchBookings();
        }}
        paymentType={paymentType}
      />

      {/* Refund Modal */}
      <RefundModal
        booking={selectedBooking}
        isOpen={isRefundModalOpen}
        onClose={() => {
          setIsRefundModalOpen(false);
          setSelectedBooking(null);
        }}
        onSuccess={() => {
          fetchBookings();
        }}
      />

      {/* Review Modal */}
      <Dialog open={isReviewModalOpen} onOpenChange={setIsReviewModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("modals.review.title")}</DialogTitle>
            <DialogDescription>
              {t("modals.review.desc", {
                office: selectedBooking?.maid_details.office_name,
              })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="flex flex-col items-center gap-2">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setReviewRating(star)}
                    className="focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        star <= reviewRating
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted-foreground"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-sm font-medium text-muted-foreground">
                {reviewRating === 0
                  ? t("modals.review.clickToRate")
                  : reviewRating === 5
                  ? t("modals.review.ratings.excellent")
                  : reviewRating === 4
                  ? t("modals.review.ratings.veryGood")
                  : reviewRating === 3
                  ? t("modals.review.ratings.good")
                  : reviewRating === 2
                  ? t("modals.review.ratings.acceptable")
                  : t("modals.review.ratings.bad")}
              </span>
            </div>

            <div className="space-y-2">
              <Label>{t("modals.review.commentLabel")}</Label>
              <Textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={t("modals.review.commentPlaceholder")}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsReviewModalOpen(false)}
              className="flex-1"
            >
              {t("modals.review.cancel")}
            </Button>
            <Button
              onClick={handleSubmitReview}
              className="flex-1 bg-primary"
              disabled={isSubmittingReview || reviewRating === 0}
            >
              {isSubmittingReview
                ? t("modals.review.submitting")
                : t("modals.review.submit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Verification Modal */}
      <Dialog open={isVerificationOpen} onOpenChange={setIsVerificationOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("modals.verification.title")}</DialogTitle>
            <DialogDescription>
              {t("modals.verification.desc")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="full_name">
                {t("modals.verification.fullName")}{" "}
                <span className="text-red-500">*</span>
              </Label>
              <Input
                id="full_name"
                value={verificationData.full_name || ""}
                onChange={(e) =>
                  setVerificationData({
                    ...verificationData,
                    full_name: e.target.value,
                  })
                }
                placeholder={t("modals.verification.fullNamePlaceholder")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone_number">
                {t("modals.verification.phone")}{" "}
                <span className="text-red-500">*</span>
              </Label>
              <Input
                id="phone_number"
                value={verificationData.phone_number || ""}
                onChange={(e) =>
                  setVerificationData({
                    ...verificationData,
                    phone_number: e.target.value,
                  })
                }
                placeholder={t("modals.verification.phonePlaceholder")}
                dir="ltr"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsVerificationOpen(false)}
              disabled={isVerifying}
            >
              {t("modals.verification.cancel")}
            </Button>
            <Button
              onClick={handleVerificationSubmit}
              disabled={isVerifying}
              className="bg-primary"
            >
              {isVerifying
                ? t("modals.verification.saving")
                : t("modals.verification.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
