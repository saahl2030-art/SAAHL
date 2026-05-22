"use client";

import type React from "react";
import { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { InfoIcon, Plus, Trash2, MapPin, Plane, FileText } from "lucide-react";
import {
  getMaid,
  updateMaid,
  addMaidPhoto,
  type MaidType,
} from "@/lib/api/maids";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { useTranslations } from "next-intl";

// Average arrival days by nationality
const nationalityArrivalDays: Record<string, number> = {
  فلبينية: 45,
  إندونيسية: 30,
  بنغلاديشية: 20,
  هندية: 25,
  سريلانكية: 35,
  كينية: 40,
  إثيوبية: 50,
  أوغندية: 45,
};

type ExperienceEntry = {
  id: string;
  country: string;
  years: string;
};

function AddNewMaidProfileContent() {
  const t = useTranslations("Dashboard.NewMaid");
  const searchParams = useSearchParams();

  const experienceLevels = [
    { value: "مبتدئة", label: t("fields.levels.beginner") },
    { value: "متوسطة", label: t("fields.levels.intermediate") },
    { value: "متقدمة", label: t("fields.levels.advanced") },
    { value: "خبيرة", label: t("fields.levels.expert") },
  ];

  const availableSkills = [
    { value: "الطبخ", label: t("fields.availableSkills.cooking") },
    { value: "التنظيف", label: t("fields.availableSkills.cleaning") },
    { value: "رعاية الأطفال", label: t("fields.availableSkills.babysitting") },
    { value: "رعاية المسنين", label: t("fields.availableSkills.elderlyCare") },
    { value: "الكي", label: t("fields.availableSkills.ironing") },
    { value: "الحياكة", label: t("fields.availableSkills.sewing") },
    { value: "قيادة السيارة", label: t("fields.availableSkills.driving") },
    { value: "العناية بالحدائق", label: t("fields.availableSkills.gardening") },
  ];

  const countries = [
    { value: "الإمارات", label: t("fields.countries.uae") },
    { value: "السعودية", label: t("fields.countries.saudi") },
    { value: "الكويت", label: t("fields.countries.kuwait") },
    { value: "قطر", label: t("fields.countries.qatar") },
    { value: "البحرين", label: t("fields.countries.bahrain") },
    { value: "عُمان", label: t("fields.countries.oman") },
    { value: "الأردن", label: t("fields.countries.jordan") },
    { value: "لبنان", label: t("fields.countries.lebanon") },
    { value: "مصر", label: t("fields.countries.egypt") },
    { value: "دول أخرى", label: t("fields.countries.other") },
  ];

  const editIdParam = searchParams.get("id");
  const editId = useMemo(
    () => (editIdParam ? Number(editIdParam) : null),
    [editIdParam]
  );
  const isEditMode = !!editId;
  const [maidType, setMaidType] = useState<MaidType>("LOCAL");
  const [formData, setFormData] = useState({
    referenceNumber: "",
    fullName: "",
    nationality: "",
    religion: "",
    age: "",
    experience: "",
    experienceCountry: "",
    experienceYears: "",
    supervisorName: "",
    supervisorPhone: "", // Mandatory
    monthlySalary: "",
    officeFee: "",
    trialPeriodDays: "30",
    trialPeriodFee: "",
    guaranteeAmount: "",
    vatRate: "", // New: VAT rate
    visaPrice: "", // Only for abroad maids
    deliveryFeeSameArea: "",
    deliveryFeeDifferentArea: "",
    deliveryDuration: "3", // Default 3 days
  });

  const [selectedSkills, setSelectedSkills] = useState<string[]>([]); // New: Skills array
  const [experienceEntries, setExperienceEntries] = useState<ExperienceEntry[]>(
    [{ id: crypto.randomUUID(), country: "", years: "" }]
  );

  const [photos, setPhotos] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [cvDocument, setCvDocument] = useState<File | null>(null);
  const [photosPreviews, setPhotosPreviews] = useState<string[]>([]);
  const [existingIdentityDocument, setExistingIdentityDocument] = useState<
    string | null
  >(null);
  const [existingCvDocument, setExistingCvDocument] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [collectAdvance, setCollectAdvance] = useState(true);

  const maxPhotos = 5;
  const maxVideoSize = 10 * 1024 * 1024; // 10MB
  const maxPhotoSize = 5 * 1024 * 1024; // 5MB
  const maxDocumentSize = 5 * 1024 * 1024; // 5MB

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: value,
      } as typeof prev;

      // If nationality is typed, auto-update deliveryDuration
      if (name === "nationality") {
        const arrivalDays = nationalityArrivalDays[value] || 30;
        updated.deliveryDuration = arrivalDays.toString();
      }

      return updated;
    });
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: value,
      };

      // Auto-set average arrival days based on nationality
      // Auto-set average arrival days based on nationality
      if (name === "nationality") {
        const arrivalDays = nationalityArrivalDays[value] || 30; // Default 30 days
        updated.deliveryDuration = arrivalDays.toString();
      }

      return updated;
    });
  };

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handlePhotosUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const remainingSlots = maxPhotos - photos.length;

    if (files.length > remainingSlots) {
      alert(t("messages.maxPhotosLimit", { remainingSlots }));
      return;
    }

    files.forEach((file) => {
      if (file.size > maxPhotoSize) {
        alert(t("messages.photoTooLarge", { name: file.name }));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        setPhotosPreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });

    setPhotos((prev) => [...prev, ...files]);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxVideoSize) {
      alert(t("messages.videoTooLarge"));
      return;
    }

    setVideo(file);
  };

  const handleIdentityDocumentUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxDocumentSize) {
      alert(t("messages.docTooLarge"));
      return;
    }

    setIdentityDocument(file);
  };

  const handleCvDocumentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxDocumentSize) {
      alert(t("messages.cvTooLarge"));
      return;
    }

    setCvDocument(file);
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPhotosPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEditMode || !editId) return;
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const maid = await getMaid(editId);
        if (!mounted) return;
        setFormData((prev) => ({
          ...prev,
          referenceNumber: maid.reference_number || "",
          fullName: maid.full_name || "",
          nationality: maid.nationality || "",
          religion: maid.religion || "",
          age: maid.age ? String(maid.age) : "",
          experience: maid.experience_level || "",
          experienceCountry:
            (maid as any).experience_country !== undefined
              ? String((maid as any).experience_country)
              : prev.experienceCountry,
          experienceYears:
            (maid as any).total_experience_years !== undefined
              ? String((maid as any).total_experience_years)
              : prev.experienceYears,
          supervisorName: (maid as any).supervisor_name || "",
          supervisorPhone:
            (maid as any).supervisor_phone !== undefined
              ? String((maid as any).supervisor_phone)
              : prev.supervisorPhone,
          monthlySalary: maid.monthly_salary || "",
          officeFee: maid.office_fee || "",
          trialPeriodDays: maid.trial_period_days
            ? String(maid.trial_period_days)
            : "30",
          trialPeriodFee: maid.trial_period_fee || "",
          guaranteeAmount: maid.guarantee_amount || "",
          visaPrice: maid.visa_price || "",
          deliveryFeeSameArea:
            (maid as any).delivery_fee_same_area !== undefined
              ? String((maid as any).delivery_fee_same_area)
              : prev.deliveryFeeSameArea,
          deliveryFeeDifferentArea:
            (maid as any).delivery_fee_different_area !== undefined
              ? String((maid as any).delivery_fee_different_area)
              : prev.deliveryFeeDifferentArea,
          deliveryDuration:
            (maid as any).delivery_duration !== undefined
              ? String((maid as any).delivery_duration)
              : prev.deliveryDuration,
          vatRate: (maid as any).vat_rate ? String((maid as any).vat_rate) : "",
        }));

        // Set advance payment toggle based on value
        if (Number(maid.guarantee_amount) > 0) {
          setCollectAdvance(true);
        } else {
          setCollectAdvance(false);
        }
        // Load maid type
        if (maid.maid_type) {
          setMaidType(maid.maid_type);
        }
        if (Array.isArray((maid as any).skills)) {
          setSelectedSkills((maid as any).skills as string[]);
        }
        // Load experience entries if available
        if (Array.isArray(maid.experiences) && maid.experiences.length > 0) {
          setExperienceEntries(
            maid.experiences.map((exp) => ({
              id: crypto.randomUUID(),
              country: exp.country,
              years: String(exp.years),
            }))
          );
        }

        // Load documents
        if (maid.identity_document) {
          setExistingIdentityDocument(maid.identity_document);
        }
        if (maid.cv_file) {
          setExistingCvDocument(maid.cv_file);
        }

        // Existing media previews are not loaded here; photos uploaded in edit are treated as new additions
      } catch (err) {
        setError(err instanceof Error ? err.message : t("messages.loadFailed"));
        console.error("Error loading maid:", err);
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isEditMode, editId]);

  const addExperienceEntry = () => {
    setExperienceEntries((prev) => [
      ...prev,
      { id: crypto.randomUUID(), country: "", years: "" },
    ]);
  };

  const removeExperienceEntry = (id: string) => {
    if (experienceEntries.length === 1) return; // Keep at least one entry
    setExperienceEntries((prev) => prev.filter((entry) => entry.id !== id));
  };

  const updateExperienceEntry = (
    id: string,
    field: "country" | "years",
    value: string
  ) => {
    setExperienceEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, [field]: value } : entry
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (isEditMode && editId) {
        const maidUpdate: any = {};
        maidUpdate.maidType = maidType;
        if (formData.referenceNumber)
          maidUpdate.referenceNumber = formData.referenceNumber;
        if (formData.fullName) maidUpdate.fullName = formData.fullName;
        if (formData.nationality) maidUpdate.nationality = formData.nationality;
        if (formData.religion) maidUpdate.religion = formData.religion;
        if (formData.age) maidUpdate.age = Number(formData.age);
        if (formData.experience)
          maidUpdate.experienceLevel = formData.experience;
        if (formData.supervisorName)
          maidUpdate.supervisorName = formData.supervisorName;
        if (formData.supervisorPhone)
          maidUpdate.supervisorPhone = formData.supervisorPhone;
        if (selectedSkills.length > 0) maidUpdate.skills = selectedSkills;
        if (formData.monthlySalary)
          maidUpdate.monthlySalary = Number(formData.monthlySalary);
        if (formData.officeFee)
          maidUpdate.officeFee = Number(formData.officeFee);
        if (formData.trialPeriodDays)
          maidUpdate.trialPeriodDays = Number(formData.trialPeriodDays);
        if (formData.trialPeriodFee)
          maidUpdate.trialPeriodFee = Number(formData.trialPeriodFee);
        if (formData.guaranteeAmount)
          maidUpdate.guaranteeAmount = Number(formData.guaranteeAmount);
        if (formData.vatRate) maidUpdate.vatRate = Number(formData.vatRate);
        // Abroad maid specific fields
        if (maidType === "ABROAD") {
          if (formData.visaPrice)
            maidUpdate.visaPrice = Number(formData.visaPrice);
        }
        if (formData.deliveryFeeSameArea)
          maidUpdate.deliveryFeeSameArea = Number(formData.deliveryFeeSameArea);
        if (formData.deliveryFeeDifferentArea)
          maidUpdate.deliveryFeeDifferentArea = Number(
            formData.deliveryFeeDifferentArea
          );
        if (formData.deliveryDuration)
          maidUpdate.deliveryDuration = Number(formData.deliveryDuration);
        if (formData.experienceCountry)
          maidUpdate.experienceCountry = formData.experienceCountry;
        if (formData.experienceYears)
          maidUpdate.experienceYears = Number(formData.experienceYears);
        // Add experience entries (filter out empty ones)
        const validExperienceEntries = experienceEntries.filter(
          (entry) => entry.country && entry.years
        );
        if (validExperienceEntries.length > 0) {
          maidUpdate.experienceEntries = validExperienceEntries;
        }

        await updateMaid(
          editId,
          maidUpdate,
          identityDocument || undefined,
          cvDocument || undefined
        );
        if (photos.length > 0) {
          for (const photo of photos) {
            await addMaidPhoto(editId, photo);
          }
        }
      } else {
        const { createMaid } = await import("@/lib/api/maids");

        const maidData = {
          maidType: maidType,
          referenceNumber: formData.referenceNumber,
          fullName: formData.fullName,
          nationality: formData.nationality,
          religion: formData.religion,
          age: Number(formData.age),
          experienceLevel: formData.experience,
          supervisorName: formData.supervisorName,
          supervisorPhone: formData.supervisorPhone,
          skills: selectedSkills,
          monthlySalary: Number(formData.monthlySalary),
          officeFee: Number(formData.officeFee),
          trialPeriodDays: Number(formData.trialPeriodDays),
          trialPeriodFee: Number(formData.trialPeriodFee),
          guaranteeAmount: Number(formData.guaranteeAmount),
          vatRate: Number(formData.vatRate),
          // Abroad maid specific fields
          ...(maidType === "ABROAD" && {
            visaPrice: formData.visaPrice
              ? Number(formData.visaPrice)
              : undefined,
          }),
          deliveryFeeSameArea: Number(formData.deliveryFeeSameArea),
          deliveryFeeDifferentArea: Number(formData.deliveryFeeDifferentArea),
          deliveryDuration: Number(formData.deliveryDuration),
          experienceCountry: formData.experienceCountry,
          experienceYears: Number(formData.experienceYears),
          // Add experience entries (filter out empty ones)
          experienceEntries: experienceEntries.filter(
            (entry) => entry.country && entry.years
          ),
        };

        await createMaid(
          maidData,
          photos,
          video || undefined,
          identityDocument || undefined,
          cvDocument || undefined
        );
      }

      // Redirect to maids list on success
      window.location.href = "/dashboard/office";
    } catch (err) {
      setError(err instanceof Error ? err.message : t("messages.saveFailed"));
      console.error("Error creating maid:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          {isEditMode ? t("titles.edit") : t("titles.new")}
        </h2>
        <p className="text-muted-foreground">
          {isEditMode ? t("titles.editSubtitle") : t("titles.newSubtitle")}
        </p>
      </div>

      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <InfoIcon className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Form Content */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {loading && isEditMode ? (
          <div className="p-4 text-center text-muted-foreground">
            {t("messages.loading")}
          </div>
        ) : null}

        {/* Maid Type Selector */}
        <Card>
          <CardHeader>
            <CardTitle>{t("titles.maidType")}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {t("titles.selectMaidType")}
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Local Maid Option */}
              <button
                type="button"
                onClick={() => setMaidType("LOCAL")}
                className={`relative p-6 rounded-xl border-2 transition-all duration-200 text-right ${
                  maidType === "LOCAL"
                    ? "border-primary bg-primary/5 shadow-md"
                    : "border-border hover:border-primary/50 hover:bg-secondary/50"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-full transition-colors ${
                      maidType === "LOCAL"
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    <MapPin className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">
                      {t("types.local")}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {t("types.localDesc")}
                    </p>
                  </div>
                </div>
                {maidType === "LOCAL" && (
                  <div className="absolute top-3 left-3">
                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                      <svg
                        className="w-4 h-4 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                  </div>
                )}
              </button>

              {/* Abroad Maid Option */}
              <button
                type="button"
                onClick={() => setMaidType("ABROAD")}
                className={`relative p-6 rounded-xl border-2 transition-all duration-200 text-right ${
                  maidType === "ABROAD"
                    ? "border-primary bg-primary/5 shadow-md"
                    : "border-border hover:border-primary/50 hover:bg-secondary/50"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-full transition-colors ${
                      maidType === "ABROAD"
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    <Plane className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">
                      {t("types.abroad")}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {t("types.abroadDesc")}
                    </p>
                  </div>
                </div>
                {maidType === "ABROAD" && (
                  <div className="absolute top-3 left-3">
                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                      <svg
                        className="w-4 h-4 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={3}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                  </div>
                )}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Personal Details Section */}
        <Card>
          <CardHeader>
            <CardTitle>{t("titles.personalDetails")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="fullName">{t("fields.fullName")}</Label>
                <Input
                  id="fullName"
                  name="fullName"
                  placeholder={t("fields.fullNamePlaceholder")}
                  value={formData.fullName}
                  onChange={handleInputChange}
                  className="mt-2 border border-gray-300 shadow-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <Label htmlFor="nationality">{t("fields.nationality")}</Label>
                <Input
                  id="nationality"
                  name="nationality"
                  placeholder={t("fields.nationalityPlaceholder")}
                  value={formData.nationality}
                  onChange={handleInputChange}
                  className="mt-2 border border-gray-300 shadow-none"
                  required
                />
              </div>

              <div>
                <Label htmlFor="religion">{t("fields.religion")}</Label>
                <Select
                  value={formData.religion}
                  onValueChange={(value) =>
                    handleSelectChange("religion", value)
                  }
                >
                  <SelectTrigger
                    id="religion"
                    className="mt-2 border border-gray-300 shadow-none"
                  >
                    <SelectValue
                      placeholder={t("fields.religionPlaceholder")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="muslim">
                      {t("fields.religions.muslim")}
                    </SelectItem>
                    <SelectItem value="christian">
                      {t("fields.religions.christian")}
                    </SelectItem>
                    <SelectItem value="hindu">
                      {t("fields.religions.hindu")}
                    </SelectItem>
                    <SelectItem value="buddhist">
                      {t("fields.religions.buddhist")}
                    </SelectItem>
                    <SelectItem value="other">
                      {t("fields.religions.other")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="age">{t("fields.age")}</Label>
                <Input
                  id="age"
                  name="age"
                  type="number"
                  placeholder={t("fields.agePlaceholder")}
                  value={formData.age}
                  onChange={handleInputChange}
                  className="mt-2 border border-gray-300 shadow-none"
                  min="18"
                  max="65"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Identity Document Upload */}
              <div>
                <Label className="mb-4 block">{t("media.identityDoc")}</Label>
                <label className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors block">
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="font-medium text-foreground mb-1">
                    {t("media.clickToUploadIdentity")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("media.docFormat")}
                  </p>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleIdentityDocumentUpload}
                    className="hidden"
                  />
                </label>
                {identityDocument ? (
                  <div className="mt-2 p-2 bg-secondary rounded-lg flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {identityDocument.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIdentityDocument(null)}
                      className="text-destructive hover:text-destructive/90"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                ) : existingIdentityDocument ? (
                  <div className="mt-2 p-2 bg-secondary rounded-lg flex items-center justify-between">
                    <a
                      href={existingIdentityDocument}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                    >
                      <FileText className="w-4 h-4" />
                      {t("media.viewCurrentIdentity")}
                    </a>
                  </div>
                ) : null}
              </div>

              {/* CV Document Upload */}
              <div>
                <Label className="mb-4 block">{t("media.cvDoc")}</Label>
                <label className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors block">
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="font-medium text-foreground mb-1">
                    {t("media.clickToUploadCv")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("media.docFormat")}
                  </p>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleCvDocumentUpload}
                    className="hidden"
                  />
                </label>
                {cvDocument ? (
                  <div className="mt-2 p-2 bg-secondary rounded-lg flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {cvDocument.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCvDocument(null)}
                      className="text-destructive hover:text-destructive/90"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>
                ) : existingCvDocument ? (
                  <div className="mt-2 p-2 bg-secondary rounded-lg flex items-center justify-between">
                    <a
                      href={existingCvDocument}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                    >
                      <FileText className="w-4 h-4" />
                      {t("media.viewCurrentCv")}
                    </a>
                  </div>
                ) : null}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Professional Information Section */}
        <Card>
          <CardHeader>
            <CardTitle>{t("titles.professionalInfo")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="mb-6">
              <Label htmlFor="referenceNumber">
                {t("fields.referenceNumber")}
              </Label>
              <Input
                id="referenceNumber"
                name="referenceNumber"
                placeholder={t("fields.referenceNumberPlaceholder")}
                value={formData.referenceNumber}
                onChange={handleInputChange}
                className="mt-2 border border-gray-300 shadow-none"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t("fields.referenceNumberDesc")}
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="experience">
                  {t("fields.experienceLevel")}
                </Label>
                <Select
                  value={formData.experience}
                  onValueChange={(value) =>
                    handleSelectChange("experience", value)
                  }
                >
                  <SelectTrigger
                    id="experience"
                    className="mt-2 border border-gray-300 shadow-none"
                  >
                    <SelectValue
                      placeholder={t("fields.experienceLevelPlaceholder")}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {experienceLevels.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="supervisorName">
                  {t("fields.supervisorName")}
                </Label>
                <Input
                  id="supervisorName"
                  name="supervisorName"
                  placeholder={t("fields.supervisorNamePlaceholder")}
                  value={formData.supervisorName}
                  onChange={handleInputChange}
                  className="mt-2 border border-gray-300 shadow-none"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="supervisorPhone">
                {t("fields.supervisorPhone")}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="supervisorPhone"
                name="supervisorPhone"
                type="tel"
                placeholder={t("fields.supervisorPhonePlaceholder")}
                value={formData.supervisorPhone}
                onChange={handleInputChange}
                className="mt-2 border border-gray-300 shadow-none"
                required
              />
            </div>

            {/* Skills Section */}
            <div>
              <Label className="mb-3 block">{t("fields.skills")}</Label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {availableSkills.map((skill) => (
                  <button
                    key={skill.value}
                    type="button"
                    onClick={() => toggleSkill(skill.value)}
                    className={`p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                      selectedSkills.includes(skill.value)
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                          selectedSkills.includes(skill.value)
                            ? "bg-primary border-primary"
                            : "border-border"
                        }`}
                      >
                        {selectedSkills.includes(skill.value) && (
                          <svg
                            className="w-3 h-3 text-white"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={3}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        )}
                      </div>
                      {skill.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-6 border-t border-border">
              <div className="flex items-center justify-between mb-4">
                <Label className="text-base font-semibold">
                  {t("fields.previousExperience")}
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addExperienceEntry}
                  className="gap-2 bg-transparent"
                >
                  <Plus className="w-6 h-6" />
                  {t("fields.addExperience")}
                </Button>
              </div>

              <div className="space-y-4">
                {experienceEntries.map((entry, index) => (
                  <div
                    key={entry.id}
                    className="p-4 border border-border rounded-lg bg-secondary/20 hover:bg-secondary/30 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label
                            htmlFor={`country-${entry.id}`}
                            className="text-sm"
                          >
                            {t("fields.country")}
                          </Label>
                          <Select
                            value={entry.country}
                            onValueChange={(value) =>
                              updateExperienceEntry(entry.id, "country", value)
                            }
                          >
                            <SelectTrigger
                              id={`country-${entry.id}`}
                              className="mt-1.5 border border-gray-300 shadow-none"
                            >
                              <SelectValue placeholder={t("fields.countryPlaceholder")} />
                            </SelectTrigger>
                            <SelectContent>
                              {countries.map((country) => (
                                <SelectItem
                                  key={country.value}
                                  value={country.value}
                                >
                                  {country.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label
                            htmlFor={`years-${entry.id}`}
                            className="text-sm"
                          >
                            {t("fields.yearsCount")}
                          </Label>
                          <Input
                            id={`years-${entry.id}`}
                            type="number"
                            placeholder={t("fields.yearsPlaceholder")}
                            value={entry.years}
                            onChange={(e) =>
                              updateExperienceEntry(
                                entry.id,
                                "years",
                                e.target.value
                              )
                            }
                            className="mt-1.5 border border-gray-300 shadow-none"
                            min="0"
                            max="30"
                          />
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeExperienceEntry(entry.id)}
                        disabled={experienceEntries.length === 1}
                        className="mt-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        title={t("fields.deleteExperience")}
                      >
                        <Trash2 className="w-6 h-6" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {experienceEntries.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">{t("fields.noExperienceAdded")}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addExperienceEntry}
                    className="mt-3 gap-2 bg-transparent"
                  >
                    <Plus className="w-6 h-6" />
                    {t("fields.addFirstExperience")}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Pricing Information Section */}
        <Card>
          <CardHeader>
            <CardTitle>{t("titles.pricingInfo")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="monthlySalary">{t("pricing.monthlySalary")}</Label>
                <Input
                  id="monthlySalary"
                  name="monthlySalary"
                  type="number"
                  placeholder={t("pricing.salaryPlaceholder")}
                  value={formData.monthlySalary}
                  onChange={handleInputChange}
                  className="mt-2 border border-gray-300 shadow-none"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <Label htmlFor="officeFee">
                  {t("pricing.totalOfficeFee")}
                </Label>
                <Input
                  id="officeFee"
                  name="officeFee"
                  type="number"
                  placeholder={t("pricing.feePlaceholder")}
                  value={formData.officeFee}
                  onChange={handleInputChange}
                  className="mt-2 border border-gray-300 shadow-none"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="trialPeriodDays">{t("pricing.trialDays")}</Label>
                <Input
                  id="trialPeriodDays"
                  name="trialPeriodDays"
                  type="number"
                  placeholder={t("pricing.trialDaysPlaceholder")}
                  value={formData.trialPeriodDays}
                  onChange={handleInputChange}
                  className="mt-2 border border-gray-300 shadow-none"
                  min="0"
                  required
                />
              </div>

              <div>
                <Label htmlFor="trialPeriodFee">{t("pricing.trialFee")}</Label>
                <Input
                  id="trialPeriodFee"
                  name="trialPeriodFee"
                  type="number"
                  placeholder={t("pricing.trialFeePlaceholder")}
                  value={formData.trialPeriodFee}
                  onChange={handleInputChange}
                  className="mt-2 border border-gray-300 shadow-none"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="flex items-center space-x-4 space-x-reverse bg-secondary/10 p-4 rounded-lg border border-border mb-6">
              <div className="flex items-center gap-2 space-x-reverse">
                <Checkbox
                  id="collectAdvance"
                  className="border border-gray-300 shadow-none"
                  checked={collectAdvance}
                  onCheckedChange={(checked) => {
                    setCollectAdvance(checked as boolean);
                    if (checked) {
                      // If collecting advance, reset VAT rate
                      setFormData((prev) => ({
                        ...prev,
                        vatRate: "0",
                      }));
                    } else {
                      // If not collecting advance, reset guarantee amount
                      setFormData((prev) => ({
                        ...prev,
                        guaranteeAmount: "0",
                      }));
                    }
                  }}
                />
                <Label
                  htmlFor="collectAdvance"
                  className="cursor-pointer font-medium"
                >
                  {t("pricing.collectAdvance")}
                </Label>
              </div>
              <p className="text-xs text-muted-foreground mr-auto">
                {collectAdvance
                  ? t("pricing.collectAdvanceYesDesc")
                  : t("pricing.collectAdvanceNoDesc")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {collectAdvance && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <Label htmlFor="guaranteeAmount">{t("pricing.guaranteeAmount")}</Label>
                  <Input
                    id="guaranteeAmount"
                    name="guaranteeAmount"
                    type="number"
                    placeholder={t("pricing.guaranteePlaceholder")}
                    value={formData.guaranteeAmount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      const max = Number(formData.officeFee || 0);
                      if (max > 0 && val > max) {
                        toast.error(t("messages.guaranteeExceedsFee", { max }));
                        return; // Prevent entering more than office fee
                      }
                      handleInputChange(e);
                    }}
                    className="mt-2 border border-gray-300 shadow-none"
                    min="0"
                    step="0.01"
                    required={collectAdvance}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("pricing.guaranteeDesc")}
                  </p>
                </div>
              )}

              {/* VAT Rate is only visible/editable if NOT collecting advance (taking full payment) */}
              {!collectAdvance && (
                <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                  <Label htmlFor="vatRate">{t("pricing.vatRate")}</Label>
                  <Input
                    id="vatRate"
                    name="vatRate"
                    type="number"
                    placeholder={t("pricing.vatPlaceholder")}
                    value={formData.vatRate}
                    onChange={handleInputChange}
                    className="mt-2 border border-gray-300 shadow-none"
                    min="0"
                    step="0.01"
                    required={!collectAdvance}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("pricing.vatDesc")}
                  </p>
                </div>
              )}
            </div>

            {/* Calculated Amount Breakdown */}
            {Number(formData.officeFee) > 0 && (
              <div className="bg-secondary/20 p-4 rounded-lg border border-border animate-in fade-in duration-500">
                <div className="flex justify-between items-center text-sm mb-2">
                  <span className="text-muted-foreground">{t("pricing.officeFeeLabel")}</span>
                  <span className="font-medium">
                    {Number(formData.officeFee || 0).toFixed(2)} {t("pricing.currency")}
                  </span>
                </div>

                {!collectAdvance && Number(formData.vatRate) > 0 && (
                  <div className="flex justify-between items-center text-sm mb-2 animate-in slide-in-from-right-2 duration-300">
                    <span className="text-muted-foreground">
                      {t("pricing.vatValueLabel")} ({formData.vatRate}%):
                    </span>
                    <span className="font-medium text-destructive">
                      {(
                        (Number(formData.officeFee || 0) *
                          Number(formData.vatRate || 0)) /
                        100
                      ).toFixed(2)}{" "}
                      {t("pricing.currency")}
                    </span>
                  </div>
                )}

                <div className="h-px bg-border my-2" />

                <div className="flex justify-between items-center font-bold text-lg">
                  <span className="text-primary">{t("pricing.totalAmountLabel")}</span>
                  <span className="text-primary">
                    {(
                      Number(formData.officeFee || 0) +
                      (collectAdvance
                        ? 0
                        : (Number(formData.officeFee || 0) *
                            Number(formData.vatRate || 0)) /
                          100)
                    ).toFixed(2)}{" "}
                    {t("pricing.currency")}
                  </span>
                </div>

                {collectAdvance && Number(formData.guaranteeAmount) > 0 && (
                  <div className="mt-4 pt-4 border-t border-dashed border-border space-y-2 animate-in slide-in-from-bottom-2 duration-300">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">
                        {t("pricing.advanceRequiredLabel")}
                      </span>
                      <span className="font-bold text-green-600">
                        -{Number(formData.guaranteeAmount).toFixed(2)} {t("pricing.currency")}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm font-bold">
                      <span className="text-muted-foreground">
                        {t("pricing.remainingAmountLabel")}
                      </span>
                      <span>
                        {(
                          Number(formData.officeFee || 0) -
                          Number(formData.guaranteeAmount || 0)
                        ).toFixed(2)}{" "}
                        {t("pricing.currency")}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Delivery Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium">{t("titles.deliveryInfo")}</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="deliveryFeeSameArea">
                    {t("delivery.deliveryFeeSame")}
                  </Label>
                  <Input
                    id="deliveryFeeSameArea"
                    name="deliveryFeeSameArea"
                    type="number"
                    placeholder={t("delivery.deliveryFeeSamePlaceholder")}
                    value={formData.deliveryFeeSameArea}
                    onChange={handleInputChange}
                    className="mt-2 border border-gray-300 shadow-none"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="deliveryFeeDifferentArea">
                    {t("delivery.deliveryFeeDifferent")}
                  </Label>
                  <Input
                    id="deliveryFeeDifferentArea"
                    name="deliveryFeeDifferentArea"
                    type="number"
                    placeholder={t("delivery.deliveryFeeDifferentPlaceholder")}
                    value={formData.deliveryFeeDifferentArea}
                    onChange={handleInputChange}
                    className="mt-2 border border-gray-300 shadow-none"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="deliveryDuration">
                    {t("delivery.deliveryDuration")}
                  </Label>
                  <Input
                    id="deliveryDuration"
                    name="deliveryDuration"
                    type="number"
                    placeholder={t("delivery.deliveryDurationPlaceholder")}
                    value={formData.deliveryDuration}
                    onChange={handleInputChange}
                    className="mt-2 border border-gray-300 shadow-none"
                    min="1"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Abroad Maid Specific Fields */}
            {maidType === "ABROAD" && (
              <div className="space-y-4 pt-4 border-t border-border animate-in fade-in-0 slide-in-from-top-2 duration-300">
                <div className="flex items-center gap-2">
                  <Plane className="w-5 h-5 text-primary" />
                  <h3 className="text-sm font-medium text-primary">
                    {t("titles.abroadMaidInfo")}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("abroad.abroadMaidInfoDesc")}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="visaPrice">
                      {t("abroad.visaPrice")}{" "}
                      <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="visaPrice"
                      name="visaPrice"
                      type="number"
                      placeholder={t("abroad.visaPricePlaceholder")}
                      value={formData.visaPrice}
                      onChange={handleInputChange}
                      className="mt-2 border border-gray-300 shadow-none"
                      min="0"
                      step="0.01"
                      required={maidType === "ABROAD"}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {t("abroad.visaPriceDesc")}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Media Uploads Section */}
        <Card>
          <CardHeader>
            <CardTitle>{t("titles.mediaUploads")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert className="bg-primary/5 border-primary/20 mb-4">
              <InfoIcon className="h-4 w-4 text-primary" />
              <AlertDescription className="text-primary font-medium">
                {t("media.mediaUploadsAlert")}
              </AlertDescription>
            </Alert>

            {/* Photos Upload */}
            <div>
              <Label className="mb-4 block">
                {t("media.photosLabel")} ({photos.length} {t("media.of")} {maxPhotos} {t("media.uploaded")})
              </Label>

              {/* Upload Area */}
              <label className="border-2 border-dashed border-border rounded-lg p-12 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors block">
                <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium text-foreground mb-1">
                  {t("media.clickOrDrag")}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("media.photoFormat")}
                </p>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotosUpload}
                  disabled={photos.length >= maxPhotos}
                  className="hidden"
                />
              </label>

              {/* Photo Previews */}
              {photosPreviews.length > 0 && (
                <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {photosPreviews.map((preview, index) => (
                    <div key={index} className="relative">
                      <img
                        src={preview || "/placeholder.svg"}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute top-1 right-1 bg-destructive text-white p-1 rounded-full hover:bg-destructive/90"
                      >
                        <X className="w-6 h-6" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Video Upload */}
            <div>
              <Label className="mb-4 block">{t("media.videoLabel")}</Label>
              <label className="border-2 border-dashed border-border rounded-lg p-12 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors block">
                <div className="text-muted-foreground mx-auto mb-3 w-12 h-12 flex items-center justify-center">
                  <svg
                    className="w-12 h-12"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <p className="font-medium text-foreground mb-1">
                  {t("media.clickOrDrag")}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t("media.videoFormat")}
                </p>
                <input
                  type="file"
                  accept="video/mp4,video/quicktime"
                  onChange={handleVideoUpload}
                  disabled={!!video}
                  className="hidden"
                />
              </label>

              {video && (
                <div className="mt-4 p-4 bg-secondary rounded-lg flex items-center justify-between">
                  <span className="text-sm font-medium">{video.name}</span>
                  <button
                    type="button"
                    onClick={() => setVideo(null)}
                    className="text-destructive hover:text-destructive/90"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-end gap-4">
          <Link href="/dashboard/office">
            <Button variant="outline" disabled={isSubmitting}>
              {t("actions.cancel")}
            </Button>
          </Link>
          <Button
            type="submit"
            className="bg-primary hover:bg-primary/90"
            disabled={isSubmitting}
          >
            {isSubmitting ? t("actions.saving") : t("actions.save")}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function AddNewMaidProfile() {
  const t = useTranslations("Dashboard.NewMaid");
  return (
    <Suspense
      fallback={
        <div className="p-4 text-center text-muted-foreground">
          {t("messages.loading")}
        </div>
      }
    >
      <AddNewMaidProfileContent />
    </Suspense>
  );
}
