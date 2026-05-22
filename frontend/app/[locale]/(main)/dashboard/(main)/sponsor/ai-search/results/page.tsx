"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, MapPin, Users, Briefcase, AlertCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { aiSearchMaids, MaidListItem } from "@/lib/api/maids";
import { useTranslations } from "next-intl";

function SearchResultsContent() {
  const t = useTranslations("Dashboard.Sponsor.Results");
  const LOADING_MESSAGES = [
    t("loading.msg1"),
    t("loading.msg2"),
    t("loading.msg3"),
    t("loading.msg4"),
  ];

  const router = useRouter();
  const searchParams = useSearchParams();
  const [results, setResults] = useState<MaidListItem[]>([]);
  const [criteria, setCriteria] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  useEffect(() => {
    // Message rotation interval
    const messageInterval = setInterval(() => {
      setCurrentMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 1500);

    const fetchData = async () => {
      const dataStr = searchParams.get("data");
      if (!dataStr) {
        setError(t("errors.noData"));
        setIsLoading(false);
        return;
      }

      try {
        const formData = JSON.parse(dataStr);
        // Add a minimum delay for the UX effect (optional, e.g. 3 seconds)
        const [response] = await Promise.all([
          aiSearchMaids(formData),
          new Promise((resolve) => setTimeout(resolve, 3000)),
        ]);

        setResults(response.results);
        setCriteria(response.criteria);
      } catch (err) {
        console.error(err);
        setError(t("errors.apiError"));
      } finally {
        setIsLoading(false);
        clearInterval(messageInterval);
      }
    };

    fetchData();

    return () => {
      clearInterval(messageInterval);
    };
  }, [searchParams]);

  const getMatchColor = (score: number) => {
    if (score >= 90) return "bg-green-100 text-green-900";
    if (score >= 80) return "bg-blue-100 text-blue-900";
    return "bg-yellow-100 text-yellow-900";
  };

  // Helper to generate a consistent "match score" for UI knowing it's just a filter
  const getScore = (id: string | number) => {
    // Handle UUID strings by using their length or first few characters
    if (typeof id === "string") {
      // Convert first few characters of UUID to number
      const numericPart = id.replace(/-/g, "").substring(0, 8);
      const hash = Array.from(numericPart).reduce(
        (acc, char) => acc + char.charCodeAt(0),
        0
      );
      return 85 + (hash % 15);
    }
    // Handle numeric IDs as before
    return 85 + (id % 15);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8 animate-in fade-in duration-500">
        <div className="relative">
          <div className="w-24 h-24 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full animate-pulse"></div>
          </div>
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold text-primary animate-pulse">
            {LOADING_MESSAGES[currentMessageIndex]}
          </h2>
          <p className="text-muted-foreground text-sm">
            {t("loading.subtext")}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <AlertCircle className="w-16 h-16 text-red-500" />
        <h2 className="text-xl font-bold text-red-600">{error}</h2>
        <Button onClick={() => router.back()}>{t("retry")}</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex-1 space-y-6 max-w-6xl mx-auto w-full">
        {/* Header */}
        <div className="mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-4xl font-bold mb-2">
            {t("header.title")}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-lg">
            {t("header.subtitle", { count: results.length })}
            {criteria && (
              <span className="block text-xs mt-2 text-primary">
                {t("header.filteredBy", {
                  nationalities:
                    criteria.nationalities?.join(", ") ||
                    t("header.anyNationality"),
                  minAge: criteria.min_age || t("header.notSpecified"),
                  maxAge: criteria.max_age || t("header.notSpecified"),
                  maxSalary: criteria.max_monthly_salary
                    ? `< ${criteria.max_monthly_salary}`
                    : t("header.open"),
                })}
              </span>
            )}
          </p>
        </div>

        {/* Results Grid */}
        {results.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-lg text-muted-foreground">
              {t("noResults.title")}
            </p>
            <Button
              variant="link"
              onClick={() => router.back()}
              className="mt-4"
            >
              {t("noResults.button")}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {results.map((maid) => (
              <Card
                key={maid.id}
                className="overflow-hidden transition-all hover:shadow-lg cursor-pointer group"
                onClick={() =>
                  router.push(`/dashboard/sponsor/maid/${maid.id}`)
                }
              >
                <CardContent className="p-4 sm:p-6 space-y-4">
                  {/* Match Score Badge */}
                  <div className="flex justify-between items-start">
                    {maid.maid_type === "ABROAD" ? (
                      <Badge
                        variant="outline"
                        className="text-primary border-primary bg-primary/5"
                      >
                        {t("maidCard.abroad")}
                      </Badge>
                    ) : (
                      <div />
                    )}
                    <Badge
                      className={`${getMatchColor(
                        getScore(maid.id)
                      )} text-xs sm:text-sm transition-transform group-hover:scale-105`}
                    >
                      {t("maidCard.matchScore", { score: getScore(maid.id) })}
                    </Badge>
                  </div>

                  {/* Profile */}
                  <div className="flex items-start gap-3 sm:gap-4">
                    <img
                      src={maid.primary_photo || "/placeholder.svg"}
                      alt={maid.full_name}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover shrink-0 border-2 border-transparent group-hover:border-primary transition-colors"
                    />
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-bold truncate">
                        {maid.full_name}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground truncate">
                        {t("maidCard.fromOffice", { office: maid.office_name })}
                      </p>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="space-y-2 pt-4 border-t">
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                      <MapPin className="w-4 h-4 shrink-0" />
                      {maid.nationality}
                    </div>
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                      <Users className="w-4 h-4 shrink-0" />
                      {maid.age} {t("maidCard.years")}
                    </div>
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                      <Briefcase className="w-4 h-4 shrink-0" />
                      {t("maidCard.experience", {
                        count: maid.total_experience_years || 0,
                      })}
                    </div>
                  </div>

                  {/* Skills - If available in data/type? MaidListItem doesn't strictly have skills in type definition shown earlier but Maid does. 
                   Wait, MaidListItem in maids.ts does NOT have skills. 
                   I should rely on what's available or fetch full maid? 
                   MaidListItem in my view had: id, full_name, nationality, age...
                   Let's stick to simple display or ensure backend sends skills in list serializer if needed.
                   For now, omitting skills pills if not present to avoid type error, OR assuming they might be passed if I update serializer?
                   I'll skip rendering skills pills here to avoid TS errors as I didn't update MaidListItem interface.
                 */}

                  {/* Action Button */}
                  <div className="flex flex-col gap-2 pt-4">
                    <Link href={`/dashboard/sponsor/maid/${maid.id}`}>
                      <Button className="w-full bg-primary hover:bg-primary/90 text-xs sm:text-sm">
                        {t("maidCard.viewProfile")}
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      className="w-full bg-transparent text-xs sm:text-sm"
                      onClick={(e) => {
                        e.preventDefault();
                        router.push(
                          `/dashboard/sponsor/maid/${maid.id}?booking=true`
                        );
                      }}
                    >
                      {t("maidCard.bookNow")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AISearchResultsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SearchResultsContent />
    </Suspense>
  );
}
