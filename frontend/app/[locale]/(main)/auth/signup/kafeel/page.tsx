"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api, authHelpers, type ApiError } from "@/lib/api";
import { TermsModal } from "@/components/terms-modal";
import { Checkbox } from "@/components/ui/checkbox";
import { useTranslations } from "next-intl";

const EMIRATES = [
  "أبو ظبي",
  "دبي",
  "الشارقة",
  "عجمان",
  "أم القيوين",
  "رأس الخيمة",
  "الفجيرة",
];
const NATIONALITIES = [
  "سعودي",
  "إماراتي",
  "كويتي",
  "قطري",
  "بحريني",
  "عماني",
  "أجنبي",
];

interface FormData {
  fullName: string;
  emirate: string;
  area: string;
  phoneNumber: string;
  nationality: string;
  bankAccount: string;
  email: string;
  password: string;
  confirmPassword: string;
  emiratesId: string;
}

interface Errors {
  [key: string]: string;
}

export default function KafeelSignup() {
  const router = useRouter();
  const t = useTranslations("Auth.Signup.Kafeel");
  const tErrors = useTranslations("Auth.Signup.errors");
  const tLogin = useTranslations("Auth.Login");

  const [step, setStep] = useState(1);
  const totalSteps = 5;
  const [verificationCode, setVerificationCode] = useState("");

  const [formData, setFormData] = useState<FormData>({
    fullName: "",
    emirate: "",
    area: "",
    phoneNumber: "",
    nationality: "",
    bankAccount: "",
    email: "",
    password: "",
    confirmPassword: "",
    emiratesId: "",
  });

  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const validateStep = (stepNum: number): boolean => {
    const newErrors: Errors = {};

    if (stepNum === 1) {
      if (!formData.fullName.trim())
        newErrors.fullName = tErrors("fullNameRequired");
      if (!formData.emiratesId) {
        newErrors.emiratesId = tErrors("emiratesIdRequired");
      } else if (formData.emiratesId.length !== 15) {
        newErrors.emiratesId = tErrors("emiratesIdLength");
      }
    } else if (stepNum === 2) {
      if (!formData.emirate) newErrors.emirate = tErrors("emirateRequired");
      if (!formData.area.trim()) newErrors.area = tErrors("areaRequired");
    } else if (stepNum === 3) {
      if (!formData.phoneNumber.trim())
        newErrors.phoneNumber = tErrors("phoneRequired");
      if (!/^\d{10,}$/.test(formData.phoneNumber.replace(/\D/g, ""))) {
        newErrors.phoneNumber = tErrors("phoneInvalid");
      }
      if (!formData.nationality)
        newErrors.nationality = tErrors("nationalityRequired");
    } else if (stepNum === 4) {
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
      const [firstName, ...lastNameParts] = formData.fullName.trim().split(" ");
      const lastName = lastNameParts.join(" ") || firstName;

      const response = await api.register({
        username: `${formData.email.split("@")[0]}_${Date.now()}`,
        email: formData.email,
        password: formData.password,
        password2: formData.confirmPassword,
        first_name: firstName,
        last_name: lastName,
        role: "SPONSOR",
        emirate: formData.emirate,
        address: formData.area,
        iban: formData.bankAccount || "",
        emirates_id: formData.emiratesId,
        phone_number: formData.phoneNumber,
        nationality: formData.nationality,
      });

      if (response.requires_verification) {
        toast.success(t("toastVerificationSent"), {
          description: t("fields.verificationCode", { email: formData.email })
            .split(" ")
            .slice(0, 4)
            .join(" "),
        });
        setStep(5);
      } else {
        // Fallback for direct registration
        authHelpers.saveAuth(response.token!, response.user!);
        toast.success(t("toastSignupSuccess"));
        setTimeout(() => router.push("/dashboard/sponsor"), 500);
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
    if (step !== 5) return;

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
      setTimeout(() => router.push("/dashboard/sponsor"), 500);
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
                {t("fields.fullName")}
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => handleChange("fullName", e.target.value)}
                className={`auth-input ${
                  errors.fullName ? "border-destructive" : ""
                }`}
                placeholder={t("fields.fullName")}
              />
              {errors.fullName && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.emiratesId")}
              </label>
              <input
                type="text"
                value={formData.emiratesId || ""}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 15);
                  handleChange("emiratesId", val);
                }}
                className={`auth-input ${
                  errors.emiratesId ? "border-destructive" : ""
                }`}
                placeholder="784-xxxx-xxxxxxx-x"
                maxLength={15}
              />
              {errors.emiratesId && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.emiratesId}
                </p>
              )}
              <p
                className="text-xs text-muted-foreground mt-1 text-right"
                dir="auto"
              >
                {t("fields.emiratesIdHint")}
              </p>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold mb-6">{t("steps.2")}</h2>
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.emirate")}
              </label>
              <select
                value={formData.emirate}
                onChange={(e) => handleChange("emirate", e.target.value)}
                className={`auth-input ${
                  errors.emirate ? "border-destructive" : ""
                }`}
              >
                <option value="">{t("fields.selectEmirate")}</option>
                {EMIRATES.map((emirate) => (
                  <option key={emirate} value={emirate}>
                    {emirate}
                  </option>
                ))}
              </select>
              {errors.emirate && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.emirate}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.area")}
              </label>
              <input
                type="text"
                value={formData.area}
                onChange={(e) => handleChange("area", e.target.value)}
                className={`auth-input ${
                  errors.area ? "border-destructive" : ""
                }`}
                placeholder={t("fields.area")}
              />
              {errors.area && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.area}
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
                {t("fields.phone")}
              </label>
              <input
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) => handleChange("phoneNumber", e.target.value)}
                className={`auth-input ${
                  errors.phoneNumber ? "border-destructive" : ""
                }`}
                placeholder="+971 50 123 4567"
              />
              {errors.phoneNumber && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.phoneNumber}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.nationality")}
              </label>
              <select
                value={formData.nationality}
                onChange={(e) => handleChange("nationality", e.target.value)}
                className={`auth-input ${
                  errors.nationality ? "border-destructive" : ""
                }`}
              >
                <option value="">{t("fields.selectNationality")}</option>
                {NATIONALITIES.map((nat) => (
                  <option key={nat} value={nat}>
                    {nat}
                  </option>
                ))}
              </select>
              {errors.nationality && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.nationality}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("fields.bankAccount")}
              </label>
              <input
                type="text"
                value={formData.bankAccount}
                onChange={(e) => handleChange("bankAccount", e.target.value)}
                className="auth-input"
                placeholder={t("fields.bankAccount")}
              />
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold mb-6">{t("steps.4")}</h2>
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
                placeholder="example@email.com"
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
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold mb-6">{t("steps.5")}</h2>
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
            if (e.key === "Enter" && step < 4) {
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
            {step < 4 ? (
              <Button
                type="button"
                onClick={handleNext}
                className="flex-1 bg-primary"
              >
                {t("next")}
              </Button>
            ) : step === 4 ? (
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
