"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { useTranslations } from "next-intl";

type FormData = {
  familySize: string;
  hasChildren: string;
  childrenAges: string[];
  homeType: string;
  specialNeeds: string[];
  additionalDetails: string;
};

export default function AISearchPage() {
  const t = useTranslations("Dashboard.Sponsor.AISearch");
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const steps = [
    {
      id: 1,
      title: t("steps.family.title"),
      description: t("steps.family.description"),
    },
    {
      id: 2,
      title: t("steps.home.title"),
      description: t("steps.home.description"),
    },
    {
      id: 3,
      title: t("steps.service.title"),
      description: t("steps.service.description"),
    },
  ];
  const [formData, setFormData] = useState<FormData>({
    familySize: "",
    hasChildren: "",
    childrenAges: [],
    homeType: "",
    specialNeeds: [],
    additionalDetails: "",
  });

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    } else {
      // Serialize form data and navigate to results
      const searchParams = new URLSearchParams();
      searchParams.set("data", JSON.stringify(formData));
      router.push(
        `/dashboard/sponsor/ai-search/results?${searchParams.toString()}`
      );
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      router.back();
    }
  };

  const toggleSpecialNeed = (need: string) => {
    setFormData((prev) => ({
      ...prev,
      specialNeeds: prev.specialNeeds.includes(need)
        ? prev.specialNeeds.filter((n) => n !== need)
        : [...prev.specialNeeds, need],
    }));
  };

  const toggleChildAge = (age: string) => {
    setFormData((prev) => ({
      ...prev,
      childrenAges: prev.childrenAges.includes(age)
        ? prev.childrenAges.filter((a) => a !== age)
        : [...prev.childrenAges, age],
    }));
  };

  const progressPercentage = (currentStep / steps.length) * 100;

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 space-y-6 max-w-2xl mx-auto w-full">
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex justify-between mb-4 gap-2">
            {steps.map((step) => (
              <div
                key={step.id}
                className={`flex-1 text-center text-xs sm:text-sm ${
                  currentStep >= step.id
                    ? "text-primary"
                    : "text-muted-foreground"
                }`}
              >
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center mx-auto mb-1 sm:mb-2 font-semibold text-xs sm:text-sm ${
                    currentStep >= step.id
                      ? "bg-primary text-white"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {currentStep > step.id ? (
                    <CheckCircle className="w-6 h-6" />
                  ) : (
                    step.id
                  )}
                </div>
                <p className="hidden sm:block text-xs font-semibold">
                  {step.title}
                </p>
              </div>
            ))}
          </div>
          <Progress value={progressPercentage} className="h-2" />
        </div>

        {/* Form Content */}
        <Card>
          <CardHeader className="pt-4 sm:pt-6">
            <CardTitle className="text-lg sm:text-2xl">
              {steps[currentStep - 1]?.title}
            </CardTitle>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {steps[currentStep - 1]?.description}
            </p>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-6">
            {currentStep === 1 && (
              <div className="space-y-6">
                {/* Family Size */}
                <div className="space-y-3">
                  <label className="font-semibold text-sm sm:text-base">
                    {t("form.familySize.label")}
                  </label>
                  <RadioGroup
                    value={formData.familySize}
                    onValueChange={(v) =>
                      setFormData({ ...formData, familySize: v })
                    }
                  >
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="1-2" id="family-1" />
                      <label
                        htmlFor="family-1"
                        className="cursor-pointer text-sm"
                      >
                        {t("form.familySize.options.small")}
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="3-4" id="family-2" />
                      <label
                        htmlFor="family-2"
                        className="cursor-pointer text-sm"
                      >
                        {t("form.familySize.options.medium")}
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="5+" id="family-3" />
                      <label
                        htmlFor="family-3"
                        className="cursor-pointer text-sm"
                      >
                        {t("form.familySize.options.large")}
                      </label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Children */}
                <div className="space-y-3">
                  <label className="font-semibold text-sm sm:text-base">
                    {t("form.hasChildren.label")}
                  </label>
                  <RadioGroup
                    value={formData.hasChildren}
                    onValueChange={(v) =>
                      setFormData({ ...formData, hasChildren: v })
                    }
                  >
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="yes" id="children-yes" />
                      <label
                        htmlFor="children-yes"
                        className="cursor-pointer text-sm"
                      >
                        {t("form.hasChildren.yes")}
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="no" id="children-no" />
                      <label
                        htmlFor="children-no"
                        className="cursor-pointer text-sm"
                      >
                        {t("form.hasChildren.no")}
                      </label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Children Ages */}
                {formData.hasChildren === "yes" && (
                  <div className="space-y-3 p-3 sm:p-4 rounded-lg bg-secondary/50">
                    <label className="font-semibold text-sm">
                      {t("form.childrenAges.label")}
                    </label>
                    <div className="space-y-2">
                      {[
                        { id: "0-3 سنوات", key: "age0_3" },
                        { id: "4-6 سنوات", key: "age4_6" },
                        { id: "7-12 سنة", key: "age7_12" },
                        { id: "13+ سنة", key: "age13_plus" },
                      ].map((age) => (
                        <div key={age.id} className="flex items-center gap-2">
                          <Checkbox
                            id={age.id}
                            checked={formData.childrenAges.includes(age.id)}
                            onCheckedChange={() => toggleChildAge(age.id)}
                          />
                          <label
                            htmlFor={age.id}
                            className="cursor-pointer text-sm"
                          >
                            {t(`form.childrenAges.options.${age.key}`)}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-6">
                {/* Home Type */}
                <div className="space-y-3">
                  <label className="font-semibold text-sm sm:text-base">
                    {t("form.homeType.label")}
                  </label>
                  <RadioGroup
                    value={formData.homeType}
                    onValueChange={(v) =>
                      setFormData({ ...formData, homeType: v })
                    }
                  >
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="villa" id="villa" />
                      <label htmlFor="villa" className="cursor-pointer text-sm">
                        {t("form.homeType.options.villa")}
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="apartment" id="apartment" />
                      <label
                        htmlFor="apartment"
                        className="cursor-pointer text-sm"
                      >
                        {t("form.homeType.options.apartment")}
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="penthouse" id="penthouse" />
                      <label
                        htmlFor="penthouse"
                        className="cursor-pointer text-sm"
                      >
                        {t("form.homeType.options.penthouse")}
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <RadioGroupItem value="townhouse" id="townhouse" />
                      <label
                        htmlFor="townhouse"
                        className="cursor-pointer text-sm"
                      >
                        {t("form.homeType.options.townhouse")}
                      </label>
                    </div>
                  </RadioGroup>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-6">
                {/* Special Needs */}
                <div className="space-y-3">
                  <label className="font-semibold text-sm sm:text-base">
                    {t("form.specialNeeds.label")}
                  </label>
                  <div className="space-y-2">
                    {[
                      { id: "cooking", key: "cooking" },
                      { id: "childcare", key: "childcare" },
                      { id: "elderly", key: "elderly" },
                      { id: "laundry", key: "laundry" },
                      { id: "cleaning", key: "cleaning" },
                    ].map((need) => (
                      <div key={need.id} className="flex items-center gap-2">
                        <Checkbox
                          id={need.id}
                          checked={formData.specialNeeds.includes(need.id)}
                          onCheckedChange={() => toggleSpecialNeed(need.id)}
                        />
                        <label
                          htmlFor={need.id}
                          className="cursor-pointer text-sm"
                        >
                          {t(`form.specialNeeds.options.${need.key}`)}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Additional Preferences - ADDED */}
                <div className="space-y-3">
                  <label className="font-semibold text-sm sm:text-base">
                    {t("form.additionalDetails.label")}
                  </label>
                  <textarea
                    value={formData.additionalDetails}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        additionalDetails: e.target.value,
                      })
                    }
                    placeholder={t("form.additionalDetails.placeholder")}
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex gap-2 sm:gap-3 pt-6 border-t">
              <Button
                variant="outline"
                onClick={handleBack}
                className="flex-1 bg-transparent text-xs sm:text-base"
              >
                {t("buttons.back")}
              </Button>
              <Button
                onClick={handleNext}
                className="flex-1 bg-primary hover:bg-primary/90 text-xs sm:text-base"
              >
                {currentStep === steps.length
                  ? t("buttons.showResults")
                  : t("buttons.next")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
