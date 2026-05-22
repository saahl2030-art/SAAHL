"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, AlertCircle, Upload, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api, authHelpers, type ApiError } from "@/lib/api";
import { TermsModal } from "@/components/terms-modal";
import { Checkbox } from "@/components/ui/checkbox";
import { useTranslations } from "next-intl";

interface FormData {
  officeName: string;
  licenseNumber: string;
  landlineNumber: string;
  mobileNumber: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface Errors {
  [key: string]: string;
}

export default function OfficeSignup() {
  const router = useRouter();
  const t = useTranslations("Auth.Signup.Office");
  const tErrors = useTranslations("Auth.Signup.errors");
  const tLogin = useTranslations("Auth.Login");

  const [step, setStep] = useState(1);
  const totalSteps = 4;
  const [verificationCode, setVerificationCode] = useState("");

  const [formData, setFormData] = useState<FormData>({
    officeName: "",
    licenseNumber: "",
    landlineNumber: "",
    mobileNumber: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const validateStep = (stepNum: number): boolean => {
    const newErrors: Errors = {};

    if (stepNum === 1) {
      if (!formData.officeName.trim())
        newErrors.officeName = tErrors("officeNameRequired");
      if (!formData.licenseNumber.trim())
        newErrors.licenseNumber = tErrors("licenseRequired");
      if (!licenseFile) newErrors.license = tErrors("licenseFileRequired");
    } else if (stepNum === 2) {
      if (!formData.landlineNumber.trim())
        newErrors.landlineNumber = tErrors("landlineRequired");
      if (!formData.mobileNumber.trim())
        newErrors.mobileNumber = tErrors("mobileRequired");
      if (!/^\d{7,}$/.test(formData.mobileNumber.replace(/\D/g, ""))) {
        newErrors.mobileNumber = tErrors("mobileInvalid");
      }
    } else if (stepNum === 3) {
      if (!formData.email.trim()) newErrors.email = tErrors("emailRequired");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = tErrors("emailInvalid");
      }
      if (!formData.password) newErrors.password = tErrors("passwordRequired");
      if (formData.password.length < 8) {
        newErrors.password = tErrors("passwordLength");
      }
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = tErrors("passwordsMismatch");
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (["application/pdf", "image/jpeg", "image/jpg"].includes(file.type)) {
        setLicenseFile(file);
        setFileName(file.name);
        if (errors.license) setErrors({ ...errors, license: "" });
      } else {
        toast.error(tErrors("unsupportedFileType"), {
          description: tErrors("usePdfOrJpg"),
        });
      }
    }
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setErrors({});
      setStep(step + 1);
    }
  };

  const handlePrevious = () => {
    setErrors({});
    setStep(step - 1);
  };

  const handleRegister = async () => {
    if (!validateStep(step)) {
      toast.error(tErrors("invalidData"), {
        description: tErrors("invalidDataDesc"),
      });
      return;
    }

    if (!termsAccepted) {
      setErrors({ ...errors, terms: tErrors("termsRequired") });
      toast.error(tErrors("termsRequired"), {
        description: tErrors("termsRequiredDesc"),
      });
      return;
    }

    setIsLoading(true);
    try {
      const [firstName, ...lastNameParts] = formData.officeName
        .trim()
        .split(" ");
      const lastName = lastNameParts.join(" ") || firstName;

      const response = await api.register({
        username: `${formData.email.split("@")[0]}_${Date.now()}`,
        email: formData.email,
        password: formData.password,
        password2: formData.confirmPassword,
        first_name: firstName,
        last_name: lastName,
        role: "OFFICE",
        subscription_plan: "BASIC", // Default plan
        policy_text: "",
        license_doc: licenseFile || undefined,
        license_number: formData.licenseNumber,
        landline_number: formData.landlineNumber,
        mobile_number: formData.mobileNumber,
      });

      if (response.requires_verification) {
        toast.success(t("toastVerificationSent"), {
          description: t("fields.verificationCode", { email: formData.email })
            .split(" ")
            .slice(0, 4)
            .join(" "),
        });
        setStep(4);
      } else {
        authHelpers.saveAuth(response.token!, response.user!);
        toast.success(t("toastSignupSuccess"));
        setTimeout(() => router.push("/dashboard/office"), 500);
      }
    } catch (error) {
      const apiError = error as ApiError;
      toast.error(tErrors("registrationFailed"), {
        description: apiError.message || tErrors("registrationFailed"),
      });
      if (apiError.errors) {
        const newErrors: Errors = {};
        Object.entries(apiError.errors).forEach(([key, messages]) => {
          if (Array.isArray(messages)) newErrors[key] = messages[0];
        });
        setErrors(newErrors);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step !== 4) return;

    if (!verificationCode) {
      toast.error(tLogin("errors.invalidCode"));
      return;
    }

    if (!termsAccepted) {
      toast.error(tErrors("termsRequired"), {
        description: tErrors("termsRequiredDesc"),
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.verifyEmail(formData.email, verificationCode);
      authHelpers.saveAuth(response.token!, response.user!);
      toast.success(t("toastVerificationSuccess"));
      setTimeout(() => router.push("/dashboard/office"), 500);
    } catch (error) {
      toast.error(tErrors("verificationFailed"), {
        description: tLogin("errors.invalidCode"),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field: keyof FormData, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) setErrors({ ...errors, [field]: "" });
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold mb-6">{t("steps.1")}</h2>
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.officeName")}
              </label>
              <input
                type="text"
                value={formData.officeName}
                onChange={(e) => handleChange("officeName", e.target.value)}
                className={`auth-input ${
                  errors.officeName ? "border-destructive" : ""
                }`}
                placeholder={t("fields.officeName")}
              />
              {errors.officeName && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.officeName}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.licenseNumber")}
              </label>
              <input
                type="text"
                value={formData.licenseNumber}
                onChange={(e) => handleChange("licenseNumber", e.target.value)}
                className={`auth-input ${
                  errors.licenseNumber ? "border-destructive" : ""
                }`}
                placeholder={t("fields.licenseNumber")}
              />
              {errors.licenseNumber && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.licenseNumber}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.uploadLicense")}
              </label>
              <div className="relative">
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg"
                  onChange={handleFileChange}
                  className="hidden"
                  id="license-upload"
                />
                <label
                  htmlFor="license-upload"
                  className={`flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-md border-2 border-dashed cursor-pointer transition-all hover:border-primary ${
                    errors.license ? "border-destructive" : "border-input"
                  }`}
                >
                  <Upload className="w-5 h-5" />
                  <span className="text-sm">
                    {fileName || t("fields.clickToUpload")}
                  </span>
                </label>
              </div>
              {fileName && (
                <div className="mt-2 flex items-center justify-between bg-secondary/30 p-2 rounded-md">
                  <span className="text-sm">{fileName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLicenseFile(null);
                      setFileName("");
                    }}
                    className="p-1 hover:bg-red-100 rounded"
                  >
                    <X className="w-4 h-4 text-destructive" />
                  </button>
                </div>
              )}
              {errors.license && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.license}
                </p>
              )}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold mb-6">{t("steps.2")}</h2>
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.landline")}
              </label>
              <input
                type="tel"
                value={formData.landlineNumber}
                onChange={(e) => handleChange("landlineNumber", e.target.value)}
                className={`auth-input ${
                  errors.landlineNumber ? "border-destructive" : ""
                }`}
                placeholder="+971 4 123 4567"
              />
              {errors.landlineNumber && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.landlineNumber}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.mobile")}
              </label>
              <input
                type="tel"
                value={formData.mobileNumber}
                onChange={(e) => handleChange("mobileNumber", e.target.value)}
                className={`auth-input ${
                  errors.mobileNumber ? "border-destructive" : ""
                }`}
                placeholder="+971 50 123 4567"
              />
              {errors.mobileNumber && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.mobileNumber}
                </p>
              )}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold mb-6">{t("steps.3")}</h2>
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.email")}
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                className={`auth-input ${
                  errors.email ? "border-destructive" : ""
                }`}
                placeholder="office@example.com"
              />
              {errors.email && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.password")}
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
                className={`auth-input ${
                  errors.password ? "border-destructive" : ""
                }`}
                placeholder={t("fields.password")}
              />
              {errors.password && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.password}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.confirmPassword")}
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={(e) =>
                  handleChange("confirmPassword", e.target.value)
                }
                className={`auth-input ${
                  errors.confirmPassword ? "border-destructive" : ""
                }`}
                placeholder={t("fields.confirmPassword")}
              />
              {errors.confirmPassword && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="showPassword"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="w-4 h-4 cursor-pointer"
              />
              <label htmlFor="showPassword" className="text-sm cursor-pointer">
                {t("fields.showPassword")}
              </label>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Checkbox
                id="terms"
                checked={termsAccepted}
                className="border border-gray-300 shadow-none"
                onCheckedChange={() => setShowTermsModal(true)}
                onClick={(e) => {
                  e.preventDefault(); // Prevent direct checking, force modal
                  setShowTermsModal(true);
                }}
              />
              <label
                htmlFor="terms"
                className={`text-sm font-medium leading-none cursor-pointer hover:text-primary transition-colors ${
                  errors.terms ? "text-destructive font-bold" : ""
                }`}
                onClick={() => setShowTermsModal(true)}
              >
                {t("fields.terms")}
              </label>
            </div>
            {errors.terms && (
              <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                <AlertCircle className="w-3 h-3" />
                {errors.terms}
              </p>
            )}
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold mb-6">{t("steps.4")}</h2>
            <div className="text-center">
              <p className="text-muted-foreground mb-4">
                {t("fields.verificationCode", { email: formData.email })}
              </p>
              <input
                type="text"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="auth-input text-center tracking-widest text-lg"
                placeholder="CODE"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="auth-container">
      <Card className="auth-card">
        <div className="mb-8 text-center">
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors mb-6"
          >
            <ArrowRight className="w-6 h-6" />
            <span>{tLogin("back")}</span>
          </Link>
          <h1 className="text-3xl font-bold mb-2">{t("title")}</h1>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div key={i} className="flex flex-col items-center flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-medium text-sm transition-all ${
                    i < step
                      ? "bg-primary text-primary-foreground"
                      : i === step - 1
                      ? "bg-primary text-primary-foreground border-2 border-primary"
                      : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {i < step - 1 ? <CheckCircle2 className="w-6 h-6" /> : i + 1}
                </div>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">
            {t("stepOf", { current: step, total: totalSteps })}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (e.key === "Enter" && step < 3) {
              e.preventDefault();
              handleNext();
            }
          }}
          className="space-y-6"
        >
          {renderStep()}

          {/* Action Buttons */}
          <div className="flex gap-3 mt-8">
            {step > 1 && (
              <Button
                type="button"
                onClick={handlePrevious}
                variant="outline"
                className="flex-1 bg-transparent"
              >
                {t("prev")}
              </Button>
            )}
            {step < 3 ? (
              <Button
                type="button"
                onClick={handleNext}
                className="flex-1 bg-primary"
              >
                {t("next")}
              </Button>
            ) : step === 3 ? (
              <Button
                type="button"
                onClick={handleRegister}
                disabled={isLoading}
                className="flex-1 bg-primary"
              >
                {isLoading ? tLogin("processing") : t("register")}
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-primary"
              >
                {isLoading ? tLogin("verifying") : t("confirmAndFinish")}
              </Button>
            )}
          </div>
        </form>

        {/* Already Have Account */}
        <div className="text-center mt-6 text-sm text-muted-foreground">
          {t("alreadyHaveAccount")}{" "}
          <Link
            href="/auth/login"
            className="text-primary hover:underline font-medium"
          >
            {tLogin("loginButton")}
          </Link>
        </div>
      </Card>

      <TermsModal
        open={showTermsModal}
        onOpenChange={setShowTermsModal}
        onAgree={() => setTermsAccepted(true)}
      />
    </div>
  );
}
