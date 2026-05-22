"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { getMaids, type MaidListItem } from "@/lib/api/maids";
import { Pie, PieChart, Cell } from "recharts";
import { useTranslations } from "next-intl";

type NationalityDatum = { name: string; value: number; fill?: string };

const COLORS = [
  "#3b82f6", // blue
  "#f59e0b", // amber
  "#22c55e", // green
  "#ef4444", // red
  "#8b5cf6", // violet
  "#06b6d4", // cyan
  "#a3a3a3", // gray
];

export function NationalityChart() {
  const t = useTranslations("Dashboard.components.NationalityChart");
  const [maids, setMaids] = useState<MaidListItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function run() {
      try {
        const data = await getMaids();
        setMaids(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    }
    run();
  }, []);

  const data: NationalityDatum[] = useMemo(() => {
    if (!maids) return [];
    const counts = new Map<string, number>();
    for (const m of maids) {
      const key = (m.nationality || t("unknown")).trim();
      counts.set(key, (counts.get(key) || 0) + 1);
    }

    const items = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], i) => ({
        name,
        value,
        fill: COLORS[i % COLORS.length],
      }));

    return items;
  }, [maids]);

  const chartConfig: ChartConfig = useMemo(() => {
    const cfg: ChartConfig = {};
    for (const d of data) cfg[d.name] = { label: d.name };
    return cfg;
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="text-sm text-destructive">{error}</div>
        ) : (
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
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.fill || COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <ChartLegend content={<ChartLegendContent nameKey="name" />} />
            </PieChart>
          </ChartContainer>
        )}
        {loading && (
          <div className="text-sm text-muted-foreground">{t("loading")}</div>
        )}
      </CardContent>
    </Card>
  );
}

export default NationalityChart;
