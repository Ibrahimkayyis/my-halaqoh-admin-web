"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Pencil,
  KeyRound,
  Trash2,
  Eye,
  MoreHorizontal,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { isValidAuthUid } from "@/lib/utils/auth-uid";
import type { Santri } from "../types/santri.types";
import type { SantriTableHafalanProgress } from "../hooks/use-santri-hafalan-summaries";

interface SantriTableProps {
  data: Santri[];
  isLoading: boolean;
  progressMap?: Map<string, SantriTableHafalanProgress>;
  isProgressLoading?: boolean;
  onEdit: (santri: Santri) => void;
  onDelete: (santri: Santri) => void;
  onResetPassword: (santri: Santri) => void;
  isSelectionMode?: boolean;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onToggleSelectAll?: (visibleIds: string[]) => void;
}

export function SantriTable({
  data,
  isLoading,
  progressMap,
  isProgressLoading = false,
  onEdit,
  onDelete,
  onResetPassword,
  isSelectionMode = false,
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
}: SantriTableProps) {
  const { t } = useTranslation(["santri", "common"]);
  const router = useRouter();

  const allSelected = data.length > 0 && data.every((s) => selectedIds.includes(s.id));
  const isIndeterminate = data.some((s) => selectedIds.includes(s.id)) && !allSelected;

  if (isLoading) {
    return (
      <div className="bg-surface rounded-lg border border-border/40 p-4 space-y-3">
        <div className="flex gap-4">
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-6 w-1/6" />
          <Skeleton className="h-6 w-1/6" />
          <Skeleton className="h-6 w-1/4" />
        </div>
        <hr className="border-border/40" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-4 items-center">
            <Skeleton className="h-5 flex-1" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-8 w-8" />
          </div>
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-surface rounded-lg border border-dashed border-border/60 p-8 text-center text-muted-foreground">
        {t("santri:table.empty")}
      </div>
    );
  }

  return (
    <div className="w-full md:bg-surface md:rounded-xl md:border md:border-border/40 md:shadow-xs md:overflow-hidden">
      <Table className="w-full">
        <TableHeader className="hidden md:table-header-group">
          <TableRow>
            {isSelectionMode && (
              <TableHead className="w-[44px] px-3 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isIndeterminate;
                  }}
                  onChange={() => onToggleSelectAll?.(data.map((s) => s.id))}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary/30 cursor-pointer"
                  aria-label="Pilih Semua Santri"
                />
              </TableHead>
            )}
            <TableHead className="min-w-[180px] py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold">
              {t("santri:table.nama")}
            </TableHead>
            <TableHead className="w-[125px] whitespace-nowrap py-3 px-3 text-xs sm:text-sm font-semibold">
              {t("santri:table.nis")}
            </TableHead>
            <TableHead className="w-[82px] whitespace-nowrap py-3 px-3 text-xs sm:text-sm font-semibold">
              {t("santri:table.kelas")}
            </TableHead>
            <TableHead className="w-[135px] whitespace-nowrap py-3 px-3 text-xs sm:text-sm font-semibold">
              {t("santri:table.juzCompleted", "Juz Tercapai")}
            </TableHead>
            <TableHead className="min-w-[155px] w-[180px] py-3 px-3 text-xs sm:text-sm font-semibold">
              {t("santri:table.progress", "Progress")}
            </TableHead>
            <TableHead className="w-[110px] whitespace-nowrap py-3 px-3 text-xs sm:text-sm font-semibold">
              {t("santri:table.status", "Status")}
            </TableHead>
            <TableHead className="text-right w-[64px] whitespace-nowrap py-3 px-3 sm:px-4 text-xs sm:text-sm font-semibold">
              {t("santri:table.actions")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="grid grid-cols-1 gap-3 md:table-row-group md:gap-0">
          {data.map((santri) => {
            const isSelected = selectedIds.includes(santri.id);
            const progress = progressMap?.get(santri.id);
            const hasValidAuth = isValidAuthUid(santri.authUid);

            const progressTooltip =
              progress && progress.hasTarget
                ? progress.hasExceededTarget
                  ? `Target ${progress.formattedTargetJuz} Juz tercapai + ${progress.formattedExtraJuzCompleted} Juz tambahan (${progress.memorizedAyatInTarget}/${progress.totalAyatInTarget} ayat target)`
                  : progress.totalAyatInTarget > 0
                    ? `${progress.memorizedAyatInTarget} dari ${progress.totalAyatInTarget} ayat target diselesaikan (${progress.formattedProgressPercentage}%)`
                    : undefined
                : undefined;

            return (
              <TableRow
                key={santri.id}
                className={cn(
                  // Mobile: Card item
                  "group flex flex-col p-4 rounded-xl border border-border/60 bg-card shadow-xs transition-all space-y-2.5",
                  // Desktop: Table row
                  "md:table-row md:p-0 md:rounded-none md:border-0 md:border-b md:border-border/40 md:bg-transparent md:shadow-none md:space-y-0",
                  isSelectionMode && isSelected && "bg-primary/5 border-primary/40 md:border-border/40"
                )}
              >
                {/* 1. Selection Checkbox */}
                {isSelectionMode && (
                  <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-3 md:py-3 sm:md:py-3.5 md:w-[44px]">
                    <span className="text-xs font-medium text-muted-foreground md:hidden">Pilih</span>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect?.(santri.id)}
                      className="w-4 h-4 rounded border-border text-primary focus:ring-primary/30 cursor-pointer"
                      aria-label={`Pilih santri ${santri.nama}`}
                    />
                  </TableCell>
                )}

                {/* 2. Nama & Alumni Badge */}
                <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3 sm:md:py-3.5 whitespace-normal">
                  <span className="text-xs font-medium text-muted-foreground md:hidden shrink-0 mr-2">
                    {t("santri:table.nama")}
                  </span>
                  <div className="flex items-center gap-2 flex-wrap justify-end md:justify-start">
                    <Link
                      href={`/santri/${santri.id}`}
                      className="text-sm font-semibold text-foreground hover:text-primary hover:underline transition-colors break-words"
                    >
                      {santri.nama}
                    </Link>
                    {santri.isAlumni && (
                      <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-muted-foreground/30 text-muted-foreground shrink-0">
                        {t("santri:filter.alumniOnly")}
                      </Badge>
                    )}
                  </div>
                </TableCell>

                {/* 3. NIS */}
                <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-3 md:py-3 sm:md:py-3.5 whitespace-nowrap">
                  <span className="text-xs font-medium text-muted-foreground md:hidden">
                    {t("santri:table.nis")}
                  </span>
                  <span className="text-xs sm:text-sm text-primary font-medium font-mono">
                    {santri.nis}
                  </span>
                </TableCell>

                {/* 4. Kelas & Program */}
                <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-3 md:py-3 sm:md:py-3.5 whitespace-nowrap">
                  <span className="text-xs font-medium text-muted-foreground md:hidden">
                    {t("santri:table.kelas")}
                  </span>
                  <Badge variant="secondary" className="font-semibold text-[11px] sm:text-xs px-2 py-0.5 text-primary bg-primary/10">
                    {santri.kelas}{santri.program}
                  </Badge>
                </TableCell>

                {/* 5. Juz Tercapai */}
                <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-3 md:py-3 sm:md:py-3.5 whitespace-nowrap">
                  <span className="text-xs font-medium text-muted-foreground md:hidden">
                    {t("santri:table.juzCompleted", "Juz Tercapai")}
                  </span>
                  {isProgressLoading ? (
                    <Skeleton className="h-4 w-20" />
                  ) : progress ? (
                    progress.hasTarget ? (
                      <div className="flex flex-col items-end md:items-start">
                        <span className="text-xs font-bold text-foreground font-mono">
                          {progress.formattedDisplayJuzCompleted} / {progress.formattedTargetJuz} Juz
                        </span>
                        {progress.hasExceededTarget && (
                          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                            +{progress.formattedExtraJuzCompleted} Juz tambahan
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs font-semibold text-foreground font-mono">
                        {progress.formattedDisplayJuzCompleted} Juz
                      </span>
                    )
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>

                {/* 6. Progress Bar */}
                <TableCell className="flex md:table-cell flex-col md:flex-row gap-1.5 p-0 pt-1.5 md:pt-0 md:px-3 md:py-3 sm:md:py-3.5 border-t border-border/30 md:border-t-0">
                  <div className="flex items-center justify-between md:hidden">
                    <span className="text-xs font-medium text-muted-foreground">
                      {t("santri:table.progress", "Progress")}
                    </span>
                    {!isProgressLoading && progress?.hasTarget && (
                      <span className="text-[11px] font-mono font-semibold text-foreground">
                        {progress.formattedProgressPercentage}%
                      </span>
                    )}
                  </div>
                  {isProgressLoading ? (
                    <Skeleton className="h-4 w-full md:w-28" />
                  ) : progress?.hasTarget ? (
                    <div className="space-y-1 w-full" title={progressTooltip}>
                      <Progress value={progress.progressPercentage} className="h-1.5" />
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono gap-2">
                        <span className="hidden md:inline">{progress.formattedProgressPercentage}%</span>
                        {progress.totalAyatInTarget > 0 && (
                          <span className="text-[9px] sm:text-[10px] text-muted-foreground/80">
                            {progress.memorizedAyatInTarget}/{progress.totalAyatInTarget} ayat
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>

                {/* 7. Status */}
                <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-3 md:py-3 sm:md:py-3.5 whitespace-nowrap">
                  <span className="text-xs font-medium text-muted-foreground md:hidden">
                    {t("santri:table.status", "Status")}
                  </span>
                  {isProgressLoading ? (
                    <Skeleton className="h-5 w-16 rounded-full" />
                  ) : progress?.hasTarget ? (
                    progress.isAchieved ? (
                      <Badge className="gap-1 font-semibold text-[11px] rounded-full px-2.5 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-none">
                        <CheckCircle2 className="h-3 w-3" />
                        {t("santri:table.achievedBadge", "Tercapai")}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="gap-1 font-semibold text-[11px] rounded-full px-2.5 py-0.5 text-muted-foreground border-border/60 bg-muted/30"
                      >
                        <XCircle className="h-3 w-3" />
                        {t("santri:table.notAchievedBadge", "Belum")}
                      </Badge>
                    )
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>

                {/* 8. Aksi — compact 3-dots horizontal dropdown menu */}
                <TableCell className="flex md:table-cell items-center justify-between pt-2.5 md:pt-0 p-0 md:px-3 sm:md:px-4 md:py-3 sm:md:py-3.5 border-t border-border/40 md:border-t-0 text-right md:w-[64px]">
                  <span className="text-xs font-medium text-muted-foreground md:hidden">
                    {t("santri:table.actions")}
                  </span>
                  <div className="flex items-center justify-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        aria-label={`Aksi untuk ${santri.nama}`}
                        title={t("santri:table.actions")}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                          onClick={() => router.push(`/santri/${santri.id}`)}
                          className="cursor-pointer gap-2 text-xs sm:text-sm"
                        >
                          <Eye className="h-4 w-4 text-muted-foreground" />
                          <span>{t("santri:table.viewDetail", "Lihat Detail")}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onEdit(santri)}
                          className="cursor-pointer gap-2 text-xs sm:text-sm"
                        >
                          <Pencil className="h-4 w-4 text-muted-foreground" />
                          <span>{t("common:actions.edit", "Edit")}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onResetPassword(santri)}
                          disabled={!hasValidAuth}
                          className="cursor-pointer gap-2 text-xs sm:text-sm"
                          title={
                            !hasValidAuth
                              ? "Akun Auth belum aktif atau tidak valid"
                              : "Reset Password"
                          }
                        >
                          <KeyRound className="h-4 w-4 text-muted-foreground" />
                          <span>{t("santri:table.resetPassword", "Reset Password")}</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => onDelete(santri)}
                          className="cursor-pointer gap-2 text-xs sm:text-sm"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>{t("common:actions.delete", "Hapus")}</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
