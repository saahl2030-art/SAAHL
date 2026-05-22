"use client";

import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { startConversationWith } from "@/lib/messaging";
import { useState } from "react";

interface MessageButtonProps {
  userId: number;
  displayName?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  showIcon?: boolean;
  children?: React.ReactNode;
}

/**
 * Reusable Message Button component
 * Use this to add "Send Message" functionality anywhere in your app
 *
 * @example
 * // On an office profile page
 * <MessageButton
 *   userId={office.user.id}
 *   displayName={office.office_name}
 * >
 *   Message Office
 * </MessageButton>
 *
 * @example
 * // Icon-only button
 * <MessageButton
 *   userId={maid.office.user.id}
 *   variant="ghost"
 *   size="icon"
 *   showIcon
 * />
 */
export function MessageButton({
  userId,
  displayName,
  variant = "default",
  size = "default",
  className = "",
  showIcon = true,
  children = "Send Message",
}: MessageButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  console.log(userId, displayName);
  const handleClick = async () => {
    setLoading(true);
    const success = await startConversationWith(userId, router);
    if (!success) {
      // Could add toast notification here
      alert(
        `Failed to start conversation${
          displayName ? ` with ${displayName}` : ""
        }`
      );
    }
    setLoading(false);
  };

  return (
    <Button
      onClick={handleClick}
      disabled={loading}
      variant={variant}
      size={size}
      className={className}
    >
      {showIcon && size !== "icon" && (
        <MessageCircle className="w-4 h-4 mr-2" />
      )}
      {size === "icon" ? <MessageCircle className="w-6 h-6" /> : children}
    </Button>
  );
}
