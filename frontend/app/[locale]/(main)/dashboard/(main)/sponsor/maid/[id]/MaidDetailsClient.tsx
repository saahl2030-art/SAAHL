"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Heart,
  MapPin,
  Briefcase,
  Phone,
  MessageSquare,
  Star,
  ChevronRight,
  Shield,
  Truck,
  Banknote,
  FileText,
  Clock,
  Globe,
  User,
  PlayCircle,
  Plane,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSearchParams, useRouter, useParams } from "next/navigation";
import {
  getMaid,
  Maid,
  searchMaids,
  MaidListItem,
  toggleMaidLike,
} from "@/lib/api/maids";
import { createReservation } from "@/lib/api/bookings";
import { MessageButton } from "@/components/message-button";
import { useTranslations } from "next-intl";

interface MaidDetailsClientProps {
  initialId: string;
}

export function MaidDetailsClient({ initialId }: MaidDetailsClientProps) {
  const params = useParams<{ id: string }>();
  const id = params.id || initialId;
  const [maid, setMaid] = useState<Maid | null>(null);
  const [relatedMaids, setRelatedMaids] = useState<MaidListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isLiked, setIsLiked] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const searchParams = useSearchParams();
  const showBookingModal = searchParams.get("booking") === "true";
  const [showBooking, setShowBooking] = useState(showBookingModal || false);
  const [showVideo, setShowVideo] = useState(false);
  const router = useRouter();
  const t = useTranslations("Dashboard.Sponsor.MaidDetails");

  useEffect(() => {
    const fetchMaid = async () => {
      if (!id) return;
      try {
        const data = await getMaid(parseInt(id));
        setMaid(data);
        setIsLiked(data.is_liked);
      } catch (err) {
        setError("Failed to load maid details");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMaid();
  }, [id]);

  useEffect(() => {
    const fetchRelated = async () => {
      if (maid && maid.office) {
        try {
          const response = await searchMaids({
            officeId: maid.office,
            pageSize: 4,
          });
          const related = response.results
            .filter((m) => m.id !== maid.id)
            .slice(0, 3);
          setRelatedMaids(related);
        } catch (error) {
          console.error("Failed to fetch related maids", error);
        }
      }
    };
    if (maid) {
      fetchRelated();
    }
  }, [maid]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !maid) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-xl font-bold mb-4">
          {error || t("status.notFound")}
        </h1>
        <Button onClick={() => router.back()}>{t("status.goBack")}</Button>
      </div>
    );
  }

  const skillsList = maid.skills || [];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Main Content */}
      <div className="flex-1 space-y-6 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Left Column - Images and Details */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* Main Image */}
            <Card className="overflow-hidden">
              <div className="relative bg-muted w-full aspect-video sm:h-96">
                {showVideo && maid.video ? (
                  <video
                    src={maid.video}
                    controls
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <img
                    src={
                      maid.photos && maid.photos.length > 0
                        ? maid.photos[activeImageIndex]?.photo ||
                          "/placeholder.svg"
                        : "/placeholder.svg"
                    }
                    alt={maid.full_name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {/* Thumbnail Gallery */}
              {((maid.photos && maid.photos.length > 0) || maid.video) && (
                <CardContent className="p-3 sm:p-4">
                  <div className="grid grid-cols-4 gap-2 sm:gap-3">
                    {/* Video Thumbnail */}
                    {maid.video && (
                      <button
                        onClick={() => setShowVideo(true)}
                        className={`relative h-16 sm:h-20 rounded-lg overflow-hidden border-2 transition flex items-center justify-center bg-secondary/50 ${
                          showVideo ? "border-primary" : "border-transparent"
                        }`}
                      >
                        <PlayCircle className="w-8 h-8 text-primary" />
                      </button>
                    )}

                    {maid?.photos?.map((photo, index) => (
                      <button
                        key={photo.id}
                        onClick={() => {
                          setShowVideo(false);
                          setActiveImageIndex(index);
                        }}
                        className={`relative h-16 sm:h-20 rounded-lg overflow-hidden border-2 transition ${
                          !showVideo && activeImageIndex === index
                            ? "border-primary"
                            : "border-transparent"
                        }`}
                      >
                        <img
                          src={photo.photo || "/placeholder.svg"}
                          alt={`صورة ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>

            {/* Profile Header */}
            <Card>
              <CardContent className="p-4 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                  <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
                    <img
                      src={
                        (maid.photos &&
                          maid.photos.length > 0 &&
                          maid.photos[0].photo) ||
                        "/placeholder.svg"
                      }
                      alt={maid.full_name}
                      className="w-16 h-16 sm:w-24 sm:h-24 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="text-xl sm:text-3xl font-bold truncate">
                          {maid.full_name}
                        </h1>
                        <Badge
                          variant="outline"
                          className="text-[10px] sm:text-xs"
                        >
                          {maid.reference_number ||
                            String(maid.id).padStart(6, "0")}
                        </Badge>
                        {/* Maid Type Badge */}
                        <Badge
                          variant={
                            maid.maid_type === "ABROAD"
                              ? "default"
                              : "secondary"
                          }
                          className={`text-[10px] sm:text-xs flex items-center gap-1 ${
                            maid.maid_type === "ABROAD"
                              ? "bg-primary/10 text-primary border-primary/20"
                              : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {maid.maid_type === "ABROAD" ? (
                            <>
                              <Plane className="w-3 h-3" />
                              {t("badges.fromAbroad")}
                            </>
                          ) : (
                            <>
                              <MapPin className="w-3 h-3" />
                              {t("badges.fromLocal")}
                            </>
                          )}
                        </Badge>
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground truncate">
                        {t("header.fromOffice", {
                          office:
                            maid.office_details?.office_name ||
                            t("contactCard.defaultOffice"),
                        })}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      if (maid) {
                        try {
                          const newState = !isLiked;
                          setIsLiked(newState);
                          toggleMaidLike(maid.id).then((res) => {
                            if (res.liked !== newState) {
                              setIsLiked(res.liked);
                            }
                          });
                        } catch (error) {
                          console.error(error);
                          setIsLiked(!isLiked);
                        }
                      }
                    }}
                    className={`shrink-0 ${isLiked ? "text-red-500" : ""}`}
                  >
                    <Heart
                      className={`w-4 h-4 sm:w-5 sm:h-5 ${
                        isLiked ? "fill-red-500" : ""
                      }`}
                    />
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-4">
                  <div className="text-center p-2 sm:p-3 rounded-lg bg-secondary/50">
                    <div className="text-lg sm:text-2xl font-bold">
                      {maid.total_experience_years || 0}
                    </div>
                    <div className="text-xs sm:text-sm text-muted-foreground">
                      {t("stats.expYears")}
                    </div>
                  </div>
                  <div className="text-center p-2 sm:p-3 rounded-lg bg-secondary/50">
                    <div className="text-lg sm:text-2xl font-bold">
                      {maid.age}
                    </div>
                    <div className="text-xs sm:text-sm text-muted-foreground">
                      {t("stats.age")}
                    </div>
                  </div>
                  <div className="text-center p-2 sm:p-3 rounded-lg bg-secondary/50">
                    <div className="text-xs sm:text-sm font-bold">
                      {maid.monthly_salary} {t("stats.currency")}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {t("stats.salary")}
                    </div>
                  </div>
                  <div className="text-center p-2 sm:p-3 rounded-lg bg-secondary/50 overflow-hidden">
                    <div className="text-xs sm:text-sm font-bold truncate">
                      {maid.experiences && maid.experiences.length > 0
                        ? maid.experiences.map((exp) => exp.country).join(", ")
                        : maid.experience_country || t("stats.noExp")}
                    </div>
                    <div className="text-[10px] sm:text-xs text-muted-foreground">
                      {t("stats.expCountries")}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Info Tabs */}
            <Card>
              <CardContent className="p-0">
                <Tabs defaultValue="about" className="w-full">
                  <TabsList className="w-full rounded-none border-b bg-transparent p-0 h-auto overflow-x-auto grid grid-cols-4 min-w-[500px] sm:min-w-0">
                    <TabsTrigger
                      value="about"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary py-3 sm:py-4 text-xs sm:text-sm"
                    >
                      {t("tabs.about")}
                    </TabsTrigger>
                    <TabsTrigger
                      value="skills"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary py-3 sm:py-4 text-xs sm:text-sm"
                    >
                      {t("tabs.skills")}
                    </TabsTrigger>
                    <TabsTrigger
                      value="pricing"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary py-3 sm:py-4 text-xs sm:text-sm"
                    >
                      {t("tabs.pricing")}
                    </TabsTrigger>
                    <TabsTrigger
                      value="office"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary py-3 sm:py-4 text-xs sm:text-sm"
                    >
                      {t("tabs.office")}
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="about" className="p-4 sm:p-6 space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      {/* Personal Info */}
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 rounded-lg bg-secondary/20">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("about.nationality")}
                            </p>
                            <p className="font-medium text-sm">
                              {maid.nationality}
                            </p>
                          </div>

                          <div className="p-3 rounded-lg bg-secondary/20">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("about.age")}
                            </p>
                            <p className="font-medium text-sm">
                              {t("about.years", { count: maid.age })}
                            </p>
                          </div>
                          {maid.religion && (
                            <div className="p-3 rounded-lg bg-secondary/20">
                              <p className="text-xs text-muted-foreground mb-1">
                                {t("about.religion")}
                              </p>
                              <p className="font-medium text-sm">
                                {maid.religion === "muslim"
                                  ? t("about.religions.muslim")
                                  : maid.religion === "christian"
                                  ? t("about.religions.christian")
                                  : maid.religion === "hindu"
                                  ? t("about.religions.hindu")
                                  : maid.religion === "buddhist"
                                  ? t("about.religions.buddhist")
                                  : maid.religion}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Experience Info */}
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 rounded-lg bg-secondary/20">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("about.level")}
                            </p>
                            <p className="font-medium text-sm">
                              {maid.experience_level}
                            </p>
                          </div>
                          <div className="p-3 rounded-lg bg-secondary/20">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("about.countries")}
                            </p>
                            <p className="font-medium text-sm">
                              {maid.experiences && maid.experiences.length > 0
                                ? maid.experiences
                                    .map(
                                      (exp) => `${exp.country} (${exp.years}y)`
                                    )
                                    .join(", ")
                                : maid.experience_country || t("stats.noExp")}
                            </p>
                          </div>
                          <div className="p-3 rounded-lg bg-secondary/20">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("about.yearsExp")}
                            </p>
                            <p className="font-medium text-sm">
                              {t("about.years", {
                                count: maid.total_experience_years || 0,
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Documents Section */}
                    {(maid.cv_file || maid.identity_document) && (
                      <div className="space-y-4">
                        <h3 className="font-semibold text-sm">
                          {t("about.documents")}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3">
                          {maid.cv_file && (
                            <a
                              href={maid.cv_file}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-3 rounded-lg border hover:bg-secondary/50 transition-colors"
                            >
                              <FileText className="w-4 h-4 text-primary" />
                              <span className="text-sm font-medium">
                                {t("about.cv")}
                              </span>
                            </a>
                          )}
                          {maid.identity_document && (
                            <a
                              href={maid.identity_document}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-3 rounded-lg border hover:bg-secondary/50 transition-colors"
                            >
                              <FileText className="w-4 h-4 text-primary" />
                              <span className="text-sm font-medium">
                                {t("about.identity")}
                              </span>
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="skills" className="p-4 sm:p-6 space-y-4">
                    {skillsList.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {skillsList.map((skill: string) => (
                          <div
                            key={skill}
                            className="flex items-center gap-2 p-2 sm:p-3 rounded-lg bg-secondary/50"
                          >
                            <div className="w-2 h-2 rounded-full bg-primary" />
                            <span className="text-xs sm:text-sm">{skill}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground">
                        {t("skills.empty")}
                      </p>
                    )}
                  </TabsContent>

                  <TabsContent value="pricing" className="p-4 sm:p-6 space-y-6">
                    <div>
                      <h3 className="flex items-center gap-2 font-semibold mb-4 text-base">
                        <Banknote className="w-4 h-4 text-primary" />
                        {t("pricing.costsTitle")}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl border bg-card text-card-foreground shadow-sm">
                          <div className="text-sm text-muted-foreground mb-1">
                            {t("pricing.salary")}
                          </div>
                          <div className="text-2xl font-bold text-primary">
                            {maid.monthly_salary}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              {t("stats.currency")}
                            </span>
                          </div>
                        </div>
                        <div className="p-4 rounded-xl border bg-card text-card-foreground shadow-sm">
                          <div className="text-sm text-muted-foreground mb-1">
                            {t("pricing.officeFee")}
                          </div>
                          <div className="text-2xl font-bold text-primary">
                            {maid.office_fee}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              {t("stats.currency")}
                            </span>
                          </div>
                        </div>
                        <div className="p-4 rounded-xl border bg-card text-card-foreground shadow-sm">
                          <div className="text-sm text-muted-foreground mb-1">
                            {t("pricing.deposit")}
                          </div>
                          <div className="text-xl font-bold">
                            {maid.guarantee_amount}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              {t("stats.currency")}
                            </span>
                          </div>
                        </div>
                        <div className="p-4 rounded-xl border bg-card text-card-foreground shadow-sm">
                          <div className="text-sm text-muted-foreground mb-1">
                            {t("pricing.trial")}
                          </div>
                          <div className="text-xl font-bold">
                            {maid.trial_period_days}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              {t("pricing.days")}
                            </span>
                          </div>
                          <div className="text-xs text-green-600 mt-1">
                            {t("pricing.trialFee", {
                              fee: maid.trial_period_fee,
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <h3 className="flex items-center gap-2 font-semibold mb-4 text-base">
                        <Truck className="w-4 h-4 text-primary" />
                        {t("pricing.deliveryTitle")}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-3 rounded-lg bg-secondary/20 text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {t("pricing.sameArea")}
                          </div>
                          <div className="font-bold">
                            {maid.delivery_fee_same_area} {t("stats.currency")}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-secondary/20 text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {t("pricing.diffArea")}
                          </div>
                          <div className="font-bold">
                            {maid.delivery_fee_different_area}{" "}
                            {t("stats.currency")}
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-secondary/20 text-center">
                          <div className="text-xs text-muted-foreground mb-1">
                            {t("pricing.deliveryDuration")}
                          </div>
                          <div className="font-bold">
                            {maid.delivery_duration} {t("pricing.durationDays")}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Abroad Maid Specific Info */}
                    {maid.maid_type === "ABROAD" && (
                      <div className="pt-4 border-t">
                        <h3 className="flex items-center gap-2 font-semibold mb-4 text-base">
                          <Plane className="w-4 h-4 text-primary" />
                          {t("pricing.abroadTitle")}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {maid.visa_price && (
                            <div className="p-4 rounded-xl border bg-primary/5 border-primary/20">
                              <div className="text-sm text-muted-foreground mb-1">
                                {t("pricing.visaPrice")}
                              </div>
                              <div className="text-2xl font-bold text-primary">
                                {maid.visa_price}{" "}
                                <span className="text-xs font-normal text-muted-foreground">
                                  {t("stats.currency")}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="office" className="p-4 sm:p-6 space-y-6">
                    {maid.office_details ? (
                      <>
                        <div className="flex items-start gap-4">
                          <div className="w-16 h-16 rounded-lg bg-secondary flex items-center justify-center text-2xl font-bold text-muted-foreground overflow-hidden">
                            {maid.office_details.logo ? (
                              <img
                                src={maid.office_details.logo}
                                alt="Logo"
                                className="w-full h-full object-cover"
                              />
                            ) : maid.office_details.office_name ? (
                              maid.office_details.office_name.charAt(0)
                            ) : (
                              "O"
                            )}
                          </div>
                          <div>
                            <h3 className="text-lg font-bold">
                              {maid.office_details.office_name}
                            </h3>
                            <p className="text-muted-foreground text-sm line-clamp-2">
                              {maid.office_details.office_features}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t">
                          <div className="space-y-4">
                            <h4 className="font-semibold text-sm flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-primary" />
                              {t("office.address")}
                            </h4>
                            <div className="text-sm text-muted-foreground space-y-1">
                              <p>
                                {maid.office_details.emirate},{" "}
                                {maid.office_details.area}
                              </p>
                              <p>{maid.office_details.street}</p>
                            </div>
                          </div>

                          <div className="space-y-4">
                            <h4 className="font-semibold text-sm flex items-center gap-2">
                              <Phone className="w-4 h-4 text-primary" />
                              {t("office.contact")}
                            </h4>
                            <div className="text-sm text-muted-foreground space-y-1">
                              <p>
                                {t("office.mobile", {
                                  number: maid.office_details.mobile_number,
                                })}
                              </p>
                              <p>
                                {t("office.landline", {
                                  number: maid.office_details.landline_number,
                                })}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t">
                          <div className="p-3 rounded-lg border flex items-center gap-3">
                            <Shield className="w-5 h-5 text-primary" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">
                                {t("office.license")}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {maid.office_details.license_number}
                              </p>
                            </div>
                          </div>
                          {maid.office_details.contract_terms && (
                            <div className="p-3 rounded-lg border flex items-center gap-3">
                              <FileText className="w-5 h-5 text-primary" />
                              <div className="flex-1">
                                <p className="text-sm font-medium">
                                  {t("office.terms")}
                                </p>
                                <Link
                                  href={maid.office_details.contract_terms}
                                  target="_blank"
                                  className="text-xs text-primary hover:underline"
                                >
                                  {t("office.viewContract")}
                                </Link>
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-center text-muted-foreground">
                        {t("office.empty")}
                      </p>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Contact Card */}
          <div className="lg:col-span-1 space-y-4 sm:space-y-6">
            {/* Contact Card */}
            <Card className="lg:sticky lg:top-24">
              <CardContent className="p-4 sm:p-6 space-y-3">
                <h3 className="text-base sm:text-lg font-bold">
                  {t("contactCard.title")}
                </h3>

                <Button
                  className="w-full bg-primary hover:bg-primary/90 text-white h-10 sm:h-12 text-xs sm:text-base"
                  onClick={() => setShowBooking(true)}
                >
                  <Phone className="w-3 h-3 sm:w-4 sm:h-4 ml-2" />
                  {t("contactCard.bookNow")}
                </Button>

                {maid.office_details?.user_id ? (
                  <MessageButton
                    userId={maid.office_details.user_id}
                    displayName={maid.office_details.office_name}
                    variant="outline"
                    className="w-full h-10 sm:h-12 bg-transparent text-xs sm:text-base"
                  >
                    {t("contactCard.sendMessage")}
                  </MessageButton>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full h-10 sm:h-12 bg-transparent text-xs sm:text-base"
                    onClick={() => router.push(`/dashboard/messages`)}
                  >
                    <MessageSquare className="w-3 h-3 sm:w-4 sm:h-4 ml-2" />
                    {t("contactCard.sendMessage")}
                  </Button>
                )}

                <div className="pt-3 sm:pt-4 space-y-2 sm:space-y-3 border-t">
                  <div className="flex items-center gap-2 text-xs sm:text-sm">
                    <Briefcase className="w-3 h-3 sm:w-4 sm:h-4 text-primary shrink-0" />
                    <span className="text-muted-foreground truncate">
                      {maid?.office_details?.office_name ||
                        t("contactCard.defaultOffice")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs sm:text-sm">
                    <MapPin className="w-3 h-3 sm:w-4 sm:h-4 text-primary shrink-0" />
                    <span className="text-muted-foreground">
                      {maid?.office_details?.emirate ||
                        t("contactCard.defaultEmirate")}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Related Maids */}
            {relatedMaids.length > 0 && (
              <Card>
                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                  <CardTitle className="text-base sm:text-lg">
                    {t("contactCard.similarMaids")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 sm:space-y-4 p-4 sm:p-6 pt-2 sm:pt-3">
                  {relatedMaids.map((relatedMaid) => (
                    <Link
                      key={relatedMaid.id}
                      href={`/dashboard/sponsor/maid/${relatedMaid.id}`}
                      className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg hover:bg-secondary/50 transition"
                    >
                      <img
                        src={relatedMaid.primary_photo || "/placeholder.svg"}
                        alt={relatedMaid.full_name}
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-xs sm:text-sm truncate">
                          {relatedMaid.full_name}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {t("contactCard.yearsExp", {
                            count: relatedMaid.total_experience_years || 0,
                          })}
                        </p>
                      </div>
                    </Link>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBooking && maid && (
        <BookingModal
          maidId={params.id as string}
          maidName={maid.full_name}
          onClose={() => setShowBooking(false)}
        />
      )}
    </div>
  );
}

// Booking Modal Component
function BookingModal({
  maidId,
  maidName,
  onClose,
}: {
  maidId: string;
  maidName: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const t = useTranslations("Dashboard.Sponsor.MaidDetails.bookingModal");

  const handleBooking = async () => {
    setIsProcessing(true);
    try {
      await createReservation(parseInt(maidId));
      onClose();
      router.push("/dashboard/sponsor/bookings");
    } catch (error) {
      console.error(error);
      alert(t("error"));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-lg sm:text-xl">{t("title")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6 pt-2 sm:pt-3">
          <div className="space-y-2">
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t("question")}
            </p>
            <p className="text-base sm:text-lg font-bold">{maidName}</p>
          </div>

          <div className="bg-blue-50 p-3 sm:p-4 rounded-lg space-y-2">
            <p className="text-xs sm:text-sm font-semibold">{t("infoTitle")}</p>
            <ul className="text-xs sm:text-sm text-muted-foreground space-y-1">
              <li>{t("info1")}</li>
              <li>{t("info2")}</li>
              <li>{t("info3")}</li>
            </ul>
          </div>

          <div className="flex gap-2 sm:gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isProcessing}
              className="flex-1 bg-transparent text-xs sm:text-base"
            >
              {t("cancel")}
            </Button>
            <Button
              onClick={handleBooking}
              disabled={isProcessing}
              className="flex-1 bg-primary hover:bg-primary/90 text-xs sm:text-base"
            >
              {isProcessing ? t("processing") : t("confirm")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
