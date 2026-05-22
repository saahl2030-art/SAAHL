"use client";

import * as React from "react";
import { Link, useRouter, usePathname } from "@/i18n/navigation";
import {
  LayoutDashboard,
  Users,
  Calendar,
  User,
  MessageSquare,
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
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { NavUser } from "./nav-user";
import { api, authHelpers } from "@/lib/api";

export function DashboardSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const locale = useLocale();
  const t = useTranslations("Dashboard.Sidebar");
  const navigation = [
    {
      label: t("dashboard"),
      href: "/dashboard/office",
      icon: LayoutDashboard,
    },
    {
      label: t("bookings"),
      href: "/dashboard/office/bookings",
      icon: Calendar,
    },
    {
      label: t("profile"),
      href: "/dashboard/office/profile",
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
    name: t("officeLabel"),
    email: "--",
    avatar: "/avatars/user-avatars.png",
  });

  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const cachedUser = authHelpers.getUser();
        if (cachedUser) {
          setUser({
            name: `${cachedUser.first_name}`.trim() || cachedUser.username,
            email: cachedUser.email,
            avatar:
              cachedUser.office_profile?.logo || "/avatars/user-avatars.png",
          });
        }

        const currentUser = await api.getProfile();
        setUser({
          name: `${currentUser.first_name}`.trim() || currentUser.username,
          email: currentUser.email,
          avatar:
            currentUser.office_profile?.logo || "/avatars/user-avatars.png",
        });
      } catch (error) {
        console.error("Failed to fetch user profile", error);
      }
    };

    fetchUser();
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
              <a href="/dashboard/office">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <span className="text-lg font-bold">{t("logoText")}</span>
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">{t("sahel")}</span>
                  <span className="text-xs">{t("officeLabel")}</span>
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
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={isActive}>
                    <Link href={item.href} className="font-medium">
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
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
