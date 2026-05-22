"use client";

import { useMemo, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Pie, PieChart, Cell } from "recharts";
import { getBookingStatistics } from "@/lib/api/bookings";
import { useTranslations } from "next-intl";

type BookingStatusDatum = { name: string; value: number; fill?: string };

const COLORS = [
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#22c55e", // green
  "#ef4444", // red
  "#8b5cf6", // violet
  "#06b6d4", // cyan
  "#a3a3a3", // gray
];

const STATUS_COLOR_MAP: Record<string, string> = {
  RESERVED: "#f59e0b", // amber
  CONFIRMED_TRIAL: "#3b82f6", // blue
  PROCESSED_FOR_VISA: "#8b5cf6", // violet
  COMPLETED: "#22c55e", // green
  CANCELLED: "#ef4444", // red
  RETURNED: "#ef4444", // red
  REPLACED: "#06b6d4", // cyan
  EXPIRED: "#a3a3a3", // gray
};

export function BookingStatusChart() {
  const t = useTranslations("Dashboard.components.BookingStatusChart");
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getBookingStatistics();
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch booking statistics", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const data: BookingStatusDatum[] = useMemo(() => {
    const items = Object.entries(stats)
      .sort((a, b) => b[1] - a[1]) // Sort by count descending
      .map(([status, count], i) => {
        const label = t(`status.${status}`) || status;
        const color = STATUS_COLOR_MAP[status] || COLORS[i % COLORS.length];
        return {
          name: label,
          value: count,
          fill: color,
        };
      });

    return items;
  }, [stats]);

  const chartConfig: ChartConfig = useMemo(() => {
    const cfg: ChartConfig = {};
    for (const d of data) cfg[d.name] = { label: d.name, color: d.fill };
    return cfg;
  }, [data]);

  if (loading) {
    return (
      <Card className="h-[350px] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
        </CardHeader>
        <CardContent className="h-[250px] flex items-center justify-center text-muted-foreground">
          {t("noData")}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          className="w-full"
          style={{ height: "250px" }}
          config={chartConfig}
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="name" />} />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={40}
              outerRadius={80}
              strokeWidth={2}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <ChartLegend content={<ChartLegendContent nameKey="name" />} />
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export default BookingStatusChart;
