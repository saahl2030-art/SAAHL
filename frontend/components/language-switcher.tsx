"use client";

import { useLocale } from "next-intl";
import { useRouter, usePathname } from "@/i18n/navigation";
import { Globe } from "lucide-react";
import { api, authHelpers } from "@/lib/api";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Button } from "@/components/ui/button";

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const switchLocale = async (newLocale: string) => {
    // Standard next-intl locale switch
    router.replace(pathname, { locale: newLocale });

    // Sync with backend if user is logged in
    if (authHelpers.isAuthenticated()) {
      try {
        await api.updateProfile({ preferred_language: newLocale });
        // Update local user data to keep it consistent without a full page reload or re-fetch
        const user = authHelpers.getUser();
        if (user) {
          user.preferred_language = newLocale;
          localStorage.setItem("user", JSON.stringify(user));
        }
      } catch (error) {
        console.error("Failed to sync language preference:", error);
      }
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Globe className="h-4 w-4" />
          <span>
            {locale === "ar" ? "العربية" : locale === "ur" ? "اردو" : "English"}
          </span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => switchLocale("en")}>
          English
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => switchLocale("ar")}>
          العربية
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => switchLocale("ur")}>
          اردو
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
