"use client";

import React, { useState } from "react";
import Image from "next/image";
import { X, Copy, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

interface Worker {
  id: string;
  name: string;
  age: number;
  gender: string;
  experienceType: string;
  skills: string[];
  profilePicture: string;
  reasonsForTransfer: string;
  listingDurationDays: number;
  displayDate: Date;
  expiryDate: Date;
  contactNumber: string;
}

interface WorkerDetailsModalProps {
  worker: Worker | null;
  isOpen: boolean;
  onClose: () => void;
}

export function WorkerDetailsModal({
  worker,
  isOpen,
  onClose,
}: WorkerDetailsModalProps) {
  const t = useTranslations("Dashboard.KafalaTransfer");
  const [copied, setCopied] = useState(false);

  if (!worker) return null;

  const calculateRemainingDays = () => {
    const now = new Date();
    const expiry = new Date(worker.expiryDate);
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
        dir="auto"
      >
        <DialogHeader>
          <DialogTitle>{t("workerDetails.title")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Profile Image */}
          <div className="flex justify-center">
            <div className="relative w-40 h-40 rounded-xl overflow-hidden border border-border">
              <Image
                src={
                  worker.profilePicture ||
                  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop"
                }
                alt={worker.name}
                fill
                className="object-cover"
              />
            </div>
          </div>

          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">
                {t("addForm.fields.name")}
              </p>
              <p className="font-semibold text-lg text-foreground">
                {worker.name}
              </p>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">
                {t("addForm.fields.age")}
              </p>
              <p className="font-semibold text-lg text-foreground">
                {worker.age} {t("workerCard.years")}
              </p>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">
                {t("addForm.fields.gender")}
              </p>
              <p className="font-semibold text-lg text-foreground">
                {worker.gender}
              </p>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">
                {t("addForm.fields.profession")}
              </p>
              <p className="font-semibold text-lg text-foreground">
                {worker.experienceType}
              </p>
            </div>
          </div>

          {/* Skills */}
          <div className="bg-muted p-4 rounded-lg">
            <p className="text-sm text-muted-foreground mb-3">
              {t("workerCard.skills").replace(":", "")}
            </p>
            <div className="flex flex-wrap gap-2">
              {worker.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Transfer Information */}
          <div className="space-y-3">
            <h3 className="font-semibold text-foreground">
              {t("workerDetails.transferInfo")}
            </h3>
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">
                {t("addForm.fields.reasons")}
              </p>
              <p className="text-foreground leading-relaxed">
                {worker.reasonsForTransfer}
              </p>
            </div>
          </div>

          {/* Display Information */}
          <div className="space-y-3">
            <h3 className="font-semibold text-foreground">
              {t("workerDetails.displayInfo")}
            </h3>
            <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4 rounded-lg">
              <p className="text-sm text-blue-600 dark:text-blue-400 mb-1 rtl:text-right ltr:text-left">
                {t("workerDetails.timeLeft")}
              </p>
              <p className="font-bold text-2xl text-blue-700 dark:text-blue-300 rtl:text-right ltr:text-left">
                {calculateRemainingDays()} {t("workerDetails.day")}
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 rtl:text-right ltr:text-left">
                {t("workerDetails.untilEnd")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">
                {t("addForm.fields.startDate")}
              </p>
              <p className="font-semibold text-foreground">
                {new Date(worker.displayDate).toLocaleDateString()}
              </p>
            </div>
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">
                {t("workerDetails.endDate")}
              </p>
              <p className="font-semibold text-foreground">
                {new Date(worker.expiryDate).toLocaleDateString()}
              </p>
            </div>
            <div className="bg-muted p-4 rounded-lg col-span-2">
              <p className="text-sm text-muted-foreground mb-1">
                {t("addForm.fields.contactNumber")}
              </p>
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-lg text-foreground text-left rtl:text-right flex-1">
                  {worker.contactNumber}
                </p>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    navigator.clipboard.writeText(worker.contactNumber);
                    setCopied(true);
                    toast.success(t("workerDetails.copySuccess"));
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="h-9 w-9 hover:bg-background/50"
                  title={t("workerDetails.copyNumber")}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="w-full px-4 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            {t("workerDetails.close")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
