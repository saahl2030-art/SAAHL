"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Building2,
  MapPin,
  FileText,
  CreditCard,
  MessageCircle,
  Upload,
  Save,
  Loader2,
  Camera,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { api, type OfficeProfile } from "@/lib/api";
import Image from "next/image";
import { StripeOnboardingCard } from "@/components/stripe-onboarding-card";
import { useTranslations } from "next-intl";

export default function OfficeProfilePage() {
  const router = useRouter();
  const t = useTranslations("Dashboard.OfficeProfile");

  // Verification State
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [isVerificationRequesting, setIsVerificationRequesting] =
    useState(false);
  const [verificationCooldown, setVerificationCooldown] = useState(false);
  const [cooldownTimeLeft, setCooldownTimeLeft] = useState<string>("");

  // Form State
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);

  const [formData, setFormData] = useState<Partial<OfficeProfile>>({
    office_name: "",
    license_number: "",
    landline_number: "",
    mobile_number: "",
    office_features: "",
    why_us: "",
    what_distinguishes_us: "",
    customer_commitment: "",
    performance_standards: "",

    emirate: "",
    area: "",
    street: "",
    google_map_link: "",
    contract_terms: "",
    replacement_policy: "",
    bank_account_number: "",
    bank_name: "",
    whatsapp_number: "",
    whatsapp_link: "",
  });

  useEffect(() => {
    fetchProfile();
    checkVerificationCooldown();
    const interval = setInterval(checkVerificationCooldown, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  const checkVerificationCooldown = () => {
    if (typeof window === "undefined") return;

    const lastRequest = localStorage.getItem("verification_request_timestamp");
    if (lastRequest) {
      const diff = Date.now() - parseInt(lastRequest);
      const hoursLeft = 48 - diff / (1000 * 60 * 60);

      if (hoursLeft > 0) {
        setVerificationCooldown(true);
        setCooldownTimeLeft(`${Math.ceil(hoursLeft)} ساعة`);
      } else {
        setVerificationCooldown(false);
        localStorage.removeItem("verification_request_timestamp");
      }
    }
  };

  const handleRequestVerification = async () => {
    setIsVerificationRequesting(true);
    try {
      await api.requestVerification();
      toast.success(t("verification.success"));
      setIsVerificationModalOpen(false);

      // Set cooldown
      if (typeof window !== "undefined") {
        const now = Date.now();
        localStorage.setItem("verification_request_timestamp", now.toString());
      }
      setVerificationCooldown(true);
      setCooldownTimeLeft(`48 ${t("verification.hours")}`);
    } catch (error: any) {
      console.error("Error requesting verification:", error);
      toast.error(t("verification.failed"), {
        description: error.message || t("verification.unknownError"),
      });
    } finally {
      setIsVerificationRequesting(false);
    }
  };

  const fetchProfile = async () => {
    try {
      const profile = await api.getOfficeProfile();
      setFormData(profile);
      if (profile.logo) {
        setLogoPreview(profile.logo);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error(t("messages.fetchError"));
    } finally {
      setLoading(false);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(t("form.logoSection.imageTooLarge"), {
          description: t("form.logoSection.maxSizeDesc"),
        });
        return;
      }

      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChange = (field: keyof OfficeProfile, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updateData: any = { ...formData };
      if (logoFile) {
        updateData.logo = logoFile;
      }
      if (licenseFile) {
        updateData.license_doc = licenseFile;
      }
      if (contractFile) {
        updateData.contract_terms = contractFile;
      }
      if (replacementFile) {
        updateData.replacement_policy = replacementFile;
      }

      await api.updateOfficeProfile(updateData);
      toast.success(t("messages.saveSuccess"));
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast.error(t("messages.saveFailed"), {
        description: error.message || t("messages.saveErrorDesc"),
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("title")}</h2>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>

      {/* Verification Warning */}
      {!loading && formData.is_verified === false && (
        <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <h3 className="font-medium text-amber-900 dark:text-amber-100">
              {t("verification.accountNotVerified")}
            </h3>
            <p className="text-sm text-amber-800 dark:text-amber-200 mt-1">
              {t("verification.notVerifiedDesc")}
            </p>
          </div>
        </div>
      )}

      {/* Verified Badge */}
      {!loading && formData.is_verified === true && (
        <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-lg p-4 flex items-start gap-3">
          <div className="w-5 h-5 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center flex-shrink-0">
            <span className="text-green-600 text-xs">✓</span>
          </div>
          <div>
            <h3 className="font-medium text-green-900 dark:text-green-100">
              {t("verification.accountVerified")}
            </h3>
            <p className="text-sm text-green-800 dark:text-green-200 mt-1">
              {t("verification.verifiedDesc")}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Logo Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              {t("form.logoSection.title")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-4">
              <div className="relative w-32 h-32 rounded-full overflow-hidden bg-secondary flex items-center justify-center">
                {logoPreview ? (
                  <Image
                    src={logoPreview}
                    alt="Office Logo"
                    fill
                    className="object-cover"
                  />
                ) : (
                  <Building2 className="w-12 h-12 text-muted-foreground" />
                )}
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="hidden"
                  id="logo-upload"
                />
                <label htmlFor="logo-upload">
                  <Button type="button" variant="outline" asChild>
                    <span className="cursor-pointer flex items-center gap-2">
                      <Upload className="w-6 h-6" />
                      {t("form.logoSection.uploadNewLogo")}
                    </span>
                  </Button>
                </label>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  {t("form.logoSection.maxSizeLabel")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              {t("form.basicInfo.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.basicInfo.officeName")}
                </label>
                <Input
                  value={formData.office_name || ""}
                  onChange={(e) => handleChange("office_name", e.target.value)}
                  placeholder={t("form.basicInfo.officeNamePlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.basicInfo.licenseNumber")}
                </label>
                <Input
                  value={formData.license_number || ""}
                  onChange={(e) =>
                    handleChange("license_number", e.target.value)
                  }
                  placeholder={t("form.basicInfo.licenseNumberPlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">
                  {t("form.basicInfo.licenseDocument")}
                </label>
                <div className="flex flex-col gap-2">
                  {formData.license_doc && (
                    <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-md border text-sm">
                      <FileText className="w-4 h-4 text-primary" />
                      <span className="truncate flex-1">
                        {typeof formData.license_doc === "string"
                          ? decodeURIComponent(
                              formData.license_doc.split("/").pop() || ""
                            )
                          : t("form.basicInfo.licenseFile")}
                      </span>
                      <a
                        href={formData.license_doc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline"
                      >
                        {t("form.basicInfo.viewFile")}
                      </a>
                    </div>
                  )}
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setLicenseFile(file);
                    }}
                    className="cursor-pointer border border-gray-300 shadow-none"
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("form.basicInfo.allowedFormats")}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.basicInfo.landlineNumber")}
                </label>
                <Input
                  value={formData.landline_number || ""}
                  onChange={(e) =>
                    handleChange("landline_number", e.target.value)
                  }
                  placeholder={t("form.basicInfo.landlineNumberPlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.basicInfo.mobileNumber")}
                </label>
                <Input
                  value={formData.mobile_number || ""}
                  onChange={(e) =>
                    handleChange("mobile_number", e.target.value)
                  }
                  placeholder={t("form.basicInfo.mobileNumberPlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* About Office */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              {t("form.aboutOffice.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.aboutOffice.officeFeatures")}
                </label>
                <Textarea
                  value={formData.office_features || ""}
                  onChange={(e) =>
                    handleChange("office_features", e.target.value)
                  }
                  placeholder={t("form.aboutOffice.officeFeaturesPlaceholder")}
                  rows={3}
                  className="resize-none border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.aboutOffice.whyUs")}
                </label>
                <Textarea
                  value={formData.why_us || ""}
                  onChange={(e) => handleChange("why_us", e.target.value)}
                  placeholder={t("form.aboutOffice.whyUsPlaceholder")}
                  rows={3}
                  className="resize-none border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.aboutOffice.whatDistinguishesUs")}
                </label>
                <Textarea
                  value={formData.what_distinguishes_us || ""}
                  onChange={(e) =>
                    handleChange("what_distinguishes_us", e.target.value)
                  }
                  placeholder={t(
                    "form.aboutOffice.whatDistinguishesUsPlaceholder"
                  )}
                  rows={3}
                  className="resize-none border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.aboutOffice.customerCommitment")}
                </label>
                <Textarea
                  value={formData.customer_commitment || ""}
                  onChange={(e) =>
                    handleChange("customer_commitment", e.target.value)
                  }
                  placeholder={t(
                    "form.aboutOffice.customerCommitmentPlaceholder"
                  )}
                  rows={3}
                  className="resize-none border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.aboutOffice.performanceStandards")}
                </label>
                <Textarea
                  value={formData.performance_standards || ""}
                  onChange={(e) =>
                    handleChange("performance_standards", e.target.value)
                  }
                  placeholder={t(
                    "form.aboutOffice.performanceStandardsPlaceholder"
                  )}
                  rows={3}
                  className="resize-none border border-gray-300 shadow-none"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Location */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              {t("form.location.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.location.emirate")}
                </label>
                <select
                  value={formData.emirate || ""}
                  onChange={(e) => handleChange("emirate", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 shadow-none rounded-md bg-background"
                >
                  <option value="">{t("form.location.selectEmirate")}</option>
                  <option value="أبوظبي">
                    {t("form.location.emirates.abudhabi")}
                  </option>
                  <option value="دبي">
                    {t("form.location.emirates.dubai")}
                  </option>
                  <option value="الشارقة">
                    {t("form.location.emirates.sharjah")}
                  </option>
                  <option value="عجمان">
                    {t("form.location.emirates.ajman")}
                  </option>
                  <option value="أم القيوين">
                    {t("form.location.emirates.ummalquwain")}
                  </option>
                  <option value="رأس الخيمة">
                    {t("form.location.emirates.rasalkhaimah")}
                  </option>
                  <option value="الفجيرة">
                    {t("form.location.emirates.fujairah")}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.location.area")}
                </label>
                <Input
                  value={formData.area || ""}
                  onChange={(e) => handleChange("area", e.target.value)}
                  placeholder={t("form.location.areaPlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.location.street")}
                </label>
                <Input
                  value={formData.street || ""}
                  onChange={(e) => handleChange("street", e.target.value)}
                  placeholder={t("form.location.streetPlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-sm font-medium mb-2">
                  {t("form.location.googleMapLink")}
                </label>
                <Input
                  value={formData.google_map_link || ""}
                  onChange={(e) =>
                    handleChange("google_map_link", e.target.value)
                  }
                  placeholder={t("form.location.googleMapLinkPlaceholder")}
                  className="border border-gray-300 shadow-none ltr"
                  dir="ltr"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Policies */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              {t("form.policies.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("form.policies.contractTerms")}
              </label>
              <div className="flex flex-col gap-2">
                {formData.contract_terms && (
                  <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-md border text-sm">
                    <FileText className="w-4 h-4 text-primary" />
                    <span className="truncate flex-1 text-ellipsis">
                      {typeof formData.contract_terms === "string"
                        ? decodeURIComponent(
                            formData.contract_terms.split("/").pop() || ""
                          )
                        : t("form.policies.termsFile")}
                    </span>
                    <a
                      href={formData.contract_terms}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline"
                    >
                      {t("form.basicInfo.viewFile")}
                    </a>
                  </div>
                )}
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setContractFile(file);
                  }}
                  className="cursor-pointer border border-gray-300 shadow-none"
                />
                <p className="text-xs text-muted-foreground">
                  {t("form.policies.allowedFormats")}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                {t("form.policies.replacementPolicy")}
              </label>
              <div className="flex flex-col gap-2">
                {formData.replacement_policy && (
                  <div className="flex items-center gap-2 p-3 bg-secondary/50 rounded-md border text-sm">
                    <FileText className="w-4 h-4 text-primary" />
                    <span className="truncate flex-1">
                      {typeof formData.replacement_policy === "string"
                        ? decodeURIComponent(
                            formData.replacement_policy.split("/").pop() || ""
                          )
                        : t("form.policies.policyFile")}
                    </span>
                    <a
                      href={formData.replacement_policy}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline"
                    >
                      {t("form.basicInfo.viewFile")}
                    </a>
                  </div>
                )}
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setReplacementFile(file);
                  }}
                  className="cursor-pointer border border-gray-300 shadow-none"
                />
                <p className="text-xs text-muted-foreground">
                  {t("form.policies.allowedFormats")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Banking */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              {t("form.banking.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.banking.bankName")}
                </label>
                <Input
                  value={formData.bank_name || ""}
                  onChange={(e) => handleChange("bank_name", e.target.value)}
                  placeholder={t("form.banking.bankNamePlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("form.banking.bankAccountNumber")}
                </label>
                <Input
                  value={formData.bank_account_number || ""}
                  onChange={(e) =>
                    handleChange("bank_account_number", e.target.value)
                  }
                  placeholder={t("form.banking.bankAccountNumberPlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>
            </div>
            <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-md border border-blue-200 dark:border-blue-900">
              <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-blue-900 dark:text-blue-100">
                {t("form.banking.bankAccountDesc")}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Stripe Connect - Payment Settings */}
        <StripeOnboardingCard />

        {/* WhatsApp */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              {t("form.whatsapp.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("form.whatsapp.whatsappNumber")}
              </label>
              <Input
                value={formData.whatsapp_number || ""}
                onChange={(e) =>
                  handleChange("whatsapp_number", e.target.value)
                }
                placeholder={t("form.whatsapp.whatsappNumberPlaceholder")}
                className="border border-gray-300 shadow-none"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t("form.whatsapp.whatsappNumberDesc")}
              </p>
            </div>

            {formData.whatsapp_number && (
              <div className="p-3 bg-secondary/50 rounded-md">
                <p className="text-sm font-medium mb-1">
                  {t("form.whatsapp.autoGeneratedLink")}
                </p>
                <p className="text-xs text-muted-foreground break-all font-mono">
                  {formData.whatsapp_link ||
                    `https://wa.me/${formData.whatsapp_number.replace(
                      /[^\d]/g,
                      ""
                    )}`}
                </p>
              </div>
            )}

            <div className="flex items-start gap-2 p-3 bg-green-50 dark:bg-green-950/20 rounded-md border border-green-200 dark:border-green-900">
              <MessageCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-green-900 dark:text-green-100">
                {t("form.whatsapp.whatsappDesc")}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-between items-center w-full">
          {/* Verification Request Button - Only show if not verified */}
          {formData.is_verified === false && (
            <div className="flex-1">
              {verificationCooldown ? (
                <Button
                  variant="outline"
                  disabled
                  className="gap-2 text-muted-foreground"
                >
                  <Loader2 className="w-6 h-6" />
                  {t("verification.requestSent", { time: cooldownTimeLeft })}
                </Button>
              ) : (
                <Dialog
                  open={isVerificationModalOpen}
                  onOpenChange={setIsVerificationModalOpen}
                >
                  <DialogTrigger asChild>
                    <Button type="button" variant="secondary" className="gap-2">
                      <AlertCircle className="w-6 h-6" />
                      {t("verification.requestVerificationBtn")}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{t("verification.requestVerificationConfirmTitle")}</DialogTitle>
                      <DialogDescription>
                        {t("verification.requestVerificationConfirmDesc")}
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsVerificationModalOpen(false)}
                      >
                        {t("verification.cancel")}
                      </Button>
                      <Button
                        type="button"
                        onClick={handleRequestVerification}
                        disabled={isVerificationRequesting}
                      >
                        {isVerificationRequesting ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            {t("verification.sending")}
                          </>
                        ) : (
                          t("verification.requestVerificationBtn")
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          )}

          <Button
            type="submit"
            className="flex-shrink-0 ml-auto bg-primary hover:bg-primary/90"
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2" />
                {t("form.actions.saving")}
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {t("form.actions.saveChanges")}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
