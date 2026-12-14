"use client";

import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, GraduationCap, CheckCircle2 } from "lucide-react";
import { useGetKelas } from "@/features/kelas-program/hooks/use-kelas";
import { useGetProgram } from "@/features/kelas-program/hooks/use-program";

export type SantriTargetStatusFilter = "semua" | "achieved" | "not_achieved";

export interface CohortAchievementSummary {
  achievedCount: number;
  targetCount: number;
  percentage: number;
}

interface SantriFilterBarProps {
  search: string;
  setSearch: (s: string) => void;
  selectedKelas: string;
  setSelectedKelas: (k: string) => void;
  selectedProgram: string;
  setSelectedProgram: (p: string) => void;
  selectedStatus?: SantriTargetStatusFilter;
  setSelectedStatus?: (status: SantriTargetStatusFilter) => void;
  showAlumni: boolean;
  setShowAlumni: (b: boolean) => void;
  filteredCount: number;
  totalCount: number;
  achievementSummary?: CohortAchievementSummary | null;
}

export function SantriFilterBar({
  search,
  setSearch,
  selectedKelas,
  setSelectedKelas,
  selectedProgram,
  setSelectedProgram,
  selectedStatus = "semua",
  setSelectedStatus,
  showAlumni,
  setShowAlumni,
  filteredCount,
  totalCount,
  achievementSummary,
}: SantriFilterBarProps) {
  const { t } = useTranslation(["santri", "common"]);
  const { data: kelasList = [] } = useGetKelas();
  const { data: programList = [] } = useGetProgram();

  return (
    <div className="flex flex-col gap-3 sm:gap-4 mb-4 sm:mb-6">
      {/* Search Bar */}
      <div className="relative w-full">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={t("santri:table.searchPlaceholder")}
          className="w-full pl-9 h-9 sm:h-10 text-xs sm:text-sm bg-surface"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
        {/* Left: Count & Cohort Achievement Summary Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md bg-muted px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-medium text-muted-foreground w-fit">
            {t("santri:filter.showingCount", { filteredCount, totalCount })}
          </div>

          {!showAlumni &&
            achievementSummary &&
            achievementSummary.targetCount > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-400 w-fit">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {t("santri:filter.cohortSummary", {
                    achieved: achievementSummary.achievedCount,
                    total: achievementSummary.targetCount,
                    percentage: achievementSummary.percentage,
                    defaultValue: `Tercapai: ${achievementSummary.achievedCount}/${achievementSummary.targetCount} (${achievementSummary.percentage}%)`,
                  })}
                </span>
              </div>
            )}
        </div>

        {/* Right: Alumni Toggle & Filter Selects */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Alumni Toggle Button */}
          <Button
            variant={showAlumni ? "default" : "outline"}
            size="sm"
            onClick={() => setShowAlumni(!showAlumni)}
            className="gap-1.5 sm:gap-2 h-9 text-xs sm:text-sm px-3 shrink-0"
          >
            <GraduationCap className="h-4 w-4" />
            {showAlumni ? t("santri:filter.showActive") : t("santri:filter.showAlumni")}
          </Button>

          {/* Filter Container — wraps seamlessly on smaller widths to prevent overflow */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 bg-surface border border-border/60 rounded-lg px-2.5 py-1">
            <span className="text-xs sm:text-sm font-medium text-muted-foreground mr-0.5 shrink-0">
              {t("common:actions.filter")}:
            </span>

            {/* Filter Kelas */}
            <Select
              value={selectedKelas}
              onValueChange={(val) => setSelectedKelas(val || "semua")}
            >
              <SelectTrigger className="w-auto min-w-[96px] bg-transparent border-0 shadow-none focus:ring-0 text-xs sm:text-sm h-7 sm:h-8 px-1.5">
                <SelectValue placeholder={t("common:labels.class")}>
                  {selectedKelas === "semua"
                    ? t("common:labels.class")
                    : `${t("common:labels.class")} ${selectedKelas}`}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="semua">{t("common:labels.allClasses")}</SelectItem>
                {kelasList.map((k) => (
                  <SelectItem key={k.id} value={k.nama}>
                    {t("common:labels.class")} {k.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="w-px h-4 bg-border/60 shrink-0" />

            {/* Filter Program */}
            <Select
              value={selectedProgram}
              onValueChange={(val) => setSelectedProgram(val || "semua")}
            >
              <SelectTrigger className="w-auto min-w-[104px] bg-transparent border-0 shadow-none focus:ring-0 text-xs sm:text-sm h-7 sm:h-8 px-1.5">
                <SelectValue placeholder={t("common:labels.program")}>
                  {selectedProgram === "semua"
                    ? t("common:labels.program")
                    : programList.find((p) => p.id === selectedProgram)?.nama ||
                      selectedProgram}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="semua">{t("common:labels.allPrograms")}</SelectItem>
                {programList.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Filter Status Capaian (Active Santri only) */}
            {setSelectedStatus && !showAlumni && (
              <>
                <div className="w-px h-4 bg-border/60 shrink-0" />
                <Select
                  value={selectedStatus}
                  onValueChange={(val) =>
                    setSelectedStatus(
                      (val as SantriTargetStatusFilter) || "semua"
                    )
                  }
                >
                  <SelectTrigger className="w-auto min-w-[100px] bg-transparent border-0 shadow-none focus:ring-0 text-xs sm:text-sm h-7 sm:h-8 px-1.5">
                    <SelectValue placeholder={t("santri:filter.statusLabel", "Status")}>
                      {selectedStatus === "semua"
                        ? t("santri:filter.statusLabel", "Status")
                        : selectedStatus === "achieved"
                          ? t("santri:filter.statusAchieved", "Tercapai")
                          : t("santri:filter.statusNotAchieved", "Belum Tercapai")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="semua">
                      {t("santri:filter.allStatus", "Semua Status")}
                    </SelectItem>
                    <SelectItem value="achieved">
                      {t("santri:filter.statusAchieved", "Tercapai")}
                    </SelectItem>
                    <SelectItem value="not_achieved">
                      {t("santri:filter.statusNotAchieved", "Belum Tercapai")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
