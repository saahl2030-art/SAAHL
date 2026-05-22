"use client";

import type React from "react";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { api, authHelpers, type ApiError } from "@/lib/api";
import { useTranslations } from "next-intl";

interface FormData {
  email: string;
  password: string;
}

interface Errors {
  [key: string]: string;
}

export default function LoginPage() {
  const router = useRouter();
  const t = useTranslations("Auth.Login");
  const [formData, setFormData] = useState<FormData>({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");

  const validateForm = (): boolean => {
    const newErrors: Errors = {};

    if (!formData.email.trim()) newErrors.email = t("errors.emailRequired");
    if (!formData.password) newErrors.password = t("errors.passwordRequired");

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error(t("errors.invalidData"), {
        description: t("errors.invalidDataDesc"),
      });
      return;
    }

    setIsLoading(true);

    try {
      // Call backend API
      const response = await api.login({
        email: formData.email,
        password: formData.password,
      });

      if (response.requires_verification) {
        setShowVerification(true);
        toast.success(t("toastVerificationSent"), {
          description: t("verificationPrompt"),
        });
      } else if (response.user && response.token) {
        // Save authentication data
        authHelpers.saveAuth(response.token, response.user);

        toast.success(t("toastLoginSuccess"), {
          description: `${t("welcomeBack")} ${response.user.first_name}`,
        });

        // Redirect based on role
        setTimeout(() => {
          if (response.user?.role === "OFFICE") {
            router.push("/dashboard/office");
          } else if (response.user?.role === "SPONSOR") {
            router.push("/dashboard/sponsor");
          } else {
            router.push("/dashboard");
          }
        }, 500);
      }
    } catch (error) {
      const apiError = error as ApiError;
      toast.error(t("errors.loginFailed"), {
        description: apiError.message || t("errors.loginFailed"),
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

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verificationCode) {
      toast.error(t("errors.invalidCode"));
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.verifyEmail(formData.email, verificationCode);
      if (response.user && response.token) {
        authHelpers.saveAuth(response.token, response.user);
        toast.success(t("toastVerificationSuccess"));
        setTimeout(() => {
          if (response.user?.role === "OFFICE") {
            router.push("/dashboard/office");
          } else if (response.user?.role === "SPONSOR") {
            router.push("/dashboard/sponsor");
          } else {
            router.push("/dashboard");
          }
        }, 500);
      }
    } catch (error) {
      toast.error(t("errors.verifyFailed"), {
        description: t("errors.invalidCode"),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <Card className="auth-card max-w-md">
        <div className="mb-8 text-center">
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors mb-6"
          >
            <ArrowRight className="w-6 h-6" />
            <span>{t("back")}</span>
          </Link>
          <h1 className="text-3xl font-bold mb-2">{t("title")}</h1>
          <p className="text-muted-foreground">
            {showVerification ? t("verificationPrompt") : t("welcomeBack")}
          </p>
        </div>

        {showVerification ? (
          <form onSubmit={handleVerificationSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("code")}
              </label>
              <input
                type="text"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="auth-input text-center tracking-widest text-lg"
                placeholder="CODE"
              />
            </div>
            <Button
              type="submit"
              disabled={isLoading}
              className="auth-button bg-primary w-full mt-6"
            >
              {isLoading ? t("verifying") : t("confirm")}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("email")}
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (errors.email) setErrors({ ...errors, email: "" });
                }}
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

            {/* Password */}
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("password")}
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
                placeholder={t("password")}
              />
              {errors.password && (
                <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.password}
                </p>
              )}
            </div>

            {/* Show Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="showPassword"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="w-4 h-4 cursor-pointer"
                />
                <label
                  htmlFor="showPassword"
                  className="text-sm cursor-pointer"
                >
                  {t("showPassword")}
                </label>
              </div>
            </div>

            {/* Forgot Password Link */}
            <Link
              href="/auth/forgot-password"
              className="text-sm text-primary hover:underline block"
            >
              {t("forgotPassword")}
            </Link>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="auth-button bg-primary text-primary-foreground hover:bg-primary/90 mt-6"
            >
              {isLoading ? t("processing") : t("loginButton")}
            </Button>
          </form>
        )}

        {/* Sign Up Link */}
        <div className="text-center mt-6 text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link
            href="/auth"
            className="text-primary hover:underline font-medium"
          >
            {t("createAccount")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
