"use client";

import { useEffect, useState } from "react";
import { api, Notification } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";
import { Bell, Check, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

export default function NotificationsPage() {
  const t = useTranslations("Dashboard.Notifications");
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (error) {
      console.error(t("messages.fetchFailed"), error);
      toast.error(t("messages.fetchFailed"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      toast.error(t("messages.markReadFailed"));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success(t("messages.markAllReadSuccess"));
    } catch (error) {
      toast.error(t("messages.markAllReadFailed"));
    }
  };

  if (loading) {
    return <div className="p-8">{t("loading")}</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-muted-foreground mt-2">{t("subtitle")}</p>
        </div>
        <Button onClick={handleMarkAllRead} variant="outline" size="sm">
          <Check className="w-4 h-4 mr-2" />
          {t("markAllRead")}
        </Button>
      </div>

      <div className="space-y-4">
        {notifications.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>{t("noNotifications")}</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <Card
              key={notification.id}
              className={`transition-colors ${
                !notification.is_read
                  ? "bg-accent/20 border-l-4 border-l-primary"
                  : ""
              }`}
            >
              <CardContent className="p-4 flex items-start gap-4">
                <div
                  className={`mt-1 p-2 rounded-full ${
                    !notification.is_read
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Bell className="w-6 h-6" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`font-medium ${
                        !notification.is_read
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {notification.title}
                    </p>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDistanceToNow(new Date(notification.created_at), {
                        addSuffix: true,
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {notification.message}
                  </p>
                  {notification.link && (
                    <Link
                      href={notification.link}
                      className="inline-flex items-center text-sm text-primary hover:underline mt-2"
                    >
                      {t("viewDetails")}{" "}
                      <ExternalLink className="w-3 h-3 mx-1" />
                    </Link>
                  )}
                </div>
                {!notification.is_read && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-primary"
                    onClick={() => handleMarkRead(notification.id)}
                    title={t("markRead")}
                  >
                    <Check className="w-6 h-6" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
