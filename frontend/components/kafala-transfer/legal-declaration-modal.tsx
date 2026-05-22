"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

import { useTranslations } from "next-intl";

interface KafalaLegalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAgree: () => void;
}

export function KafalaLegalModal({
  open,
  onOpenChange,
  onAgree,
}: KafalaLegalModalProps) {
  const t = useTranslations("Dashboard.KafalaTransfer");

  const handleConfirm = () => {
    onAgree();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl overflow-y-auto max-h-[80vh] flex flex-col"
        dir="rtl"
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-right sm:text-left rtl:text-right rtl:sm:text-right">
            {t("legalModal.title")}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 p-4 bg-muted/20 rounded-lg text-right sm:text-left rtl:text-right rtl:sm:text-right space-y-4 leading-relaxed">
          <p>{t("legalModal.p1")}</p>
          <p>{t("legalModal.p2")}</p>
        </div>

        <DialogFooter className="mt-4">
          <Button onClick={handleConfirm} className="w-full sm:w-auto">
            {t("legalModal.agree")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
