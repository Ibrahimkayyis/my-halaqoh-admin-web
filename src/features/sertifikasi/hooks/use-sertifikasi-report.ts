import { useMemo } from "react";
import { useGetSertifikasi } from "./use-sertifikasi";
import { useGetHalaqoh } from "@/features/halaqoh/hooks/use-halaqoh";
import { buildSertifikasiReportData } from "../utils/aggregate-sertifikasi-report";
import type {
  SertifikasiJenjangFilter,
  SertifikasiProgramFilter,
  SertifikasiReportData,
  SertifikasiReportRangeMode,
} from "../types/sertifikasi.types";

export function useSertifikasiReport(
  startDate: Date | null,
  endDate: Date | null,
  programFilter: SertifikasiProgramFilter,
  jenjangFilter: SertifikasiJenjangFilter,
  rangeMode: SertifikasiReportRangeMode,
  periodLabel: string,
  enabled: boolean
) {
  const {
    data: sertifikasiList = [],
    isLoading: sertifikasiLoading,
    error: sertifikasiError,
  } = useGetSertifikasi({ enabled });
  const {
    data: halaqohList = [],
    isLoading: halaqohLoading,
    error: halaqohError,
  } = useGetHalaqoh({ enabled });

  const isLoading = sertifikasiLoading || halaqohLoading;

  const reportData = useMemo<SertifikasiReportData | null>(() => {
    if (!enabled || !startDate || !endDate || isLoading) {
      return null;
    }

    return buildSertifikasiReportData({
      programFilter,
      jenjangFilter,
      rangeMode,
      periodLabel,
      startDate,
      endDate,
      sertifikasiList,
      halaqohList,
    });
  }, [
    enabled,
    startDate,
    endDate,
    isLoading,
    programFilter,
    jenjangFilter,
    rangeMode,
    periodLabel,
    sertifikasiList,
    halaqohList,
  ]);

  return {
    reportData,
    isLoading,
    error: sertifikasiError ?? halaqohError ?? null,
  };
}
