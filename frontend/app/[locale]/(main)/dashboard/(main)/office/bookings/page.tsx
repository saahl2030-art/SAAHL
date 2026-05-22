"use client";

import { Search, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useState, useMemo, useEffect } from "react";
import { getBookings, Booking, deleteBooking } from "@/lib/api/bookings";
import { getBookingPayments, Payment } from "@/lib/api/payments";
import { format } from "date-fns";
import { MessageButton } from "@/components/message-button";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

export default function BookingsPage() {
  const t = useTranslations("Dashboard.OfficeBookings");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOption, setSortOption] = useState("newest");
  const [bookingPayments, setBookingPayments] = useState<
    Record<number, Payment[]>
  >({});

  const statusConfig: Record<
    string,
    {
      label: string;
      variant: "default" | "secondary" | "outline" | "destructive";
    }
  > = {
    RESERVED: { label: t("status.RESERVED"), variant: "default" },
    CONFIRMED_TRIAL: {
      label: t("status.CONFIRMED_TRIAL"),
      variant: "secondary",
    },
    PROCESSED_FOR_VISA: {
      label: t("status.PROCESSED_FOR_VISA"),
      variant: "outline",
    },
    COMPLETED: { label: t("status.COMPLETED"), variant: "default" },
    CANCELLED: { label: t("status.CANCELLED"), variant: "destructive" },
    RETURNED: { label: t("status.RETURNED"), variant: "destructive" },
    REPLACED: { label: t("status.REPLACED"), variant: "secondary" },
    EXPIRED: { label: t("status.EXPIRED"), variant: "destructive" },
  };

  const fetchBookings = async () => {
    setLoading(true);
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
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleDelete = async (bookingId: number) => {
    if (!confirm(t("messages.deleteConfirm"))) {
      return;
    }

    try {
      await deleteBooking(bookingId);
      toast.success(t("messages.deleteSuccess"));
      fetchBookings();
    } catch (error: any) {
      console.error("Failed to delete booking", error);
      toast.error(error?.message || t("messages.deleteFailed"));
    }
  };

  // Get the latest payment status for a booking
  const getBookingPaymentStatus = (bookingId: number) => {
    const payments = bookingPayments[bookingId] || [];
    if (payments.length === 0) return null;

    const hasSucceededPayment = payments.some((p) => p.status === "SUCCEEDED");
    const depositPaid = payments.find(
      (p) => p.payment_type === "TRIAL_DEPOSIT" && p.status === "SUCCEEDED"
    );
    const completionPaid = payments.find(
      (p) => p.payment_type === "COMPLETION" && p.status === "SUCCEEDED"
    );

    if (completionPaid)
      return {
        status: "FULLY_PAID" as const,
        amount:
          parseFloat(depositPaid?.amount || "0") +
          parseFloat(completionPaid.amount),
      };
    if (depositPaid)
      return {
        status: "PARTIALLY_PAID" as const,
        amount: parseFloat(depositPaid.amount),
      };
    return null;
  };

  const filteredAndSortedBookings = useMemo(() => {
    // Apply search filter
    let filtered = bookings.filter(
      (booking) =>
        booking.maid_details.full_name
          ?.toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        booking.sponsor_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((booking) => booking.status === statusFilter);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();

      switch (sortOption) {
        case "oldest":
          return dateA - dateB;
        case "salary-high":
          return (
            parseFloat(b.maid_details.monthly_salary || "0") -
            parseFloat(a.maid_details.monthly_salary || "0")
          );
        case "salary-low":
          return (
            parseFloat(a.maid_details.monthly_salary || "0") -
            parseFloat(b.maid_details.monthly_salary || "0")
          );
        case "newest":
        default:
          return dateB - dateA;
      }
    });

    return filtered;
  }, [searchQuery, statusFilter, sortOption, bookings]);

  const handleExport = () => {
    if (!filteredAndSortedBookings.length) return;

    const headers = [
      "Maid Name",
      "Maid Nationality",
      "Sponsor Name",
      "Booking Date",
      "Trial Start Date",
      "Trial End Date",
      "Salary",
      "Status",
    ];

    const csvContent = [
      headers.join(","),
      ...filteredAndSortedBookings.map((booking) => {
        const statusLabel =
          statusConfig[booking.status]?.label || booking.status;
        const row = [
          `"${booking.maid_details.full_name || ""}"`,
          `"${booking.maid_details.nationality || ""}"`,
          `"${booking.sponsor_name || t("notAvailable")}"`,
          format(new Date(booking.created_at), "yyyy-MM-dd"),
          booking.trial_start_date
            ? format(new Date(booking.trial_start_date), "yyyy-MM-dd")
            : "",
          booking.trial_end_date
            ? format(new Date(booking.trial_end_date), "yyyy-MM-dd")
            : "",
          booking.maid_details.monthly_salary,
          `"${statusLabel}"`,
        ];
        return row.join(",");
      }),
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `bookings_export_${format(new Date(), "yyyy-MM-dd")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle Loading State
  if (loading) {
    return (
      <div className="flex flex-col h-screen bg-background items-center justify-center">
        <div className="text-center">{t("loading")}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t("title")}</h2>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button
          className="flex items-center gap-2"
          variant="outline"
          onClick={handleExport}
          disabled={!filteredAndSortedBookings.length}
        >
          <Download className="w-6 h-6" />
          {t("exportData")}
        </Button>
      </div>

      {/* Filters Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("filterTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder={t("searchPlaceholder")}
                className="pl-4 pr-10 text-right"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="text-right">
                <SelectValue placeholder={t("statusPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allStatuses")}</SelectItem>
                <SelectItem value="RESERVED">{t("status.RESERVED")}</SelectItem>
                <SelectItem value="CONFIRMED_TRIAL">
                  {t("status.CONFIRMED_TRIAL")}
                </SelectItem>
                <SelectItem value="PROCESSED_FOR_VISA">
                  {t("status.PROCESSED_FOR_VISA")}
                </SelectItem>
                <SelectItem value="COMPLETED">
                  {t("status.COMPLETED")}
                </SelectItem>
                <SelectItem value="CANCELLED">
                  {t("status.CANCELLED")}
                </SelectItem>
                <SelectItem value="EXPIRED">{t("status.EXPIRED")}</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={sortOption} onValueChange={setSortOption}>
              <SelectTrigger className="text-right">
                <SelectValue placeholder={t("sortPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{t("sorting.newest")}</SelectItem>
                <SelectItem value="oldest">{t("sorting.oldest")}</SelectItem>
                <SelectItem value="salary-high">
                  {t("sorting.salaryHigh")}
                </SelectItem>
                <SelectItem value="salary-low">
                  {t("sorting.salaryLow")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bookings Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{t("allBookingsTitle")}</CardTitle>
          <span className="text-sm text-muted-foreground">
            {t("totalBookings")}: {filteredAndSortedBookings.length}
          </span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">
                    {t("columns.maid")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("columns.sponsor")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("columns.bookingDate")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("columns.salary")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("columns.payment")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("columns.status")}
                  </TableHead>
                  <TableHead className="text-right">
                    {t("columns.actions")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedBookings.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center py-8 text-muted-foreground"
                    >
                      {t("noBookings")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAndSortedBookings.map((booking) => {
                    const statusInfo = statusConfig[booking.status] || {
                      label: booking.status,
                      variant: "default",
                    };
                    const paymentInfo = getBookingPaymentStatus(booking.id);
                    const canDelete = [
                      "CANCELLED",
                      "EXPIRED",
                      "RETURNED",
                      "REPLACED",
                    ].includes(booking.status);

                    return (
                      <TableRow key={booking.id} className="hover:bg-muted/50">
                        {/* Maid Name */}
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="w-10 h-10">
                              <AvatarImage
                                src={
                                  booking.maid_details.primary_photo ||
                                  "/placeholder.svg"
                                }
                              />
                              <AvatarFallback>
                                {booking.maid_details.full_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {booking.maid_details.full_name}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {booking.maid_details.nationality}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        {/* Sponsor Name */}
                        <TableCell>
                          <span className="font-medium">
                            {booking.sponsor_name || t("notAvailable")}
                          </span>
                        </TableCell>

                        {/* Booking Date */}
                        <TableCell>
                          {booking.created_at
                            ? new Date(booking.created_at).toLocaleDateString(
                                "ar-EG"
                              )
                            : "-"}
                        </TableCell>

                        {/* Salary */}
                        <TableCell className="font-medium">
                          {booking.maid_details.monthly_salary} {t("currency")}
                        </TableCell>

                        {/* Payment Status */}
                        <TableCell>
                          {paymentInfo ? (
                            <div className="flex flex-col gap-1">
                              <PaymentStatusBadge
                                status={
                                  paymentInfo.status === "FULLY_PAID"
                                    ? "SUCCEEDED"
                                    : paymentInfo.status === "PARTIALLY_PAID"
                                    ? "SUCCEEDED"
                                    : "PENDING"
                                }
                              />
                              <span className="text-xs text-muted-foreground">
                                {paymentInfo.amount.toFixed(0)} {t("currency")}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              -
                            </span>
                          )}
                        </TableCell>

                        {/* Status Badge */}
                        <TableCell>
                          <Badge variant={statusInfo.variant as any}>
                            {statusInfo.label}
                          </Badge>
                        </TableCell>

                        {/* Actions */}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <MessageButton
                              userId={booking.sponsor}
                              displayName={booking.sponsor_name}
                              variant="ghost"
                              size="icon"
                              showIcon={true}
                              className="w-8 h-8 p-0"
                            />

                            {canDelete && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="w-8 h-8 p-0 text-destructive hover:bg-destructive/10"
                                onClick={() => handleDelete(booking.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
