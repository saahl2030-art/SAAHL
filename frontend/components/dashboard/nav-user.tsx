"use client";

import { useState } from "react";
import {
  Bell,
  ChevronsUpDown,
  CreditCard,
  Loader2,
  LogOut,
  Sparkles,
  Globe,
} from "lucide-react";
import { Link, useRouter, usePathname } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { api, authHelpers } from "@/lib/api";
import { toast } from "sonner";
import { FeedbackModal } from "./feedback-modal";

export function NavUser({
  user,
}: {
  user: {
    name: string;
    email: string;
    avatar: string;
    role?: string;
  };
}) {
  const { isMobile } = useSidebar();
  const router = useRouter();
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("Dashboard.Sidebar");
  const [billingLoading, setBillingLoading] = useState(false);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (error) {
      console.error("Logout failed", error);
    } finally {
      authHelpers.clearAuth();
      router.push("/auth/login");
    }
  };

  const handleBilling = async () => {
    // Only offices have billing portal
    const currentUser = authHelpers.getUser();
    if (currentUser?.role !== "OFFICE") {
      toast.info(t("billingOnlyOffices"));
      return;
    }

    setBillingLoading(true);
    try {
      const result = await api.getSubscriptionBillingPortal();
      window.location.href = result.portal_url;
    } catch (error) {
      console.error("Failed to open billing portal:", error);
      toast.error(t("billingError"));
      setBillingLoading(false);
    }
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <FeedbackModal>
          <SidebarMenuButton className="font-medium cursor-pointer">
            <Sparkles className="w-5 h-5" />
            <span>{t("sendFeedback")}</span>
          </SidebarMenuButton>
        </FeedbackModal>
      </SidebarMenuItem>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback className="rounded-lg">CN</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-xs">{user.email}</span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="rounded-lg">CN</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{user.name}</span>
                  <span className="truncate text-xs">{user.email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={handleBilling}
                disabled={billingLoading}
                className="group cursor-pointer"
              >
                {billingLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CreditCard className="group-hover:text-white" />
                )}
                {t("billing")}
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="group">
                <Link href="/dashboard/notifications">
                  <Bell className="group-hover:text-white" />
                  {t("notifications")}
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="group">
              <LogOut className="group-hover:text-white" />
              {t("logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
