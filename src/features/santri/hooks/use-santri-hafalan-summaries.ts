import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  getAllSantriHafalanSummaries,
  type SantriHafalanSummaryDoc,
} from "@/lib/firestore/queries/kehadiran-santri.queries";
import { useGetTargetHafalan } from "@/features/target-hafalan/hooks/use-target-hafalan";
import { calculateSantriHafalanFromSummary } from "@/lib/quran/quran-service";
import {
  calculateProgressTowardTarget,
  formatJuz,
} from "@/features/target-hafalan/utils/target-hafalan-helper";
import { normalizeProgramCode } from "@/features/target-hafalan/data/curriculum-data";
import type { Santri } from "../types/santri.types";
import type { TargetHafalan } from "@/features/target-hafalan/types/target-hafalan.types";

/**
 * Shared TanStack Query key for `/santri_hafalan_summary` across `/dashboard` and `/santri`.
 * Navigating between these pages reuses the cached summary docs with 0 additional Firestore reads.
 */
export const SANTRI_HAFALAN_SUMMARIES_QUERY_KEY = [
  "santri-hafalan-summaries",
] as const;

export interface SantriTableHafalanProgress {
  santriId: string;
  juzCompleted: number;
  displayJuzCompleted: number;
  formattedDisplayJuzCompleted: string;
  extraJuzCompleted: number;
  formattedExtraJuzCompleted: string;
  targetJuz: number;
  formattedTargetJuz: string;
  hasTarget: boolean;
  progressPercentage: number;
  formattedProgressPercentage: string;
  isAchieved: boolean;
  hasExceededTarget: boolean;
  memorizedAyatInTarget: number;
  totalAyatInTarget: number;
  totalMemorizedAyat: number;
}

/**
 * Shared query hook for `/santri_hafalan_summary` (~237 docs, O(N santri)).
 */
export function useSantriHafalanSummaries(options?: {
  enabled?: boolean;
  staleTime?: number;
}) {
  return useQuery<SantriHafalanSummaryDoc[]>({
    queryKey: SANTRI_HAFALAN_SUMMARIES_QUERY_KEY,
    queryFn: getAllSantriHafalanSummaries,
    staleTime: options?.staleTime ?? 10 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
}

/**
 * Pure helper computing a per-santri hafalan progress lookup map for table display.
 */
export function buildSantriHafalanProgressMap(
  santriList: Santri[],
  targetList: TargetHafalan[],
  summaries: SantriHafalanSummaryDoc[]
): Map<string, SantriTableHafalanProgress> {
  const summaryBySantri = new Map<string, SantriHafalanSummaryDoc>();
  for (const s of summaries) {
    if (s.santriId) {
      summaryBySantri.set(s.santriId, s);
    }
  }

  const targetByKey = new Map<string, TargetHafalan>();
  for (const t of targetList) {
    const key = `${t.kelas.trim()}_${normalizeProgramCode(t.program)}`;
    targetByKey.set(key, t);
  }

  const result = new Map<string, SantriTableHafalanProgress>();

  for (const santri of santriList) {
    const prog = normalizeProgramCode(santri.program);
    const cleanKelas = santri.kelas.trim();
    const targetDoc = santri.isAlumni
      ? undefined
      : targetByKey.get(`${cleanKelas}_${prog}`);

    const calc = calculateSantriHafalanFromSummary(
      santri.id,
      summaryBySantri.get(santri.id)
    );
    const progress = calculateProgressTowardTarget(
      targetDoc,
      cleanKelas,
      prog,
      calc
    );

    const hasTarget = !santri.isAlumni && progress.juzTarget > 0;
    const displayJuz = hasTarget
      ? progress.displayJuzCompleted
      : progress.totalJuzCompleted;

    result.set(santri.id, {
      santriId: santri.id,
      juzCompleted: progress.juzCompleted,
      displayJuzCompleted: displayJuz,
      formattedDisplayJuzCompleted: formatJuz(displayJuz),
      extraJuzCompleted: progress.extraJuzCompleted,
      formattedExtraJuzCompleted: progress.formattedExtraJuzCompleted,
      targetJuz: hasTarget ? progress.juzTarget : 0,
      formattedTargetJuz: hasTarget ? progress.formattedJuzTarget : "0",
      hasTarget,
      progressPercentage: hasTarget ? progress.percentage : 0,
      formattedProgressPercentage: hasTarget
        ? progress.formattedPercentage
        : "0",
      isAchieved: hasTarget && progress.isAchieved,
      hasExceededTarget: hasTarget && progress.hasExceededTarget,
      memorizedAyatInTarget: hasTarget ? progress.memorizedAyatInTarget : 0,
      totalAyatInTarget: hasTarget ? progress.totalAyatInTarget : 0,
      totalMemorizedAyat: calc.totalMemorizedAyat,
    });
  }

  return result;
}

/**
 * Hook returning a memoized `Map<santriId, SantriTableHafalanProgress>` for `/santri`.
 */
export function useSantriHafalanProgressMap(santriList: Santri[]) {
  const {
    data: summaries = [],
    isLoading: summariesLoading,
    isError: summariesError,
  } = useSantriHafalanSummaries();

  const {
    data: targetList = [],
    isLoading: targetsLoading,
    isError: targetsError,
  } = useGetTargetHafalan();

  const progressMap = useMemo(
    () => buildSantriHafalanProgressMap(santriList, targetList, summaries),
    [santriList, targetList, summaries]
  );

  return {
    progressMap,
    isLoading: summariesLoading || targetsLoading,
    isError: summariesError || targetsError,
  };
}
