"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { api, type ApiError } from "@/lib/api";
import { useTranslations } from "next-intl";

interface FormData {
  email: string;
}

interface Errors {
  [key: string]: string;
}

export default function ForgotPasswordPage() {
  const [formData, setFormData] = useState<FormData>({
    email: "",
  });

  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const t = useTranslations("Auth.ForgotPassword");
  const tErrors = useTranslations("Auth.Login.errors");
  const tLogin = useTranslations("Auth.Login");

  const validateForm = (): boolean => {
    const newErrors: Errors = {};

    if (!formData.email.trim()) newErrors.email = tErrors("emailRequired");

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

    setIsLoading(true);

    try {
      // Call backend API
      await api.forgotPassword(formData.email);

      toast.success(t("toastSuccess"), {
        description: tLogin("verificationPrompt"),
      });

      // Redirect to login page
      setTimeout(() => {
        router.push("/auth/login");
      }, 2000);
    } catch (error) {
      const apiError = error as ApiError;
      toast.error(t("toastError"), {
        description: apiError.message || tLogin("errors.loginFailed"),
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
      <Card className="auth-card max-w-md">
        <div className="mb-8 text-center">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors mb-6"
          >
            <ArrowRight className="w-6 h-6" />
            <span>{tLogin("back")}</span>
          </Link>
          <h1 className="text-3xl font-bold mb-2">{t("title")}</h1>
          <p className="text-muted-foreground">{t("description")}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              {t("emailLabel")}
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => {
                setFormData({
                  ...formData,
                  email: e.target.value,
                });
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

          <Button
            type="submit"
            disabled={isLoading}
            className="auth-button bg-primary text-primary-foreground hover:bg-primary/90 mt-6"
          >
            {isLoading ? t("processing") : t("sendLink")}
          </Button>
        </form>

        {/* Back to Login */}
        <div className="text-center mt-6 text-sm text-muted-foreground">
          {t("rememberPassword")}{" "}
          <Link
            href="/auth/login"
            className="text-primary hover:underline font-medium"
          >
            {tLogin("loginButton")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
