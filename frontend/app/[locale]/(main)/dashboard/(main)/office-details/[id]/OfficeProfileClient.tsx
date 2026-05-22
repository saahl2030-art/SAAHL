"use client";

import Link from "next/link";
import {
  Star,
  MapPin,
  Phone,
  Mail,
  Globe,
  Award,
  Calendar,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageButton } from "@/components/message-button";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, PublicOfficeProfile } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { useTranslations, useLocale } from "next-intl";

interface OfficeProfileClientProps {
  initialId: string;
}

export function OfficeProfileClient({ initialId }: OfficeProfileClientProps) {
  const params = useParams();
  const id = (params?.id as string) || initialId;
  const t = useTranslations("Dashboard.OfficeDetails");
  const locale = useLocale();
  const dateLocale = locale === "ar" ? ar : enUS;

  const [profile, setProfile] = useState<PublicOfficeProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!id) return;
      try {
        const data = await api.getPublicOfficeProfile(id);
        setProfile(data);
      } catch (err) {
        setError(t("messages.fetchError"));
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500">
        {error || t("messages.notFound")}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
        {/* Office Header */}
        <Card className="mb-6 sm:mb-8">
          <CardContent className="p-6 sm:p-8">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              <Avatar className="w-20 h-20 sm:w-24 sm:h-24">
                {profile.logo ? (
                  <AvatarImage src={profile.logo} alt={profile.office_name} />
                ) : null}
                <AvatarFallback className="bg-gradient-to-br from-teal-600 to-teal-700 text-white text-3xl font-bold">
                  {profile.office_name.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold">
                    {profile.office_name}
                  </h1>
                  {profile.is_verified && (
                    <Badge className="bg-blue-100 text-blue-900 w-fit">
                      <Award className="w-3 h-3 ml-1" />
                      {t("header.verified")}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex items-center gap-1">
                    <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">
                      {profile.rating ? profile.rating.toFixed(1) : "N/A"}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      ({profile.reviews_count} {t("header.reviews")})
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Calendar className="w-6 h-6" />
                    <span>
                      {t("header.since", {
                        year: new Date(profile.joined_at).getFullYear(),
                      })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4 flex-shrink-0" />
                  <span>
                    {profile.emirate} - {profile.area}
                  </span>
                  {profile.google_map_link && (
                    <a
                      href={profile.google_map_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      {t("header.viewOnMap")}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2 w-full md:w-auto">
                {profile.mobile_number ||
                  (profile.landline_number && (
                    <Button
                      className="bg-primary hover:bg-primary/90 text-white"
                      onClick={() =>
                        window.open(
                          `tel:${
                            profile.mobile_number || profile.landline_number
                          }`,
                          "_self"
                        )
                      }
                    >
                      {t("header.callOffice")}
                    </Button>
                  ))}

                <MessageButton
                  userId={profile.user_id}
                  displayName={profile.office_name}
                  variant="outline"
                  className="bg-transparent"
                >
                  {t("header.sendMessage")}
                </MessageButton>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* About Office */}
            <Card>
              <CardHeader>
                <CardTitle>{t("about.title")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                  {profile.why_us ||
                    profile.office_features ||
                    t("about.noDescription")}
                </p>

                <div className="grid grid-cols-3 gap-4 pt-4">
                  <div className="text-center p-4 rounded-lg bg-secondary/50">
                    <div className="text-2xl font-bold text-primary">
                      {profile.stats.totalMaids}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {t("about.stats.availableMaids")}
                    </div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-secondary/50">
                    <div className="text-2xl font-bold text-primary">
                      {profile.stats.activePlacements}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {t("about.stats.activeContracts")}
                    </div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-secondary/50">
                    <div className="text-2xl font-bold text-primary">
                      {profile.stats.successRate}%
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {t("about.stats.successRate")}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Available Maids */}
            <Card>
              <CardHeader>
                <CardTitle>{t("latestMaids.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {profile.recent_maids.map((maid) => (
                    <Link
                      key={maid.id}
                      href={`/dashboard/sponsor/maid/${maid.id}`}
                      className="flex items-center gap-3 p-4 rounded-lg border border-border hover:border-primary hover:shadow-md transition-all"
                    >
                      <Avatar className="w-16 h-16">
                        <AvatarImage
                          src={maid.avatar || ""}
                          alt={maid.name}
                          className="object-cover"
                        />
                        <AvatarFallback>
                          {maid.name.substring(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-semibold truncate">
                            {maid.name}
                          </h4>
                          {maid.available && (
                            <Badge className="bg-green-100 text-green-900 text-xs">
                              {t("latestMaids.available")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {maid.nationality}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">
                            {maid.experience} {t("latestMaids.years")}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                  {profile.recent_maids.length === 0 && (
                    <div className="col-span-2 text-center text-muted-foreground py-4">
                      {t("latestMaids.noMaids")}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Reviews */}
            <Card>
              <CardHeader>
                <CardTitle>{t("reviews.title")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {profile.reviews.map((review) => (
                  <div
                    key={review.id}
                    className="p-4 rounded-lg bg-secondary/30 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold">{review.sponsor_name}</h4>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(review.created_at), {
                            addSuffix: true,
                            locale: dateLocale,
                          })}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <Star
                            key={i}
                            className="w-4 h-4 fill-yellow-400 text-yellow-400"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {review.comment}
                    </p>
                  </div>
                ))}
                {profile.reviews.length === 0 && (
                  <div className="text-center text-muted-foreground py-4">
                    {t("reviews.noReviews")}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Contact Info */}
            <Card>
              <CardHeader>
                <CardTitle>{t("contact.title")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground" dir="ltr">
                    {profile.mobile_number ||
                      profile.landline_number ||
                      t("contact.notAvailable")}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Mail className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground break-all">
                    {profile.email}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-muted-foreground">
                    {profile.emirate} - {profile.area}{" "}
                    {profile.street ? `- ${profile.street}` : ""}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Licenses */}
            {profile.license_number && (
              <Card>
                <CardHeader>
                  <CardTitle>{t("licenses.title")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50">
                    <Award className="w-4 h-4 text-primary flex-shrink-0" />
                    <span className="text-sm">{profile.license_number}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
