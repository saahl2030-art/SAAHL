import { api } from "@/lib/api";

/**
 * Payment Types and Interfaces
 */
export interface StripeAccount {
  id: number;
  stripe_account_id: string;
  onboarding_status: "PENDING" | "IN_PROGRESS" | "COMPLETED" | "RESTRICTED";
  charges_enabled: boolean;
  payouts_enabled: boolean;
  details_submitted: boolean;
  is_fully_onboarded: boolean;
  username: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: number;
  booking: number;
  sponsor: number;
  sponsor_name: string;
  office: number;
  office_name: string;
  payment_type: "TRIAL_DEPOSIT" | "COMPLETION" | "ADDITIONAL_SERVICES";
  payment_type_display: string;
  status:
    | "PENDING"
    | "PROCESSING"
    | "SUCCEEDED"
    | "FAILED"
    | "PARTIALLY_REFUNDED"
    | "FULLY_REFUNDED"
    | "CANCELLED";
  status_display: string;
  stripe_payment_intent_id?: string;
  transfer_group?: string;
  amount: string;
  platform_fee: string;
  office_amount: string;
  delivery_fee: string;
  visa_processing_fee: string;
  vat_amount: string;
  vat_rate: string;
  refunded_amount: string;
  refund_reason?: string;
  net_amount: string;
  receipt_url?: string;
  failure_message?: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentSummary {
  deposit_paid: string; // guarantee portion only (applied toward maid cost)
  deposit_total_paid: string; // full first payment including 65 AED platform fee
  platform_fee_paid: string; // 65 AED platform fee — already paid at first payment
  deposit_payment_id: number | null;
  maid_cost: string;
  office_fee: string;
  trial_period_fee: string;
  guarantee_amount: string;
  delivery_fee: string;
  visa_processing_fee: string;
  visa_price: string; // Visa price for ABROAD maids
  subtotal: string;
  vat_rate: string;
  vat_amount: string;
  total_amount: string;
  remaining_amount: string;
}

export interface RefundRequest {
  id: number;
  payment: number;
  booking: number;
  refund_type: "FULL_RETURN" | "RETURN_WITH_REPLACEMENT" | "PARTIAL_REFUND";
  refund_type_display: string;
  status: "PENDING" | "APPROVED" | "PROCESSING" | "COMPLETED" | "REJECTED";
  status_display: string;
  refund_method: "BANK_TRANSFER" | "OFFICE_PICKUP" | "STRIPE_REFUND";
  original_amount: string;
  trial_days_used: number;
  daily_trial_fee: string;
  trial_deduction: string;
  refund_amount: string;
  reason: string;
  processing_days: number;
  processed_at?: string;
  created_at: string;
}

export interface CreateTrialDepositResponse {
  checkout_url: string;
  payment_id: number;
  amount: string;
  message: string;
}

export interface CreateCompletionPaymentResponse {
  checkout_url: string;
  payment_id: number;
  amount: string;
  breakdown: {
    remaining_maid_cost: string;
    delivery_fee: string;
    visa_processing_fee: string;
    vat_amount: string;
    total: string;
  };
}

export interface CreateRefundRequestData {
  booking_id: number;
  refund_type: "FULL_RETURN" | "RETURN_WITH_REPLACEMENT" | "PARTIAL_REFUND";
  reason: string;
  refund_method?: "BANK_TRANSFER" | "OFFICE_PICKUP" | "STRIPE_REFUND";
  bank_account_name?: string;
  bank_account_number?: string;
  bank_name?: string;
}

/**
 * Stripe Account Management (for Offices)
 */
export async function initiateStripeOnboarding(
  returnUrl?: string,
  refreshUrl?: string
): Promise<{ onboarding_url: string; account_id: string; message: string }> {
  return api.request("/stripe-accounts/onboard/", {
    method: "POST",
    body: JSON.stringify({
      return_url: returnUrl,
      refresh_url: refreshUrl,
    }),
  });
}

export async function getStripeAccountStatus(): Promise<{
  account?: StripeAccount;
  has_account?: boolean;
  requirements?: any;
  message?: string;
}> {
  return api.request("/stripe-accounts/status/");
}

/**
 * Payment Operations (for Sponsors)
 */
export async function createTrialDeposit(
  bookingId: number
): Promise<CreateTrialDepositResponse> {
  return api.request("/payments/create_trial_deposit/", {
    method: "POST",
    body: JSON.stringify({ booking_id: bookingId }),
  });
}

export async function getPaymentSummary(
  bookingId: number
): Promise<PaymentSummary> {
  return api.request(`/payments/summary/?booking_id=${bookingId}`);
}

export async function createCompletionPayment(data: {
  booking_id: number;
  include_delivery?: boolean;
  delivery_address?: {
    emirate: string;
    area: string;
    phone: string;
  };
  include_visa_processing?: boolean;
  accept_terms: boolean;
}): Promise<CreateCompletionPaymentResponse> {
  return api.request("/payments/create_completion_payment/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getBookingPayments(
  bookingId: number
): Promise<Payment[]> {
  return api.request(`/payments/booking_payments/?booking_id=${bookingId}`);
}

export async function getPaymentHistory(): Promise<Payment[]> {
  return api.request("/payments/");
}

/**
 * Refund Operations
 */
export async function createRefundRequest(
  data: CreateRefundRequestData
): Promise<{
  refund_request: RefundRequest;
  message: string;
  breakdown: {
    original_amount: string;
    trial_days_used: number;
    daily_fee: string;
    trial_deduction: string;
    platform_fee: string;
    refund_amount: string;
  };
}> {
  return api.request("/refunds/create_request/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getRefundRequests(): Promise<RefundRequest[]> {
  return api.request("/refunds/");
}

/**
 * Helper Functions
 */
export function getPaymentStatusColor(
  status: Payment["status"]
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "SUCCEEDED":
      return "default";
    case "PENDING":
    case "PROCESSING":
      return "secondary";
    case "FAILED":
    case "CANCELLED":
      return "destructive";
    case "PARTIALLY_REFUNDED":
    case "FULLY_REFUNDED":
      return "outline";
    default:
      return "secondary";
  }
}

export function getPaymentStatusLabel(status: Payment["status"]): string {
  const labels: Record<Payment["status"], string> = {
    PENDING: "بانتظار الدفع",
    PROCESSING: "قيد المعالجة",
    SUCCEEDED: "مدفوع",
    FAILED: "فشل الدفع",
    PARTIALLY_REFUNDED: "مسترد جزئياً",
    FULLY_REFUNDED: "مسترد كلياً",
    CANCELLED: "ملغي",
  };
  return labels[status] || status;
}

export function getPaymentTypeLabel(type: Payment["payment_type"]): string {
  const labels: Record<Payment["payment_type"], string> = {
    TRIAL_DEPOSIT: "الدفعة المقدمة",
    COMPLETION: "استكمال الدفع",
    ADDITIONAL_SERVICES: "خدمات إضافية",
  };
  return labels[type] || type;
}
