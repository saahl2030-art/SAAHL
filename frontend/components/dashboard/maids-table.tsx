"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getMaids, deleteMaid, type MaidListItem } from "@/lib/api/maids";

import { useTranslations } from "next-intl";

export function MaidsTable() {
  const t = useTranslations("Dashboard.components.MaidsTable");

  const statusConfig: Record<
    string,
    {
      label: string;
      variant: "default" | "secondary" | "outline" | "destructive";
    }
  > = {
    AVAILABLE: { label: t("status.AVAILABLE"), variant: "default" },
    BOOKED: { label: t("status.BOOKED"), variant: "secondary" },
    CONTRACTED: { label: t("status.CONTRACTED"), variant: "outline" },
    RETURNED: { label: t("status.RETURNED"), variant: "destructive" },
  };
  const [maids, setMaids] = useState<MaidListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    async function fetchMaids() {
      try {
        const data = await getMaids();
        setMaids(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load maids");
        console.error("Error fetching maids:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchMaids();
  }, []);

  if (loading) {
    return (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">{t("columns.id")}</TableHead>
              <TableHead className="text-right">{t("columns.name")}</TableHead>
              <TableHead className="text-right">
                {t("columns.nationality")}
              </TableHead>
              <TableHead className="text-right">
                {t("columns.status")}
              </TableHead>
              <TableHead className="text-right">{t("columns.age")}</TableHead>
              <TableHead className="text-right">
                {t("columns.actions")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell
                colSpan={6}
                className="text-center py-8 text-muted-foreground"
              >
                {t("loading")}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  if (error) {
    return (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">{t("columns.id")}</TableHead>
              <TableHead className="text-right">{t("columns.name")}</TableHead>
              <TableHead className="text-right">
                {t("columns.nationality")}
              </TableHead>
              <TableHead className="text-right">
                {t("columns.status")}
              </TableHead>
              <TableHead className="text-right">{t("columns.age")}</TableHead>
              <TableHead className="text-right">
                {t("columns.actions")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell
                colSpan={6}
                className="text-center py-8 text-destructive"
              >
                {error}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  if (maids.length === 0) {
    return (
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">{t("columns.id")}</TableHead>
              <TableHead className="text-right">{t("columns.name")}</TableHead>
              <TableHead className="text-right">
                {t("columns.nationality")}
              </TableHead>
              <TableHead className="text-right">
                {t("columns.status")}
              </TableHead>
              <TableHead className="text-right">{t("columns.age")}</TableHead>
              <TableHead className="text-right">
                {t("columns.actions")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell
                colSpan={6}
                className="text-center py-8 text-muted-foreground"
              >
                {t("noMaids")}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-right">{t("columns.id")}</TableHead>
            <TableHead className="text-right">{t("columns.name")}</TableHead>
            <TableHead className="text-right">
              {t("columns.nationality")}
            </TableHead>
            <TableHead className="text-right">{t("columns.status")}</TableHead>
            <TableHead className="text-right">{t("columns.age")}</TableHead>
            <TableHead className="text-right">{t("columns.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {maids.map((maid, index) => {
            const status = statusConfig[maid.status] || {
              label: maid.status,
              variant: "default" as const,
            };
            return (
              <TableRow key={maid.id}>
                <TableCell>
                  <span className="font-mono text-sm font-medium">
                    {maid.reference_number || String(maid.id).padStart(6, "0")}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage
                        src={maid.primary_photo || "/placeholder.svg"}
                        alt={maid.full_name}
                      />
                      <AvatarFallback>
                        {maid.full_name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium">{maid.full_name}</span>
                  </div>
                </TableCell>
                <TableCell>{maid.nationality}</TableCell>
                <TableCell>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </TableCell>
                <TableCell>{maid.age}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Link href={`/dashboard/office/maids/new?id=${maid.id}`}>
                      <Button variant="link" className="p-0 h-auto">
                        {t("actions.edit")}
                      </Button>
                    </Link>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deletingId === maid.id}
                      onClick={async () => {
                        if (!confirm(t("messages.deleteConfirm"))) return;
                        try {
                          setDeletingId(maid.id);
                          await deleteMaid(maid.id);
                          setMaids((prev) =>
                            prev.filter((m) => m.id !== maid.id)
                          );
                        } catch (err) {
                          alert(t("messages.deleteFailed"));
                          console.error("Error deleting maid:", err);
                        } finally {
                          setDeletingId(null);
                        }
                      }}
                    >
                      {deletingId === maid.id
                        ? t("actions.deleting")
                        : t("actions.delete")}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
