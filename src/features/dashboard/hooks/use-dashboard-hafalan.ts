import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useGetSantri } from "@/features/santri/hooks/use-santri";
import { useGetTargetHafalan } from "@/features/target-hafalan/hooks/use-target-hafalan";
import {
  getAllSantriHafalanSummaries,
  type HafalanSantriDoc,
  type SantriHafalanSummaryDoc,
} from "@/lib/firestore/queries/kehadiran-santri.queries";
import {
  getCompletedJuzCountDouble,
  getTargetJuzCountDouble,
} from "@/features/target-hafalan/utils/target-hafalan-helper";
import { normalizeProgramCode } from "@/features/target-hafalan/data/curriculum-data";
import {
  calculateSantriHafalan,
  calculateSantriHafalanFromSummary,
} from "@/lib/quran/quran-service";
import type { SantriHafalanCalculation } from "@/lib/quran/types";
import type { Santri } from "@/features/santri/types/santri.types";
import type { TargetHafalan } from "@/features/target-hafalan/types/target-hafalan.types";

export const DASHBOARD_HAFALAN_QUERY_KEY = ["dashboard", "hafalan-achievement"];
export const DASHBOARD_HAFALAN_CACHE_KEY = "myhalaqoh_dashboard_hafalan_cache_v1";
export const DASHBOARD_HAFALAN_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

interface CachedDashboardHafalanPayload {
  stats: KelasHafalanStat[];
  summary: DashboardHafalanSummary;
  tahunAjaran: string | null;
  semesterAktif: 1 | 2 | null;
  updatedAt: number;
}

