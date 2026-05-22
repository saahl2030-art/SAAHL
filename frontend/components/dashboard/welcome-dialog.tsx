"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";

export function WelcomeDialog() {
  const t = useTranslations("Dashboard.components.WelcomeDialog");
  const [isOpen, setIsOpen] = useState(false);

  // Determine if the welcome dialog has already been seen
  const hasSeenWelcome = React.useMemo(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("hasSeenWelcome") === "true";
  }, []);

  // If already seen, render nothing
  if (hasSeenWelcome) {
    return null;
  }

  useEffect(() => {
    // Show dialog after a short delay for better UX
    const timer = setTimeout(() => setIsOpen(true), 500);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("hasSeenWelcome", "true");
      }
      setIsOpen(false);
    } catch (error) {
    } finally {
      if (typeof window !== "undefined") {
        window.location.reload();
      }
    }
    // Mark as seen so it won't show again
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        // Only allow closing via the button, not by clicking outside or ESC
        if (!open) handleClose();
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        showCloseButton={false}
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-primary" />
            </div>
          </div>
          <DialogTitle className="text-center text-2xl">
            {t("title")}
          </DialogTitle>
          <DialogDescription
            asChild
            className="text-center text-base pt-4 space-y-3"
          >
            <div>
              <div className="font-medium text-foreground">{t("desc1")}</div>
              <div className="text-muted-foreground">{t("desc2")}</div>
            </div>
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-center pt-4">
          <Button onClick={handleClose} className="w-full sm:w-auto px-8">
            {t("startNow")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
