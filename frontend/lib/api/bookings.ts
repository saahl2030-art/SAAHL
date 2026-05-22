import { api, PagedResponse } from "@/lib/api";
import { MaidListItem } from "./maids";

export interface Booking {
  id: number;
  sponsor: number;
  sponsor_name: string;
  maid: number;
  maid_details: MaidListItem;
  status:
    | "RESERVED"
    | "CONFIRMED_TRIAL"
    | "PROCESSED_FOR_VISA"
    | "COMPLETED"
    | "CANCELLED"
    | "RETURNED"
    | "REPLACED"
    | "EXPIRED";
  payment_status?:
    | "PENDING"
    | "PROCESSING"
    | "PARTIALLY_PAID"
    | "FULLY_PAID"
    | "REFUNDED";
  booking_date: string;
  reservation_expiry?: string;
  trial_start_date?: string;
  trial_end_date?: string;
  delivery_method?: "PICKUP" | "DELIVERY";
  delivery_address?: any;
  delivery_fee: string;
  initial_payment_amount: string;
  final_payment_amount: string;
  total_amount: string;
  created_at: string;
  has_review?: boolean;
  visa_processing_requested?: boolean;
  refund_amount?: string;
  notes?: string;
  is_extended?: boolean;
  updated_at: string;
}

export async function returnBooking(
  bookingId: number,
  data: {
    return_method: "CASH" | "BANK";
    bank_name?: string;
    account_holder_name?: string;
    iban?: string;
  }
): Promise<Booking> {
  return api.request<Booking>(`/bookings/${bookingId}/return_booking/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function replaceBooking(bookingId: number): Promise<Booking> {
  return api.request<Booking>(`/bookings/${bookingId}/replace_booking/`, {
    method: "POST",
  });
}

export async function requestCompletion(
  bookingId: number,
  visaProcessing: boolean
): Promise<Booking> {
  return api.request<Booking>(`/bookings/${bookingId}/request_completion/`, {
    method: "POST",
    body: JSON.stringify({ visa_processing_requested: visaProcessing }),
  });
}

export async function getRefundCalculation(
  bookingId: number
): Promise<{ refund_amount: number }> {
  return api.request<{ refund_amount: number }>(
    `/bookings/${bookingId}/refund_calculation/`,
    {
      method: "POST",
    }
  );
}

export interface ReviewData {
  rating: number;
  comment: string;
}

export async function createReservation(maidId: number): Promise<Booking> {
  return api.request<Booking>("/bookings/", {
    method: "POST",
    body: JSON.stringify({ maid: maidId }),
  });
}

export async function getBookings(): Promise<Booking[]> {
  const result = await api.request<Booking[]>("/bookings/");
  return result;
}

export async function cancelBooking(bookingId: number): Promise<Booking> {
  return api.request<Booking>(`/bookings/${bookingId}/cancel/`, {
    method: "POST",
  });
}

export async function deleteBooking(bookingId: number): Promise<void> {
  return api.request<void>(`/bookings/${bookingId}/`, {
    method: "DELETE",
  });
}

export async function extendBooking(bookingId: number): Promise<Booking> {
  return api.request<Booking>(`/bookings/${bookingId}/extend_reservation/`, {
    method: "POST",
  });
}

export async function confirmTrial(
  bookingId: number,
  data: {
    delivery_method: string;
    delivery_address?: any;
  }
): Promise<Booking> {
  return api.request<Booking>(`/bookings/${bookingId}/confirm_trial/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function completeBooking(bookingId: number): Promise<Booking> {
  return api.request<Booking>(`/bookings/${bookingId}/complete/`, {
    method: "POST",
  });
}

export async function submitReview(
  bookingId: number,
  data: ReviewData
): Promise<any> {
  return api.request(`/bookings/${bookingId}/submit_review/`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getBookingStatistics(): Promise<Record<string, number>> {
  return api.request<Record<string, number>>("/bookings/statistics/");
}
