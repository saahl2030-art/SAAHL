import { useState, useEffect } from "react";
import Link from "next/link";
import { Users2, Home, User, LogOut, Menu, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { authHelpers } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";

export function FloatingNavbar() {
  const t = useTranslations("Dashboard.KafalaTransfer");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const handleScroll = () => {
      if (typeof window !== "undefined") {
        setIsScrolled(window.scrollY > 20);
      }
    };

    setIsLoggedIn(authHelpers.isAuthenticated());

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    authHelpers.clearAuth();
    setIsLoggedIn(false);
    router.refresh();
  };

  const navItems = [
    { label: t("navbar.home"), icon: Home, href: "/" },
    {
      label: t("navbar.account"),
      icon: User,
      href: "/dashboard/sponsor",
      protected: true,
    },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 p-4 print:hidden">
      <nav
        className={cn(
          "mx-auto flex h-16 max-w-7xl items-center justify-between rounded-2xl border px-4 transition-all duration-300 sm:px-6",
          isScrolled
            ? "border-border/50 bg-background/80 shadow-md backdrop-blur-xl"
            : "border-transparent bg-transparent shadow-none"
        )}
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 text-primary transition-opacity hover:opacity-80"
        >
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Users2 className="size-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">
            {t("navbar.brand")}
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-6 md:flex">
          <div className="flex items-center gap-1">
            {navItems.map(
              (item) =>
                (!item.protected || isLoggedIn) && (
                  <Link key={item.label} href={item.href}>
                    <Button
                      variant="ghost"
                      className="gap-2 text-muted-foreground hover:text-foreground"
                    >
                      <item.icon className="size-4" />
                      <span>{item.label}</span>
                    </Button>
                  </Link>
                )
            )}
          </div>

          <div className="h-6 w-px bg-border/50" />

          <LanguageSwitcher />

          {isLoggedIn ? (
            <Button
              onClick={handleLogout}
              variant="ghost"
              className="gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="size-4 rtl:rotate-180" />
              <span>{t("navbar.logout")}</span>
            </Button>
          ) : (
            <Link href="/auth/login">
              <Button variant="default" className="gap-2">
                <LogIn className="size-4 rtl:rotate-180" />
                <span>{t("navbar.login")}</span>
              </Button>
            </Link>
          )}
        </div>

        {/* Mobile Navigation */}
        <div className="flex md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9">
                <Menu className="size-5" />
                <span className="sr-only">{t("navbar.menu")}</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[80vw] sm:w-[350px]">
              <SheetHeader className="mb-6 text-right sm:text-left rtl:text-right">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Users2 className="size-4" />
                  </div>
                  <LanguageSwitcher />
                </div>
                <SheetTitle className="flex items-center justify-start gap-2 rtl:justify-end">
                  {t("navbar.kafala")}
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-2">
                {navItems.map(
                  (item) =>
                    (!item.protected || isLoggedIn) && (
                      <Link key={item.label} href={item.href}>
                        <Button
                          variant="ghost"
                          className="w-full justify-start gap-4 text-muted-foreground"
                        >
                          <item.icon className="size-5" />
                          {item.label}
                        </Button>
                      </Link>
                    )
                )}

                <div className="my-2 h-px bg-border/50" />

                {isLoggedIn ? (
                  <Button
                    onClick={handleLogout}
                    variant="ghost"
                    className="justify-start gap-4 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <LogOut className="size-5 rtl:rotate-180" />
                    {t("navbar.logout")}
                  </Button>
                ) : (
                  <Link href="/auth/login">
                    <Button
                      variant="default"
                      className="w-full justify-start gap-4"
                    >
                      <LogIn className="size-5 rtl:rotate-180" />
                      {t("navbar.login")}
                    </Button>
                  </Link>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
