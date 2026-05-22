"use client";

import { useState, useEffect } from "react";
import { searchMaids, MaidListItem } from "@/lib/api/maids";
import { useTranslations } from "next-intl";
import {
  Search,
  MapPin,
  Users,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter } from "next/navigation";

const NATIONALITIES = [
  { id: "philippines", value: "الفلبين" },
  { id: "indonesia", value: "إندونيسيا" },
  { id: "sri-lanka", value: "سريلانكا" },
  { id: "ethiopia", value: "إثيوبيا" },
];
const EXPERIENCE_LEVELS = [
  { id: "0-2", value: "0 - 2 سنة" },
  { id: "3-5", value: "3 - 5 سنوات" },
  { id: "5plus", value: "5+ سنوات" },
];

const MOCK_MAIDS = [
  {
    id: 1,
    name: "ماريا",
    office: "Elite Recruitment Agency",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop",
    nationality: "الفلبين",
    age: 32,
    experience: 6,
    featured: true,
  },
  {
    id: 2,
    name: "فاطمة",
    office: "Helping Hands Co.",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
    nationality: "إندونيسيا",
    age: 28,
    experience: 4,
    featured: false,
  },
  {
    id: 3,
    name: "كوماري",
    office: "Best Maids UAE",
    avatar:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop",
    nationality: "سريلانكا",
    age: 35,
    experience: 10,
    featured: false,
  },
  {
    id: 4,
    name: "أبيراش",
    office: "Quality Helpers",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop",
    nationality: "إثيوبيا",
    age: 25,
    experience: 2,
    featured: false,
  },
];

const itemsPerPage = 4;

