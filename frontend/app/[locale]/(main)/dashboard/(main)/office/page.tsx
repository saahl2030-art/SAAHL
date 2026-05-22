"use client";

import { useEffect, useState } from "react";
import { Bell, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatsCard } from "@/components/dashboard/stats-card";
import { MaidsTable } from "@/components/dashboard/maids-table";
import { SubscriptionCard } from "@/components/dashboard/subscription-card";
import { WelcomeDialog } from "@/components/dashboard/welcome-dialog";
import { getMaidStatistics, type MaidStatistics } from "@/lib/api/maids";
import NationalityChart from "@/components/dashboard/nationality-chart";
import BookingStatusChart from "@/components/dashboard/booking-status-chart";
import { useTranslations } from "next-intl";

export default function OfficeDashboard() {
  const t = useTranslations("Dashboard.Office");
  const [stats, setStats] = useState<MaidStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const data = await getMaidStatistics();
        setStats(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load statistics"
        );
        console.error("Error fetching statistics:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      <WelcomeDialog />
      {/* Page Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {t("dashboardTitle")}
          </h2>
          <p className="text-muted-foreground">{t("dashboardSubtitle")}</p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/notifications"
            className="relative p-2 text-muted-foreground hover:text-foreground transition-colors rounded-md hover:bg-accent cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
          </Link>
          <Link href="/dashboard/office/maids/new">
            <Button className="flex items-center gap-2">
              <Plus className="w-6 h-6" />
              {t("addNewMaid")}
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <Card>
        <CardHeader>
          <CardTitle>{t("maidsTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <MaidsTable />
        </CardContent>
      </Card>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Maids Table */}
        <div className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatsCard
              title={t("stats.activeMaids")}
              value={loading ? "..." : stats?.active_maids?.toString() || "0"}
              change="+0%"
              changeType="positive"
            />
            <StatsCard
              title={t("stats.pendingBookings")}
              value={loading ? "..." : stats?.booked_maids?.toString() || "0"}
              change="+0%"
              changeType="positive"
            />
            <StatsCard
              title={t("stats.cancelledBookings")}
              value={"0"}
              change="+0%"
              changeType="positive"
            />
            <StatsCard
              title={t("stats.completedContracts")}
              value={
                loading ? "..." : stats?.contracted_maids?.toString() || "0"
              }
              change="+0%"
              changeType="positive"
            />
            <StatsCard
              title={t("stats.totalMaids")}
              value={loading ? "..." : stats?.total_maids?.toString() || "0"}
              change="+0%"
              changeType="positive"
            />
          </div>
        </div>

        {/* Right Column - Subscription & Bookings */}
        <div className="space-y-6">
          <SubscriptionCard />
          <NationalityChart />
          <BookingStatusChart />
        </div>
      </div>
    </div>
  );
}
