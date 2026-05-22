"use client";

import { Badge } from "@/components/ui/badge";
import {
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Payment, getPaymentStatusLabel } from "@/lib/api/payments";

interface PaymentStatusBadgeProps {
  status: Payment["status"];
  showIcon?: boolean;
  className?: string;
}

export function PaymentStatusBadge({
  status,
  showIcon = true,
  className = "",
}: PaymentStatusBadgeProps) {
  const getVariant = ():
    | "default"
    | "secondary"
    | "destructive"
    | "outline" => {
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
  };

  const getIcon = () => {
    switch (status) {
      case "SUCCEEDED":
        return <CheckCircle className="w-3 h-3" />;
      case "PENDING":
        return <Clock className="w-3 h-3" />;
      case "PROCESSING":
        return <Loader2 className="w-3 h-3 animate-spin" />;
      case "FAILED":
        return <XCircle className="w-3 h-3" />;
      case "CANCELLED":
        return <XCircle className="w-3 h-3" />;
      case "PARTIALLY_REFUNDED":
      case "FULLY_REFUNDED":
        return <RefreshCw className="w-3 h-3" />;
      default:
        return <AlertCircle className="w-3 h-3" />;
    }
  };

  const getColorClass = (): string => {
    switch (status) {
      case "SUCCEEDED":
        return "bg-green-100 text-green-800 border-green-200";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "PROCESSING":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "FAILED":
        return "bg-red-100 text-red-800 border-red-200";
      case "CANCELLED":
        return "bg-gray-100 text-gray-800 border-gray-200";
      case "PARTIALLY_REFUNDED":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "FULLY_REFUNDED":
        return "bg-purple-100 text-purple-800 border-purple-200";
      default:
        return "";
    }
  };

  return (
    <Badge variant={getVariant()} className={`${getColorClass()} ${className}`}>
      {showIcon && <span className="ml-1">{getIcon()}</span>}
      {getPaymentStatusLabel(status)}
    </Badge>
  );
}
