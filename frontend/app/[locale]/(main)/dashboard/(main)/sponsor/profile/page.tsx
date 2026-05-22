"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  MapPin,
  CreditCard,
  Save,
  Loader2,
  Camera,
  Upload,
  User,
  Phone,
  Mail,
  FileText,
  Bell,
  Trash2,
  Lock,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { authHelpers } from "@/lib/api";
import { toast } from "sonner";
import { api, type SponsorProfile } from "@/lib/api";
import Image from "next/image";
import { useTranslations } from "next-intl";

export default function SponsorProfilePage() {
  const router = useRouter();
  const t = useTranslations("Dashboard.Sponsor.Profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [picturePreview, setPicturePreview] = useState<string | null>(null);
  const [pictureFile, setPictureFile] = useState<File | null>(null);

  const [formData, setFormData] = useState<Partial<SponsorProfile>>({
    full_name: "",
    email: "",
    emirate: "",
    address: "",
    iban: "",
    phone_number: "",
    nationality: "",
    emirates_id: "",
    notifications_enabled: true,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const profile = await api.getSponsorProfile();
      setFormData(profile);
      if (profile.profile_picture) {
        setPicturePreview(profile.profile_picture);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error(t("messages.fetchError"));
    } finally {
      setLoading(false);
    }
  };

  const handlePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(t("messages.pictureLarge"), {
          description: t("messages.pictureMax"),
        });
        return;
      }

      setPictureFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPicturePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChange = (field: keyof SponsorProfile, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleDeleteAccount = async () => {
    try {
      await api.deleteAccount();
      authHelpers.clearAuth();
      toast.success(t("messages.deleteSuccess"));
      router.push("/");
    } catch (error) {
      toast.error(t("messages.deleteError"));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updateData: any = { ...formData };
      if (pictureFile) {
        updateData.profile_picture = pictureFile;
      }

      await api.updateSponsorProfile(updateData);
      toast.success(t("messages.saveSuccess"));
    } catch (error: any) {
      console.error("Error updating profile:", error);
      toast.error(t("messages.saveError"), {
        description: error.message || t("messages.saveErrorDesc"),
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          {t("header.title")}
        </h2>
        <p className="text-muted-foreground">{t("header.desc")}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Picture Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              {t("picture.title")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-4">
              <div className="relative w-32 h-32 rounded-full overflow-hidden bg-secondary flex items-center justify-center">
                {picturePreview ? (
                  <Image
                    src={picturePreview}
                    alt="Profile Picture"
                    fill
                    className="object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-muted-foreground" />
                )}
              </div>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePictureChange}
                  className="hidden"
                  id="picture-upload"
                />
                <label htmlFor="picture-upload">
                  <Button type="button" variant="outline" asChild>
                    <span className="cursor-pointer flex items-center gap-2">
                      <Upload className="w-6 h-6" />
                      {t("picture.upload")}
                    </span>
                  </Button>
                </label>
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  {t("picture.maxSize")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Personal Information Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              {t("personal.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("personal.fullName")}
                </label>
                <Input
                  value={formData.full_name || ""}
                  onChange={(e) => handleChange("full_name", e.target.value)}
                  placeholder={t("personal.fullNamePlaceholder")}
                  className="border border-gray-300 shadow-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("personal.email")}
                </label>
                <div className="relative">
                  <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={formData.email || ""}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder={t("personal.emailPlaceholder")}
                    className="pr-10 border border-gray-300 shadow-none"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("personal.phone")}
                </label>
                <div className="relative">
                  <Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={formData.phone_number || ""}
                    onChange={(e) =>
                      handleChange("phone_number", e.target.value)
                    }
                    placeholder={t("personal.phonePlaceholder")}
                    className="pr-10 border border-gray-300 shadow-none"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("personal.emiratesId")}
                </label>
                <div className="relative">
                  <FileText className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={formData.emirates_id || ""}
                    onChange={(e) => {
                      const val = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 15);
                      handleChange("emirates_id", val);
                    }}
                    placeholder={t("personal.emiratesIdPlaceholder")}
                    className="pr-10 border border-gray-300 shadow-none"
                    dir="ltr"
                    maxLength={15}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">
                  {t("personal.nationality")}
                </label>
                <select
                  value={formData.nationality || ""}
                  onChange={(e) => handleChange("nationality", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 shadow-none rounded-md bg-background"
                >
                  <option value="">{t("personal.selectNationality")}</option>
                  <option value="إماراتي">
                    {t("personal.nationalities.emirati")}
                  </option>
                  <option value="سعودي">
                    {t("personal.nationalities.saudi")}
                  </option>
                  <option value="كويتي">
                    {t("personal.nationalities.kuwaiti")}
                  </option>
                  <option value="قطري">
                    {t("personal.nationalities.qatari")}
                  </option>
                  <option value="بحريني">
                    {t("personal.nationalities.bahraini")}
                  </option>
                  <option value="عماني">
                    {t("personal.nationalities.omani")}
                  </option>
                  <option value="أجنبي">
                    {t("personal.nationalities.other")}
                  </option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Location Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              {t("location.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("location.emirate")}
                </label>
                <select
                  value={formData.emirate || ""}
                  onChange={(e) => handleChange("emirate", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 shadow-none rounded-md bg-background"
                >
                  <option value="">{t("location.selectEmirate")}</option>
                  <option value="أبوظبي">
                    {t("location.emirates.abuDhabi")}
                  </option>
                  <option value="دبي">{t("location.emirates.dubai")}</option>
                  <option value="الشارقة">
                    {t("location.emirates.sharjah")}
                  </option>
                  <option value="عجمان">{t("location.emirates.ajman")}</option>
                  <option value="أم القيوين">
                    {t("location.emirates.uaq")}
                  </option>
                  <option value="رأس الخيمة">
                    {t("location.emirates.rak")}
                  </option>
                  <option value="الفجيرة">
                    {t("location.emirates.fujairah")}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("location.address")}
                </label>
                <Textarea
                  value={formData.address || ""}
                  onChange={(e) => handleChange("address", e.target.value)}
                  placeholder={t("location.addressPlaceholder")}
                  rows={3}
                  className="resize-none border border-gray-300 shadow-none"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Banking Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              {t("banking.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("banking.iban")}
              </label>
              <Input
                value={formData.iban || ""}
                onChange={(e) => handleChange("iban", e.target.value)}
                placeholder={t("banking.ibanPlaceholder")}
                dir="ltr"
                className="font-mono border border-gray-300 shadow-none"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t("banking.ibanHint")}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Account Settings Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5" />
              {t("settings.title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{t("settings.notifications")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.notificationsDesc")}
                  </p>
                </div>
              </div>
              <Switch
                checked={formData.notifications_enabled ?? true}
                onCheckedChange={(checked) =>
                  handleChange("notifications_enabled", checked)
                }
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{t("settings.changePassword")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.changePasswordDesc")}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/auth/forgot-password")}
              >
                {t("settings.changePassBtn")}
              </Button>
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-destructive" />
                <div>
                  <p className="font-medium text-destructive">
                    {t("settings.deleteAccount")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("settings.deleteAccountDesc")}
                  </p>
                </div>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="destructive">
                    {t("settings.deleteAccount")}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-right">
                      {t("settings.deleteAlertTitle")}
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-right">
                      {t("settings.deleteAlertDesc")}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="flex-row-reverse sm:justify-start gap-2">
                    <AlertDialogCancel>
                      {t("settings.cancel")}
                    </AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteAccount}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {t("settings.confirmDelete")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={saving}
          >
            {t("actions.cancel")}
          </Button>
          <Button type="submit" disabled={saving} className="min-w-[120px]">
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t("actions.saving")}
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {t("actions.save")}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
