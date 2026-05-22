import { LayoutDashboard, Calendar, User, MessageSquare } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { authHelpers } from "@/lib/api";
import { useTranslations } from "next-intl";

const BottomNav = () => {
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<string | null>(null);
  const t = useTranslations("Landing.bottomNav");

  useEffect(() => {
    // Check role from authHelpers (localStorage)
    const role = authHelpers.getUserRole();
    setUserRole(role);
  }, []);

  const role = userRole?.toLowerCase() === "office" ? "office" : "sponsor";

  const navItems = [
    {
      label: t("dashboard"),
      href: `/dashboard/${role}`,
      icon: LayoutDashboard,
    },
    {
      label: t("bookings"),
      href: `/dashboard/${role}/bookings`,
      icon: Calendar,
    },
    {
      label: t("messages"),
      href: "/dashboard/messages",
      icon: MessageSquare,
    },
    {
      label: t("profile"),
      href: `/dashboard/${role}/profile`,
      icon: User,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden safe-bottom">
      <div className="glass-card mx-2 mb-2 px-2 py-1 rounded-2xl">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-300 ${
                  isActive
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-1">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
