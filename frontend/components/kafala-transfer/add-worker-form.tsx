"use client";

import React from "react";

import { useState } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface AddWorkerFormProps {
  onSubmit: (worker: any) => void;
  onCancel: () => void;
  onDelete?: () => void;
  initialWorker?: any;
}

export function AddWorkerForm({
  onSubmit,
  onCancel,
  onDelete,
  initialWorker,
}: AddWorkerFormProps) {
  const t = useTranslations("Dashboard.KafalaTransfer");

  const [workers, setWorkers] = useState(
    initialWorker
      ? [
          {
            name: initialWorker.name,
            age: initialWorker.age.toString(),
            gender: initialWorker.gender,
            experienceType: initialWorker.experienceType,
            nationality: initialWorker.nationality || "",
            currentStatus: initialWorker.currentStatus || "",
            skills: initialWorker.skills.join(", "),
            profilePicture: initialWorker.profilePicture,
            profile_picture_file: null,
            reasonsForTransfer: initialWorker.reasonsForTransfer,
            listingDurationDays: initialWorker.listingDurationDays.toString(),
            displayDate:
              initialWorker.displayDate instanceof Date
                ? initialWorker.displayDate.toISOString().split("T")[0]
                : initialWorker.displayDate,
            contactNumber: initialWorker.contactNumber,
          },
        ]
      : [
          {
            name: "",
            age: "",
            gender: "",
            experienceType: "",
            nationality: "",
            currentStatus: "",
            skills: "",
            profilePicture: "",
            profile_picture_file: null,
            reasonsForTransfer: "",
            listingDurationDays: "",
            displayDate: "",
            contactNumber: "",
          },
        ]
  );

  const handleWorkerChange = (
    index: number,
    field: string,
    value: string | File
  ) => {
    setWorkers((prev) => {
      const newWorkers = [...prev];
      newWorkers[index] = { ...newWorkers[index], [field]: value };
      return newWorkers;
    });
  };

  const handleAddWorker = () => {
    setWorkers([
      ...workers,
      {
        name: "",
        age: "",
        gender: "",
        experienceType: "",
        nationality: "",
        currentStatus: "",
        skills: "",
        profilePicture: "",
        profile_picture_file: null,
        reasonsForTransfer: "",
        listingDurationDays: "",
        displayDate: "",
        contactNumber: "",
      },
    ]);
  };

  const handleRemoveWorker = (index: number) => {
    setWorkers(workers.filter((_, i) => i !== index));
  };

  const validatePhone = (phone: string) => {
    // Basic validation for UAE/Saudi formats: starts with 05, 5, +971, +966, etc. and followed by 8-9 digits
    const phoneRegex = /^(05|5|\+971|\+966|00971|00966)[0-9]{8}$/;
    return phoneRegex.test(phone.replace(/\s/g, ""));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Check if all required fields are filled
    const incompleteWorker = workers.find(
      (w) =>
        !w.name ||
        !w.age ||
        !w.gender ||
        !w.experienceType ||
        !w.nationality ||
        !w.currentStatus ||
        !w.skills ||
        (!w.profile_picture_file && !w.profilePicture) ||
        !w.reasonsForTransfer ||
        !w.listingDurationDays ||
        !w.displayDate ||
        !w.contactNumber
    );

    if (incompleteWorker) {
      toast.error(t("addForm.errors.fillRequired"));
      return;
    }

    const invalidWorker = workers.find((w) => !validatePhone(w.contactNumber));
    if (invalidWorker) {
      toast.error(t("addForm.errors.validPhone"));
      return;
    }

    workers.forEach((worker) => {
      if (worker.name) {
        onSubmit({
          ...worker,
          age: parseInt(worker.age),
          listingDurationDays: parseInt(worker.listingDurationDays),
          skills: worker.skills
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean),
          displayDate: new Date(worker.displayDate),
        });
      }
    });
  };

  const PACKAGES = [
    {
      days: 1,
      price: 30,
      label: t("addForm.packages.1day"),
      priceLabel: `30 ${t("addForm.currency")}`,
    },
    {
      days: 3,
      price: 70,
      label: t("addForm.packages.3day"),
      priceLabel: `70 ${t("addForm.currency")}`,
    },
    {
      days: 7,
      price: 140,
      label: t("addForm.packages.7day"),
      priceLabel: `140 ${t("addForm.currency")}`,
    },
  ];

  const calculateTotalPrice = () => {
    return workers.reduce((total, worker) => {
      const pkg = PACKAGES.find(
        (p) => p.days.toString() === worker.listingDurationDays
      );
      return total + (pkg ? pkg.price : 0);
    }, 0);
  };

  const totalPrice = calculateTotalPrice();

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-foreground">
          {initialWorker ? t("addForm.editTitle") : t("addForm.addTitle")}
        </h2>
      </div>

      {workers.map((worker, index) => (
        <div
          key={index}
          className="p-6 border border-border rounded-lg bg-card space-y-4"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground">
              {t("addForm.worker")} {index + 1}
            </h3>
            {workers.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveWorker(index)}
                className="text-destructive hover:bg-destructive/10 px-3 py-1 rounded text-sm transition-colors"
              >
                {t("addForm.delete")}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>{t("addForm.fields.name")}</Label>
              <Input
                className="border border-gray-300 shadow-none rtl:text-right"
                value={worker.name}
                onChange={(e) =>
                  handleWorkerChange(index, "name", e.target.value)
                }
                placeholder={t("addForm.fields.namePlaceholder")}
                required
              />
            </div>

            <div>
              <Label>{t("addForm.fields.age")}</Label>
              <Input
                className="border border-gray-300 shadow-none rtl:text-right"
                type="number"
                value={worker.age}
                onChange={(e) =>
                  handleWorkerChange(index, "age", e.target.value)
                }
                placeholder={t("addForm.fields.agePlaceholder")}
                required
              />
            </div>

            <div>
              <Label>{t("addForm.fields.gender")}</Label>
              <Select
                value={worker.gender}
                onValueChange={(value) =>
                  handleWorkerChange(index, "gender", value)
                }
              >
                <SelectTrigger className="w-full border border-gray-300 shadow-none rtl:text-right">
                  <SelectValue
                    placeholder={t("addForm.fields.genderPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent className="w-full border border-gray-300 shadow-none">
                  <SelectItem value="ذكر">
                    {t("visitor.filters.male")}
                  </SelectItem>
                  <SelectItem value="أنثى">
                    {t("visitor.filters.female")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t("addForm.fields.profession")}</Label>
              <Input
                className="border border-gray-300 shadow-none rtl:text-right"
                value={worker.experienceType}
                onChange={(e) =>
                  handleWorkerChange(index, "experienceType", e.target.value)
                }
                placeholder={t("addForm.fields.professionPlaceholder")}
                required
              />
            </div>

            <div>
              <Label>{t("addForm.fields.nationality")}</Label>
              <Input
                className="border border-gray-300 shadow-none rtl:text-right"
                value={worker.nationality}
                onChange={(e) =>
                  handleWorkerChange(index, "nationality", e.target.value)
                }
                placeholder={t("addForm.fields.nationalityPlaceholder")}
                required
              />
            </div>

            <div>
              <Label>{t("addForm.fields.currentStatus")}</Label>
              <Select
                value={worker.currentStatus}
                onValueChange={(value) =>
                  handleWorkerChange(index, "currentStatus", value)
                }
              >
                <SelectTrigger className="w-full border border-gray-300 shadow-none rtl:text-right">
                  <SelectValue
                    placeholder={t("addForm.fields.currentStatusPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent className="border border-gray-300 shadow-none">
                  <SelectItem value="على كفالتي">
                    {t("addForm.fields.statusOptions.onMySponsorship")}
                  </SelectItem>
                  <SelectItem value="موقوفة عن العمل">
                    {t("addForm.fields.statusOptions.suspended")}
                  </SelectItem>
                  <SelectItem value="منتهية عقد">
                    {t("addForm.fields.statusOptions.contractExpired")}
                  </SelectItem>
                  <SelectItem value="جاهزة لنقل الكفالة">
                    {t("addForm.fields.statusOptions.readyForTransfer")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>{t("addForm.fields.skills")}</Label>
            <Input
              className="border border-gray-300 shadow-none rtl:text-right"
              value={worker.skills}
              onChange={(e) =>
                handleWorkerChange(index, "skills", e.target.value)
              }
              placeholder={t("addForm.fields.skillsPlaceholder")}
              required
            />
          </div>

          <div>
            <Label>{t("addForm.fields.profilePicture")}</Label>
            <div className="border-2 border-dashed border-border rounded-lg p-4 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
              <input
                type="file"
                accept="image/*"
                required={!worker.profilePicture}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    // Save file object for upload
                    handleWorkerChange(index, "profile_picture_file", file);

                    // Create preview URL
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      handleWorkerChange(
                        index,
                        "profilePicture",
                        reader.result as string
                      );
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              {worker.profilePicture ? (
                <div className="space-y-2">
                  <img
                    src={worker.profilePicture || "/placeholder.svg"}
                    alt="preview"
                    className="w-20 h-20 mx-auto rounded-lg object-cover"
                  />
                  <p className="text-sm text-muted-foreground">
                    {t("addForm.fields.clickToChange")}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    {t("addForm.fields.clickOrDrag")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    PNG, JPG, GIF (max. 5MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          <div>
            <Label>{t("addForm.fields.reasons")}</Label>
            <Textarea
              value={worker.reasonsForTransfer}
              onChange={(e) =>
                handleWorkerChange(index, "reasonsForTransfer", e.target.value)
              }
              placeholder={t("addForm.fields.reasonsPlaceholder")}
              required
            />
          </div>

          <div className="space-y-4">
            <div>
              <Label className={initialWorker ? "text-muted-foreground" : ""}>
                {t("addForm.fields.durationPackage")}
                {initialWorker && (
                  <span className="text-xs mx-2">
                    {t("addForm.fields.cannotEdit")}
                  </span>
                )}
              </Label>
              <Select
                value={worker.listingDurationDays}
                onValueChange={(value) =>
                  handleWorkerChange(index, "listingDurationDays", value)
                }
                disabled={!!initialWorker}
                required
              >
                <SelectTrigger
                  className={cn(
                    "w-full rtl:text-right",
                    initialWorker && "opacity-60 cursor-not-allowed"
                  )}
                >
                  <SelectValue
                    placeholder={t("addForm.fields.durationPlaceholder")}
                  />
                </SelectTrigger>
                <SelectContent>
                  {PACKAGES.map((pkg) => (
                    <SelectItem key={pkg.days} value={pkg.days.toString()}>
                      <div className="flex items-center justify-between w-full min-w-[200px] gap-4">
                        <span className="font-medium text-foreground">
                          {pkg.label}
                        </span>
                        <span className="text-primary font-bold text-xs bg-primary/10 px-2 py-0.5 rounded-full whitespace-nowrap">
                          {pkg.priceLabel}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className={initialWorker ? "text-muted-foreground" : ""}>
                  {t("addForm.fields.startDate")}
                  {initialWorker && (
                    <span className="text-xs mx-2">
                      {t("addForm.fields.cannotEdit")}
                    </span>
                  )}
                </Label>
                <Input
                  className={cn(
                    "border border-gray-300 shadow-none",
                    initialWorker && "opacity-60 cursor-not-allowed"
                  )}
                  type="date"
                  value={worker.displayDate}
                  onChange={(e) =>
                    handleWorkerChange(index, "displayDate", e.target.value)
                  }
                  required={!initialWorker}
                  disabled={!!initialWorker}
                />
              </div>

              <div>
                <Label
                  className={cn(
                    worker.contactNumber &&
                      !validatePhone(worker.contactNumber) &&
                      "text-destructive"
                  )}
                >
                  {t("addForm.fields.contactNumber")}
                </Label>
                <Input
                  value={worker.contactNumber}
                  onChange={(e) =>
                    handleWorkerChange(index, "contactNumber", e.target.value)
                  }
                  placeholder={t("addForm.fields.contactPlaceholder")}
                  required
                  className={cn(
                    worker.contactNumber &&
                      !validatePhone(worker.contactNumber) &&
                      "border-destructive focus-visible:ring-destructive",
                    "border border-gray-300 shadow-none rtl:text-right ltr:text-left direction-ltr"
                  )}
                  dir="ltr"
                />
                {worker.contactNumber &&
                  !validatePhone(worker.contactNumber) && (
                    <p className="mt-1 text-xs text-destructive">
                      {t("addForm.errors.validPhone")}
                    </p>
                  )}
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* {!initialWorker && (
        <button
          type="button"
          onClick={handleAddWorker}
          className="w-full py-2 border border-primary text-primary rounded-lg hover:bg-primary/5 transition-colors font-medium"
        >
          + إضافة عامل آخر
        </button>
      )} */}

      <div className="flex flex-col gap-4 pt-4">
        {totalPrice > 0 && (
          <div className="flex justify-between items-center p-4 bg-primary/5 rounded-lg border border-primary/10">
            <span className="font-semibold text-foreground">
              {t("addForm.totalRequired")}
            </span>
            <span className="text-2xl font-bold text-primary">
              {totalPrice} {t("addForm.currency")}
            </span>
          </div>
        )}
        <div className="flex gap-3">
          <button
            type="submit"
            className="flex-1 px-4 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            {initialWorker
              ? t("addForm.saveChanges")
              : `${t("addForm.completeAndPay")} (${totalPrice} ${t(
                  "addForm.currency"
                )})`}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-3 border border-border rounded-lg font-medium hover:bg-muted transition-colors"
          >
            {t("addForm.cancel")}
          </button>
          {initialWorker && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="flex-1 px-4 py-3 border border-destructive text-destructive rounded-lg font-medium hover:bg-destructive/10 transition-colors"
            >
              {t("addForm.deleteRequest")}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
