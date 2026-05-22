import { MapPin, Phone, Mail, Globe } from "lucide-react";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";

import { Link } from "@/i18n/navigation";

const Footer = () => {
  const t = useTranslations("common");
  return (
    <footer className="py-12 px-4 border-t border-border mb-20 md:mb-0">
      <div className="container max-w-5xl mx-auto">
        {/* Bottom Bar */}
        <div className="pt-8 border-border flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <p className="text-sm text-muted-foreground">
              © 2026 {t("title")}. {t("rights")}
            </p>
            <Link
              href="/terms-and-conditions"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              {t("terms")}
            </Link>
          </div>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
