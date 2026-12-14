import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAbsensiByDateRange } from "@/lib/firestore/queries/kehadiran-guru.queries";
import { useGetGuru } from "@/features/guru/hooks/use-guru";
import { useGetHalaqoh } from "@/features/halaqoh/hooks/use-halaqoh";
import { clampEndDateToToday, toLocalDateKey } from "@/lib/utils/schedule-helper";
import { buildKehadiranGuruReportData } from "../utils/aggregate-guru-report";
import type {
  GuruReportRangeMode,
  KehadiranGuruReportData,
  ProgramFilter,
} from "../types/kehadiran-guru.types";

export function useKehadiranGuruReport(
  startDate: Date | null,
  endDate: Date | null,
  programFilter: ProgramFilter,
  rangeMode: GuruReportRangeMode,
  periodLabel: string,
  enabled: boolean
) {
  const { data: guruList = [], isLoading: guruLoading } = useGetGuru({ enabled });
  const { data: halaqohList = [], isLoading: halaqohLoading } = useGetHalaqoh({ enabled });

  const { queryStart, queryEnd, isFutureRange } = useMemo(() => {
    if (!startDate || !endDate) {
      return { queryStart: null, queryEnd: null, isFutureRange: false };
    }
    const start = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate(),
      0,
      0,
      0,
      0
    );
    const { effectiveEndDate, isFutureRange: future } = clampEndDateToToday(
      start,
      endDate
    );
    return {
      queryStart: start,
      queryEnd: effectiveEndDate,
      isFutureRange: future,
    };
  }, [startDate, endDate]);

  const startKey = queryStart ? toLocalDateKey(queryStart) : "";
  const endKey = queryEnd ? toLocalDateKey(queryEnd) : "";

  const {
    data: absensiRecords = [],
    isLoading: absensiLoading,
    error,
  } = useQuery({
    queryKey: ["kehadiran-guru-report", startKey, endKey],
    queryFn: () => {
      const [sy, sm, sd] = startKey.split("-").map(Number);
      const [ey, em, ed] = endKey.split("-").map(Number);
      return getAbsensiByDateRange(
        new Date(sy, sm - 1, sd, 0, 0, 0, 0),
        new Date(ey, em - 1, ed, 23, 59, 59, 999)
      );
    },
    enabled:
      enabled && !!startKey && !!endKey && !isFutureRange,
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = guruLoading || halaqohLoading || absensiLoading;

  const reportData = useMemo<KehadiranGuruReportData | null>(() => {
    if (!enabled || !queryStart || !queryEnd || isLoading) {
      return null;
    }

    return buildKehadiranGuruReportData({
      programFilter,
      rangeMode,
      periodLabel,
      startDate: queryStart,
      endDate: queryEnd,
      guruList,
      halaqohList,
      absensiRecords,
    });
  }, [
    enabled,
    queryStart,
    queryEnd,
    isLoading,
    programFilter,
    rangeMode,
    periodLabel,
    guruList,
    halaqohList,
    absensiRecords,
  ]);

  return {
    reportData,
    isLoading,
    error,
  };
}