function readDashboardHafalanCache(): CachedDashboardHafalanPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DASHBOARD_HAFALAN_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedDashboardHafalanPayload>;
    if (
      typeof parsed.updatedAt !== "number" ||
      Date.now() - parsed.updatedAt >= DASHBOARD_HAFALAN_CACHE_TTL_MS ||
      !Array.isArray(parsed.stats) ||
      !parsed.summary
    ) {
      return null;
    }
    return {
      stats: parsed.stats,
      summary: parsed.summary,
      tahunAjaran: parsed.tahunAjaran ?? null,
      semesterAktif: parsed.semesterAktif ?? null,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

function writeDashboardHafalanCache(payload: CachedDashboardHafalanPayload): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      DASHBOARD_HAFALAN_CACHE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function clearDashboardHafalanCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DASHBOARD_HAFALAN_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface ProgramHafalanStat {
  program: "R" | "T";
  targetJuz: number;
  hasTarget: boolean;
  totalSantri: number;
  achievedSantri: number;
  percentage: number;
}

export interface KelasHafalanStat {
  kelas: string; // "Kelas 7", "Kelas 8", etc.
  kelasNum: string; // "7", "8", etc.
  reguler: number; // 0-100 percentage for chart
  takhassus: number; // 0-100 percentage for chart
  regulerStat: ProgramHafalanStat;
  takhassusStat: ProgramHafalanStat;
}

export interface DashboardHafalanSummary {
  avgReguler: number;
  avgTakhassus: number;
  avgTotal: number;
  totalActiveSantri: number;
  totalAchievedSantri: number;
  totalRegulerSantri: number;
  totalRegulerAchieved: number;
  totalTakhassusSantri: number;
  totalTakhassusAchieved: number;
}

export interface DashboardHafalanResult {
  stats: KelasHafalanStat[];
  summary: DashboardHafalanSummary;
  tahunAjaran: string | null;
  semesterAktif: 1 | 2 | null;
  isDummyData: boolean;
  isLoading: boolean;
  isRefreshing?: boolean;
  isFromCache?: boolean;
  lastUpdatedAt?: Date | null;
  isError: boolean;
  refetch: () => void;
}

const CLASSES = ["7", "8", "9", "10", "11", "12"];

function evaluateHafalanStatsFromCalcMap(
  activeSantri: Santri[],
  targetList: TargetHafalan[],
  santriCalcMap: Map<string, SantriHafalanCalculation>
): {
  stats: KelasHafalanStat[];
  summary: DashboardHafalanSummary;
  tahunAjaran: string | null;
  semesterAktif: 1 | 2 | null;
  isDummyData: boolean;
} {
  // Extract global academic year & active semester
  const firstWithSemester = targetList.find((t) => t.semesterAktif !== null);
  const semesterAktif = firstWithSemester?.semesterAktif ?? null;
  const firstWithTahun = targetList.find(
    (t) => t.tahunAjaran !== null && t.tahunAjaran !== ""
  );
  const tahunAjaran = firstWithTahun?.tahunAjaran ?? null;

  // Calculate stats per class (7-12)
  let totalRegulerSantriWithTarget = 0;
  let totalRegulerAchievedWithTarget = 0;
  let totalTakhassusSantriWithTarget = 0;
  let totalTakhassusAchievedWithTarget = 0;

  const evaluateCohort = (kelasNum: string, prog: "R" | "T"): ProgramHafalanStat => {
    const targetDoc = targetList.find(
      (t) =>
        t.kelas.trim() === kelasNum && normalizeProgramCode(t.program) === prog
    );
    const targetJuz = getTargetJuzCountDouble(targetDoc, kelasNum, prog);
    const hasTarget =
      targetDoc?.semesterAktif !== null &&
      targetDoc?.semesterAktif !== undefined &&
      targetJuz > 0;

    const cohortSantri = activeSantri.filter(
      (s) => s.kelas.trim() === kelasNum && normalizeProgramCode(s.program) === prog
    );

    let achievedCount = 0;
    if (hasTarget) {
      for (const s of cohortSantri) {
        const calc = santriCalcMap.get(s.id);
        const completedJuz = getCompletedJuzCountDouble(
          targetDoc,
          kelasNum,
          prog,
          calc?.juzProgressMap
        );
        if (completedJuz >= targetJuz - 1e-6) {
          achievedCount++;
        }
      }
    }

    const percentage =
      hasTarget && cohortSantri.length > 0
        ? Math.min(100, Math.round((achievedCount / cohortSantri.length) * 100))
        : 0;

    return {
      program: prog,
      targetJuz,
      hasTarget,
      totalSantri: cohortSantri.length,
      achievedSantri: achievedCount,
      percentage,
    };
  };

  const stats: KelasHafalanStat[] = CLASSES.map((kelasNum) => {
    const regulerStat = evaluateCohort(kelasNum, "R");
    if (regulerStat.hasTarget) {
      totalRegulerSantriWithTarget += regulerStat.totalSantri;
      totalRegulerAchievedWithTarget += regulerStat.achievedSantri;
    }

    const takhassusStat = evaluateCohort(kelasNum, "T");
    if (takhassusStat.hasTarget) {
      totalTakhassusSantriWithTarget += takhassusStat.totalSantri;
      totalTakhassusAchievedWithTarget += takhassusStat.achievedSantri;
    }

    return {
      kelas: `Kelas ${kelasNum}`,
      kelasNum,
      reguler: regulerStat.percentage,
      takhassus: takhassusStat.percentage,
      regulerStat,
      takhassusStat,
    };
  });

  // Calculate weighted summary averages
  const avgReguler =
    totalRegulerSantriWithTarget > 0
      ? Math.round(
          (totalRegulerAchievedWithTarget / totalRegulerSantriWithTarget) * 100
        )
      : 0;

  const avgTakhassus =
    totalTakhassusSantriWithTarget > 0
      ? Math.round(
          (totalTakhassusAchievedWithTarget / totalTakhassusSantriWithTarget) * 100
        )
      : 0;

  const totalSantriWithTarget =
    totalRegulerSantriWithTarget + totalTakhassusSantriWithTarget;
  const totalAchievedWithTarget =
    totalRegulerAchievedWithTarget + totalTakhassusAchievedWithTarget;

  const avgTotal =
    totalSantriWithTarget > 0
      ? Math.round((totalAchievedWithTarget / totalSantriWithTarget) * 100)
      : 0;

  const summary: DashboardHafalanSummary = {
    avgReguler,
    avgTakhassus,
    avgTotal,
    totalActiveSantri: activeSantri.length,
    totalAchievedSantri: totalAchievedWithTarget,
    totalRegulerSantri: totalRegulerSantriWithTarget,
    totalRegulerAchieved: totalRegulerAchievedWithTarget,
    totalTakhassusSantri: totalTakhassusSantriWithTarget,
    totalTakhassusAchieved: totalTakhassusAchievedWithTarget,
  };

  return {
    stats,
    summary,
    tahunAjaran,
    semesterAktif,
    isDummyData: false,
  };
}

/**
 * Pure calculation function from raw `hafalan_santri` records (kept for parity tests & reusability).
 */
export function calculateHafalanStats(
  santriList: Santri[],
  targetList: TargetHafalan[],
  hafalanRecords: HafalanSantriDoc[]
) {
  const activeSantri = santriList.filter((s) => !s.isAlumni);

  const recordsBySantri = new Map<string, HafalanSantriDoc[]>();
  for (const r of hafalanRecords) {
    if (!r.santriId) continue;
    const list = recordsBySantri.get(r.santriId);
    if (list) list.push(r);
    else recordsBySantri.set(r.santriId, [r]);
  }

  const santriCalcMap = new Map<string, SantriHafalanCalculation>();
  for (const s of activeSantri) {
    santriCalcMap.set(s.id, calculateSantriHafalan(s.id, recordsBySantri.get(s.id) ?? []));
  }

  return evaluateHafalanStatsFromCalcMap(activeSantri, targetList, santriCalcMap);
}

/**
 * Pure calculation function from pre-aggregated `/santri_hafalan_summary/{santriId}` documents.
 * Produces 100% identical (0-mismatch) results to `calculateHafalanStats` using O(N santri) reads.
 */
export function calculateHafalanStatsFromSummaries(
  santriList: Santri[],
  targetList: TargetHafalan[],
  summaries: SantriHafalanSummaryDoc[]
) {
  const activeSantri = santriList.filter((s) => !s.isAlumni);

  const summaryBySantri = new Map<string, SantriHafalanSummaryDoc>();
  for (const sum of summaries) {
    if (sum.santriId) {
      summaryBySantri.set(sum.santriId, sum);
    }
  }

  const santriCalcMap = new Map<string, SantriHafalanCalculation>();
  for (const s of activeSantri) {
    santriCalcMap.set(
      s.id,
      calculateSantriHafalanFromSummary(s.id, summaryBySantri.get(s.id))
    );
  }

  return evaluateHafalanStatsFromCalcMap(activeSantri, targetList, santriCalcMap);
}

/**
 * Main TanStack Query hook for dashboard hafalan statistics.
 *
 * Reads pre-aggregated `/santri_hafalan_summary` (~237 docs, O(N santri)) instead of
 * full-scanning `hafalan_santri` (17K+ docs), combined with a 30-minute localStorage
 * snapshot cache + manual refresh button (`refetch()`).
 */
export function useDashboardHafalan(): DashboardHafalanResult {
  const [cachedPayload, setCachedPayload] =
    useState<CachedDashboardHafalanPayload | null>(null);
  const [cacheChecked, setCacheChecked] = useState(false);

  // Hydrate from localStorage after mount to stay SSR-safe
  useEffect(() => {
    setCachedPayload(readDashboardHafalanCache());
    setCacheChecked(true);
  }, []);

  const shouldFetchLive = cacheChecked && cachedPayload === null;

  const {
    data: santriList = [],
    isLoading: santriLoading,
    isFetching: santriFetching,
    isError: santriError,
    refetch: refetchSantri,
  } = useGetSantri({ enabled: shouldFetchLive });

  const {
    data: targetList = [],
    isLoading: targetLoading,
    isFetching: targetFetching,
    isError: targetError,
    refetch: refetchTarget,
  } = useGetTargetHafalan({ enabled: shouldFetchLive });

  const {
    data: hafalanSummaries,
    dataUpdatedAt: hafalanUpdatedAt,
    isLoading: hafalanLoading,
    isFetching: hafalanFetching,
    isError: hafalanError,
    refetch: refetchHafalan,
  } = useQuery({
    queryKey: DASHBOARD_HAFALAN_QUERY_KEY,
    queryFn: getAllSantriHafalanSummaries,
    staleTime: DASHBOARD_HAFALAN_CACHE_TTL_MS,
    gcTime: 60 * 60 * 1000,
    enabled: shouldFetchLive,
  });

  const calculated = useMemo(() => {
    return calculateHafalanStatsFromSummaries(
      santriList,
      targetList,
      hafalanSummaries ?? []
    );
  }, [santriList, targetList, hafalanSummaries]);

  // Persist freshly computed stats to localStorage once live queries succeed
  useEffect(() => {
    if (
      !shouldFetchLive ||
      santriLoading ||
      targetLoading ||
      hafalanLoading ||
      santriError ||
      targetError ||
      hafalanError ||
      hafalanSummaries === undefined
    ) {
      return;
    }

    const updatedAt = hafalanUpdatedAt || Date.now();
    writeDashboardHafalanCache({
      stats: calculated.stats,
      summary: calculated.summary,
      tahunAjaran: calculated.tahunAjaran,
      semesterAktif: calculated.semesterAktif,
      updatedAt,
    });
  }, [
    shouldFetchLive,
    santriLoading,
    targetLoading,
    hafalanLoading,
    santriError,
    targetError,
    hafalanError,
    hafalanSummaries,
    hafalanUpdatedAt,
    calculated,
  ]);

  const refetch = useCallback(() => {
    clearDashboardHafalanCache();
    setCachedPayload(null);
    setCacheChecked(true);
    void refetchSantri();
    void refetchTarget();
    void refetchHafalan();
  }, [refetchSantri, refetchTarget, refetchHafalan]);

  const isFromCache = cachedPayload !== null;
  const isLoading = !cacheChecked
    ? true
    : isFromCache
      ? false
      : santriLoading || targetLoading || hafalanLoading;
  const isRefreshing =
    !isLoading && (santriFetching || targetFetching || hafalanFetching);
  const lastUpdatedAt = isFromCache
    ? new Date(cachedPayload.updatedAt)
    : hafalanUpdatedAt
      ? new Date(hafalanUpdatedAt)
      : null;

  return {
    stats: isFromCache ? cachedPayload.stats : calculated.stats,
    summary: isFromCache ? cachedPayload.summary : calculated.summary,
    tahunAjaran: isFromCache ? cachedPayload.tahunAjaran : calculated.tahunAjaran,
    semesterAktif: isFromCache
      ? cachedPayload.semesterAktif
      : calculated.semesterAktif,
    isDummyData: false,
    isLoading,
    isRefreshing,
    isFromCache,
    lastUpdatedAt,
    isError: !isFromCache && (santriError || targetError || hafalanError),
    refetch,
  };
}
