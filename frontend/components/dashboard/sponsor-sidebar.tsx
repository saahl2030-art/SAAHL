"use client";

import * as React from "react";
import { Link, useRouter, usePathname } from "@/i18n/navigation";
import {
  LayoutDashboard,
  Search,
  User,
  MessageSquare,
  Calendar,
  Globe,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { NavUser } from "./nav-user";
import { api, authHelpers } from "@/lib/api";
import { getBookings } from "@/lib/api/bookings";

export function SponsorSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const locale = useLocale();
  const t = useTranslations("Dashboard.Sidebar");
  const navigation = [
    {
      label: t("dashboard"),
      href: "/dashboard/sponsor",
      icon: LayoutDashboard,
    },
    {
      label: t("bookings"),
      href: "/dashboard/sponsor/bookings",
      icon: Calendar,
    },
    {
      label: t("profile"),
      href: "/dashboard/sponsor/profile",
      icon: User,
    },
    {
      label: t("messages"),
      href: "/dashboard/messages",
      icon: MessageSquare,
    },
  ];

  const pathname = usePathname();
  const { open, setOpenMobile } = useSidebar();
  const [user, setUser] = React.useState({
    name: t("sponsorLabel"),
    email: "--",
    avatar: "/avatars/user-avatars.png",
  });
  const [bookingsCount, setBookingsCount] = React.useState(0);

  React.useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch User
        const cachedUser = authHelpers.getUser();
        if (cachedUser) {
          setUser({
            name: `${cachedUser.first_name}`.trim() || cachedUser.username,
            email: cachedUser.email,
            avatar:
              cachedUser.sponsor_profile?.profile_picture ||
              "/avatars/user-avatars.png",
          });
        }

        const currentUser = await api.getProfile();
        // Update local storage with fresh data
        authHelpers.saveAuth(authHelpers.getToken() || "", currentUser);

        setUser({
          name: `${currentUser.first_name}`.trim() || currentUser.username,
          email: currentUser.email,
          avatar:
            currentUser.sponsor_profile?.profile_picture ||
            "/avatars/user-avatars.png",
        });

        // Fetch Bookings Count
        const bookings = await getBookings();
        setBookingsCount(
          bookings.filter(
            (b) => b.status === "RESERVED" || b.status === "CONFIRMED_TRIAL"
          ).length
        ); // Or just bookings.length if we want all. Let's show active/reserved ones as badge is usually for "action needed" or "active items". User request "number of bookings" usually implies all active or just the count. The previous hardcoded one was 3. Let's assume all for now or check if there's a specific requirement. The mock had status 'trial', 'active', 'completed'. Maybe all is safer.
        // Actually showing all bookings in the badge might be overwhelming if history grows.
        // Usually badges indicate unread or active.
        // Let's stick to bookings.length for "number of bookings" as per request.
        setBookingsCount(bookings.length);
      } catch (error) {
        console.error("Failed to fetch data", error);
      }
    };

    fetchData();
  }, []);

  // Close sidebar on mobile when pathname changes
  React.useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  return (
    <Sidebar
      variant="floating"
      side={locale === "ar" ? "right" : "left"}
      {...props}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center justify-between p-2">
            <SidebarMenuButton size="lg" asChild className="flex-1">
              <a href="/dashboard/sponsor">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <span className="text-lg font-bold">{t("logoText")}</span>
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">{t("sahel")}</span>
                  <span className="text-xs">{t("sponsorLabel")}</span>
                </div>
              </a>
            </SidebarMenuButton>
            <LanguageSwitcher />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu className="gap-2">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              const badge =
                item.href === "/dashboard/sponsor/bookings"
                  ? bookingsCount
                  : undefined;

              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={isActive}>
                    <Link href={item.href} className="font-medium">
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {badge !== undefined && badge > 0 && (
                    <SidebarMenuBadge className="right-auto left-2 bg-primary text-white! hover:bg-primary">
                      {badge}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
