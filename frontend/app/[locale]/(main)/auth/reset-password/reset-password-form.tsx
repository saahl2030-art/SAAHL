"use client";

import type React from "react";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api, type ApiError } from "@/lib/api";
import { useTranslations } from "next-intl";

interface FormData {
  password: string;
  confirmPassword: string;
}

interface Errors {
  [key: string]: string;
}

export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useTranslations("Auth.ResetPassword");
  const tErrors = useTranslations("Auth.Signup.errors");
  const tLogin = useTranslations("Auth.Login");

  const [formData, setFormData] = useState<FormData>({
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [uid, setUid] = useState("");
  const [token, setToken] = useState("");

  useEffect(() => {
    // Extract uid and token from URL parameters
    const uidParam = searchParams.get("uid");
    const tokenParam = searchParams.get("token");

    if (uidParam && tokenParam) {
      setUid(uidParam);
      setToken(tokenParam);
    } else {
      toast.error(t("errors.invalidLink"), {
        description: t("errors.invalidLinkDesc"),
      });
    }
  }, [searchParams, t]);

  const validateForm = (): boolean => {
    const newErrors: Errors = {};

    if (!formData.password) newErrors.password = tErrors("passwordRequired");
    if (formData.password.length < 8) {
      newErrors.password = tErrors("passwordLength");
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = tErrors("passwordsMismatch");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error(tErrors("invalidData"), {
        description: tErrors("invalidDataDesc"),
      });
      return;
    }

    if (!uid || !token) {
      toast.error(t("errors.invalidLink"), {
        description: t("errors.invalidLinkDesc"),
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.resetPassword({
        uid,
        token,
        password: formData.password,
        password2: formData.confirmPassword,
      });

      setIsSubmitted(true);
      toast.success(t("successTitle"), {
        description: response.message,
      });
    } catch (error) {
      const apiError = error as ApiError;
      toast.error(t("errors.updateFailed"), {
        description: apiError.message || t("errors.updateFailedDesc"),
      });

      // Handle specific field errors
      if (apiError.errors) {
        const newErrors: Errors = {};
        Object.entries(apiError.errors).forEach(([key, messages]) => {
          if (Array.isArray(messages)) {
            newErrors[key] = messages[0];
          }
        });
        setErrors(newErrors);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card max-w-md">
        <div className="mb-8 text-center">
          {!isSubmitted && (
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors mb-6"
            >
              <ArrowRight className="w-6 h-6" />
              <span>{tLogin("back")}</span>
            </Link>
          )}
          <h1 className="text-3xl font-bold mb-2">{t("title")}</h1>
          <p className="text-muted-foreground">{t("description")}</p>
        </div>

        {!isSubmitted ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Password */}
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("newPassword")}
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) => {
                  setFormData({ ...formData, password: e.target.value });
                  if (errors.password) setErrors({ ...errors, password: "" });
                }}
                className={`auth-input ${
                  errors.password ? "border-destructive" : ""
                }`}
                placeholder={t("newPasswordPlaceholder")}
              />
              {errors.password && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("confirmPassword")}
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={formData.confirmPassword}
                onChange={(e) => {
                  setFormData({ ...formData, confirmPassword: e.target.value });
                  if (errors.confirmPassword)
                    setErrors({ ...errors, confirmPassword: "" });
                }}
                className={`auth-input ${
                  errors.confirmPassword ? "border-destructive" : ""
                }`}
                placeholder={t("confirmPasswordPlaceholder")}
              />
              {errors.confirmPassword && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Show Password */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="showPassword"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="w-4 h-4 cursor-pointer"
              />
              <label htmlFor="showPassword" className="text-sm cursor-pointer">
                {tLogin("showPassword")}
              </label>
            </div>

            {/* Password Requirements */}
            <div className="bg-secondary/30 p-4 rounded-md">
              <p className="text-sm font-medium mb-2">
                {t("passwordRequirements")}
              </p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>{t("reqLength")}</li>
                <li>{t("reqComplexity")}</li>
              </ul>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="auth-button bg-primary text-primary-foreground hover:bg-primary/90 mt-6"
            >
              {isLoading ? tLogin("processing") : t("updateButton")}
            </Button>
          </form>
        ) : (
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <CheckCircle2 className="w-16 h-16 text-primary animate-in bounce-in" />
            </div>
            <div>
              <p className="text-lg font-semibold mb-2">{t("successTitle")}</p>
              <p className="text-muted-foreground">{t("successMessage")}</p>
            </div>

            <Link href="/auth/login" className="block">
              <Button className="auth-button bg-primary text-primary-foreground hover:bg-primary/90 w-full">
                {t("goToLogin")}
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
