import { Menu, X, Globe } from "lucide-react";
import { useState } from "react";
import { Link, useRouter, usePathname } from "@/i18n/navigation";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const router = useRouter();
  const t = useTranslations("Landing.header");

  return (
    <header className="fixed top-0 left-0 right-0 z-50 safe-top">
      <div className="glass-card mx-4 mt-4 px-4 py-3 md:mx-6 md:px-6">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 md:w-12 md:h-12 overflow-hidden rounded-xl">
              <Image
                src="/logo.png"
                alt="Sahel Logo"
                fill
                className="object-cover"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-lg md:text-xl font-bold text-foreground font-arabic">
                ساهِل
              </span>
              <span className="text-xs text-muted-foreground hidden sm:block">
                Sahel
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link
              href="/dashboard/kafala-transfer"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              {t("nav.kafala")}
            </Link>
            <Link
              href="#how-it-works"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              {t("nav.howItWorks")}
            </Link>
            <Link
              href="#features"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              {t("nav.features")}
            </Link>
            <Link
              href="#user-type"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              {t("nav.startNow")}
            </Link>
            <LanguageSwitcher />
          </nav>

          {/* CTA Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={() => router.push("/auth/login")}
              className="px-4 py-2 text-sm font-medium text-foreground hover:text-primary transition-colors"
            >
              {t("auth.login")}
            </button>
            <button
              onClick={() => router.push("/auth")}
              className="btn-hero !px-5 !py-2.5 text-sm"
            >
              {t("auth.startNow")}
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden p-2 text-foreground"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden mt-4 pt-4 border-t border-border animate-fade-in">
            <nav className="flex flex-col gap-3">
              <Link
                href="/dashboard/kafala-transfer"
                className="py-2 text-foreground font-medium"
              >
                {t("nav.kafala")}
              </Link>
              <Link
                href="#how-it-works"
                className="py-2 text-foreground font-medium"
              >
                {t("nav.howItWorks")}
              </Link>
              <Link
                href="#features"
                className="py-2 text-foreground font-medium"
              >
                {t("nav.features")}
              </Link>
              <Link
                href="#user-type"
                className="py-2 text-foreground font-medium"
              >
                {t("nav.startNow")}
              </Link>
              <div className="flex items-center gap-2">
                <LanguageSwitcher />
              </div>
              <div className="flex flex-col gap-2 pt-3 border-t border-border">
                <button
                  onClick={() => router.push("/auth/login")}
                  className="py-3 text-center font-medium text-foreground"
                >
                  {t("auth.login")}
                </button>
                <button
                  onClick={() => router.push("/auth")}
                  className="btn-hero text-center"
                >
                  {t("auth.startNow")}
                </button>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
