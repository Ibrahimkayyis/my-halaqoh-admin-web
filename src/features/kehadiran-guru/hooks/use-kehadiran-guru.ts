import { useMemo } from "react";
import { useDailyAbsensi } from "@/lib/firestore/hooks/use-daily-absensi";
import { useGetGuru } from "@/features/guru/hooks/use-guru";
import { useGetHalaqoh } from "@/features/halaqoh/hooks/use-halaqoh";
import type {
  SesiHalaqoh,
  GuruSessionAttendance,
  ProgramAttendanceSummary,
  AbsensiRecord,
} from "../types/kehadiran-guru.types";
import type { Guru } from "@/features/guru/types/guru.types";
import type { Halaqoh } from "@/types/models/halaqoh.types";
import { getCurrentSessionForProgram } from "../utils/prayer-times";

export const KEHADIRAN_GURU_QUERY_KEY = ["kehadiran-guru"];

/** Helper to determine the current halaqoh session based on prayer times */
export function getCurrentSession(
  date: Date = new Date(),
  programType: "R" | "T" = "T"
): SesiHalaqoh {
  return getCurrentSessionForProgram(programType, date);
}

/** Calculate attendance stats for a specific program, session, and date */
export function calculateProgramStats(
  programType: "R" | "T",
  guruList: Guru[],
  halaqohList: Halaqoh[],
  absensiRecords: AbsensiRecord[],
  selectedSession: SesiHalaqoh
): { summary: ProgramAttendanceSummary; guruList: GuruSessionAttendance[] } {
  // Filter guru by program and exclude permanent badal teachers from regular halaqoh stats
  const filteredGuru = guruList.filter((g) => g.program === programType && !g.isBadal);

  // Build guru → halaqoh mapping
  const guruHalaqohMap = new Map<string, Halaqoh>();
  for (const halaqoh of halaqohList) {
    if (halaqoh.program === programType) {
      guruHalaqohMap.set(halaqoh.guruId, halaqoh);
    }
  }

  // Build lookup map for selected session: guruId -> absensi record
  const sessionAbsensiMap = new Map<string, AbsensiRecord>();
  for (const record of absensiRecords) {
    if (record.sesi === selectedSession) {
      const existing = sessionAbsensiMap.get(record.guruId);
      if (!existing || record.createdAt > existing.createdAt) {
        sessionAbsensiMap.set(record.guruId, record);
      }
    }
  }

  const resultList: GuruSessionAttendance[] = [];

  for (const guru of filteredGuru) {
    const halaqoh = guruHalaqohMap.get(guru.id);
    const absensiRecord = sessionAbsensiMap.get(guru.id);
    const isBadalSession = absensiRecord?.isBadal === true;
    const isActive = !!absensiRecord && !isBadalSession;

    let status: GuruSessionAttendance["status"];
    let badalInfo: GuruSessionAttendance["badalInfo"] = null;

    if (!halaqoh) {
      status = "no-halaqoh";
    } else if (isBadalSession) {
      status = "badal";
      badalInfo = {
        badalGuruId: absensiRecord.badalGuruId || "",
        badalGuruNama: absensiRecord.badalGuruNama || "Guru Badal",
      };
    } else if (isActive) {
      status = "active";
    } else {
      status = "inactive";
    }

    resultList.push({
      guruId: guru.id,
      guruNama: guru.nama,
      guruNip: guru.nip,
      program: guru.program,
      halaqohId: halaqoh?.id ?? null,
      halaqohNama: halaqoh?.nama ?? null,
      kelas: halaqoh?.kelas ?? null,
      isActive,
      status,
      absensiTime: absensiRecord?.createdAt ?? null,
      badalInfo,
    });
  }

  // Sort: Active first, then badal, then inactive, then no-halaqoh, then by name
  const statusOrder = { active: 0, badal: 1, inactive: 2, "no-halaqoh": 3 };
  resultList.sort(
    (a, b) =>
      statusOrder[a.status] - statusOrder[b.status] ||
      a.guruNama.localeCompare(b.guruNama)
  );

  const totalGuru = resultList.length;
  const withHalaqoh = resultList.filter((item) => item.status !== "no-halaqoh");
  const activeCount = resultList.filter((item) => item.status === "active").length;
  const badalCount = resultList.filter((item) => item.status === "badal").length;
  const inactiveCount = resultList.filter((item) => item.status === "inactive").length;
  const noHalaqohCount = resultList.filter((item) => item.status === "no-halaqoh").length;
  const activePercentage =
    withHalaqoh.length > 0
      ? Math.round((activeCount / withHalaqoh.length) * 100)
      : 0;

  const summary: ProgramAttendanceSummary = {
    program: programType,
    totalGuru,
    totalWithHalaqoh: withHalaqoh.length,
    activeCount,
    badalCount,
    inactiveCount,
    noHalaqohCount,
    activePercentage,
  };

  return { summary, guruList: resultList };
}

export function useProgramKehadiranGuru(
  programType: "R" | "T",
  selectedDate: Date,
  selectedSession: SesiHalaqoh
) {
  const { data: guruList, isLoading: guruLoading } = useGetGuru();
  const { data: halaqohList, isLoading: halaqohLoading } = useGetHalaqoh();

  // Shared daily absensi subscription/query across Reguler & Takhassus sections
  const {
    absensiDocs,
    isLoading: absensiLoading,
    error: absensiError,
    refetch,
  } = useDailyAbsensi(selectedDate);

  const absensiRecords = useMemo<AbsensiRecord[] | undefined>(() => {
    if (!absensiDocs) return undefined;
    return absensiDocs.map((doc) => ({
      id: doc.id,
      halaqohId: doc.halaqohId,
      guruId: doc.guruId,
      tanggal: doc.tanggal,
      sesi: doc.sesi,
      createdAt: doc.createdAt,
      isBadal: doc.isBadal,
      badalGuruId: doc.badalGuruId,
      badalGuruNama: doc.badalGuruNama,
    }));
  }, [absensiDocs]);

  const result = useMemo(() => {
    if (!guruList || !halaqohList || !absensiRecords) return null;
    return calculateProgramStats(
      programType,
      guruList,
      halaqohList,
      absensiRecords,
      selectedSession
    );
  }, [programType, guruList, halaqohList, absensiRecords, selectedSession]);

  return {
    summary: result?.summary ?? null,
    guruList: result?.guruList ?? [],
    isLoading: guruLoading || halaqohLoading || absensiLoading,
    error: absensiError,
    refetch,
  };
}