export default function SearchPage() {
  const router = useRouter();
  const t = useTranslations("Dashboard.Sponsor.Search");

  const [selectedNationalities, setSelectedNationalities] = useState<string[]>(
    []
  );
  const [selectedExperience, setSelectedExperience] = useState<string>("");
  const [selectedEmirate, setSelectedEmirate] = useState("");
  const [sortBy, setSortBy] = useState("relevance");
  const [currentPage, setCurrentPage] = useState(1);
  const [maids, setMaids] = useState<MaidListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalResults, setTotalResults] = useState(0);

  useEffect(() => {
    const fetchMaids = async () => {
      setIsLoading(true);
      try {
        let minExp, maxExp;
        if (selectedExperience === "0 - 2 سنة") {
          minExp = 0;
          maxExp = 2;
        } else if (selectedExperience === "3 - 5 سنوات") {
          minExp = 3;
          maxExp = 5;
        } else if (selectedExperience === "5+ سنوات") {
          minExp = 5;
        }

        const response = await searchMaids({
          nationality:
            selectedNationalities.length > 0
              ? selectedNationalities
              : undefined,
          emirate: selectedEmirate || undefined,
          min_experience: minExp,
          max_experience: maxExp,
          sort_by: sortBy,
          page: currentPage,
          pageSize: itemsPerPage,
        });

        setMaids(response.results);
        setTotalResults(response.count);
      } catch (error) {
        console.error("Failed to fetch maids", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMaids();
  }, [
    selectedNationalities,
    selectedExperience,
    selectedEmirate,
    sortBy,
    currentPage,
  ]);

  const toggleNationality = (nationality: string) => {
    setSelectedNationalities((prev) =>
      prev.includes(nationality)
        ? prev.filter((n) => n !== nationality)
        : [...prev, nationality]
    );
    setCurrentPage(1); // Reset to first page on filter change
  };

  const handleFilterChange = (setter: any, value: any) => {
    setter(value);
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(totalResults / itemsPerPage);

  const resetFilters = () => {
    setSelectedNationalities([]);
    setSelectedExperience("");
    setSelectedEmirate("");
    setCurrentPage(1);
    setSortBy("relevance");
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Main Content */}
      <div className="flex-1 space-y-6 max-w-7xl mx-auto w-full">
        {/* Header Section */}
        <div className="mb-8 sm:mb-12">
          <h1 className="text-2xl sm:text-4xl font-bold mb-2">
            {t("header.title")}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-lg">
            {t("header.desc")}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8">
          {/* Sidebar Filters */}
          <div className="lg:col-span-1">
            <Card className="sticky top-20">
              <CardContent className="p-4 sm:p-6 space-y-6">
                <h2 className="text-base sm:text-lg font-bold">
                  {t("filters.title")}
                </h2>

                {/* Emirate Filter */}
                <div className="space-y-3">
                  <label className="font-semibold text-sm">
                    {t("filters.emirate")}
                  </label>
                  <select
                    value={selectedEmirate}
                    onChange={(e) =>
                      handleFilterChange(setSelectedEmirate, e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-md border border-gray-300 shadow-none bg-background text-sm"
                  >
                    <option value="">{t("filters.selectEmirate")}</option>
                    <option value="dubai">{t("filters.emirates.dubai")}</option>
                    <option value="abu-dhabi">
                      {t("filters.emirates.abu-dhabi")}
                    </option>
                    <option value="sharjah">
                      {t("filters.emirates.sharjah")}
                    </option>
                    <option value="ajman">{t("filters.emirates.ajman")}</option>
                    <option value="umm-al-quwain">
                      {t("filters.emirates.umm-al-quwain")}
                    </option>
                    <option value="ras-al-khaimah">
                      {t("filters.emirates.ras-al-khaimah")}
                    </option>
                    <option value="fujairah">
                      {t("filters.emirates.fujairah")}
                    </option>
                  </select>
                </div>

                {/* Nationality Filter */}
                <div className="space-y-3">
                  <label className="font-semibold text-sm">
                    {t("filters.nationality")}
                  </label>
                  <div className="space-y-2">
                    {NATIONALITIES.map((nationality) => (
                      <div
                        key={nationality.id}
                        className="flex items-center gap-2"
                      >
                        <Checkbox
                          id={nationality.id}
                          checked={selectedNationalities.includes(
                            nationality.value
                          )}
                          onCheckedChange={() =>
                            toggleNationality(nationality.value)
                          }
                        />
                        <label
                          htmlFor={nationality.id}
                          className="text-sm cursor-pointer"
                        >
                          {t(`filters.nationalities.${nationality.id}`)}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Experience Filter */}
                <div className="space-y-3">
                  <label className="font-semibold text-sm">
                    {t("filters.experienceLevel")}
                  </label>
                  <div className="space-y-2">
                    {EXPERIENCE_LEVELS.map((level) => (
                      <div key={level.id} className="flex items-center gap-2">
                        <input
                          type="radio"
                          id={level.id}
                          name="experience"
                          value={level.value}
                          checked={selectedExperience === level.value}
                          onChange={(e) =>
                            handleFilterChange(
                              setSelectedExperience,
                              e.target.value
                            )
                          }
                          className="cursor-pointer"
                        />
                        <label
                          htmlFor={level.id}
                          className="text-sm cursor-pointer"
                        >
                          {t(`filters.experienceLevels.${level.id}`)}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3 pt-4">
                  <Button
                    className="w-full bg-primary hover:bg-primary/90 text-white"
                    onClick={() => {
                      /* Trigger fetch is automatic via useEffect */
                    }}
                  >
                    <Search className="w-4 h-4 mr-2" />
                    {t("filters.search")}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full bg-transparent"
                    onClick={resetFilters}
                  >
                    {t("filters.reset")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results Section */}
          <div className="lg:col-span-3 space-y-6">
            {/* Results Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-muted-foreground text-sm sm:text-base">
                  {t("results.showing")}{" "}
                  <span className="font-bold text-foreground">
                    {totalResults}
                  </span>{" "}
                  {t("results.results")}
                </p>
              </div>
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <label className="text-sm whitespace-nowrap">
                  {t("results.sortBy")}
                </label>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    handleFilterChange(setSortBy, e.target.value)
                  }
                  className="px-3 py-2 rounded-md border border-input bg-background text-sm flex-1 sm:flex-none"
                >
                  <option value="relevance">
                    {t("results.sortOptions.relevance")}
                  </option>
                  <option value="experience">
                    {t("results.sortOptions.experience")}
                  </option>
                  <option value="recent">
                    {t("results.sortOptions.recent")}
                  </option>
                </select>
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : maids.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                <Search className="w-12 h-12 mb-4 opacity-20" />
                <p>{t("results.noResults")}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {maids.map((maid) => (
                  <Card
                    key={maid.id}
                    className="overflow-hidden transition-all hover:shadow-lg"
                  >
                    <CardContent className="p-4 sm:p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1">
                          <img
                            src={maid.primary_photo || "/placeholder.svg"}
                            alt={maid.full_name}
                            className="w-16 h-16 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="text-base sm:text-lg font-bold truncate">
                                {maid.full_name}
                              </h3>
                              {maid.maid_type === "ABROAD" && (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] py-0 h-5 text-primary border-primary bg-primary/5"
                                >
                                  {t("results.maidCard.fromAbroad")}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-muted-foreground truncate">
                              {t("results.maidCard.from", {
                                office: maid.office_name,
                              })}
                            </p>
                            <div className="flex flex-col gap-2 mt-2 text-xs sm:text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span>{maid.nationality}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Users className="w-3 h-3 shrink-0" />
                                <span>
                                  {t("results.maidCard.age", {
                                    count: maid.age,
                                  })}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Briefcase className="w-3 h-3 shrink-0" />
                                <span>
                                  {t("results.maidCard.experienceYears", {
                                    count: maid.total_experience_years || 0,
                                  })}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        {/* Status Badge */}
                        <Badge
                          className={`whitespace-nowrap text-xs ${
                            maid.status === "AVAILABLE"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {maid.status === "AVAILABLE"
                            ? t("results.maidCard.available")
                            : maid.status}
                        </Badge>
                      </div>

                      <Button
                        variant="outline"
                        className="w-full bg-secondary hover:bg-secondary/80 text-sm"
                        onClick={() =>
                          router.push(`/dashboard/sponsor/maid/${maid.id}`)
                        }
                      >
                        {t("results.maidCard.viewProfile")}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-1 sm:gap-2 mt-8 flex-wrap">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className="w-8 h-8 sm:w-10 sm:h-10"
                >
                  <ChevronRight className="w-6 h-6" />
                </Button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => {
                    // Show limited pages (first, last, current, adjacent)
                    // Simple logic for now: show all if small, or implement complex pagination logic
                    // The existing code showed all. Let's keep it simple for now or limit if too many
                    if (
                      totalPages > 7 &&
                      page !== 1 &&
                      page !== totalPages &&
                      Math.abs(page - currentPage) > 1
                    ) {
                      if (Math.abs(page - currentPage) === 2) {
                        return (
                          <span key={page} className="px-1">
                            ...
                          </span>
                        );
                      }
                      return null;
                    }

                    return (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                        className={`w-8 h-8 sm:w-10 sm:h-10 text-xs sm:text-sm ${
                          currentPage === page
                            ? "bg-primary hover:bg-primary/90"
                            : ""
                        }`}
                      >
                        {page}
                      </Button>
                    );
                  }
                )}

                <Button
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="w-8 h-8 sm:w-10 sm:h-10"
                >
                  <ChevronLeft className="w-6 h-6" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
