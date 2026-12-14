import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { doc, getDoc, collection, query, where, limit, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import {
  getAbsensiByHalaqohAndDateRange,
  getHafalanBySantriId,
  getSantriExtraTargetJuz,
} from "@/lib/firestore/queries/kehadiran-santri.queries";
import { toLocalDateKey } from "@/lib/firestore/hooks/use-daily-absensi";
import { useGetTargetHafalan } from "@/features/target-hafalan/hooks/use-target-hafalan";
import type { Santri } from "@/features/santri/types/santri.types";
import type { Halaqoh } from "@/types/models/halaqoh.types";
import type { Guru } from "@/features/guru/types/guru.types";
import type {
  AttendanceTimeFilter,
  SantriFilteredAttendanceStats,
} from "@/features/kehadiran-santri/types/kehadiran-santri.types";
import { getSertifikasiBySantriId } from "@/lib/firestore/queries/sertifikasi.queries";
import type { SertifikasiTahfidz } from "@/features/sertifikasi/types/sertifikasi.types";
import { deduplicatePassedSertifikasi } from "@/features/sertifikasi/utils/sertifikasi-helper";

import {
  calculateExtraProgressSummary,
  calculateProgressTowardTarget,
} from "@/features/target-hafalan/utils/target-hafalan-helper";
import { normalizeProgramCode } from "@/features/target-hafalan/data/curriculum-data";
import { calculateSantriHafalan } from "@/lib/quran/quran-service";


export const SANTRI_DETAIL_QUERY_KEY = ["santri-detail"];

/** Fetch a single santri document by ID (or NIS fallback) */
async function getSantriById(id: string): Promise<Santri | null> {
  if (!id) return null;

  // 1. Try document ID
  const ref = doc(db, "santri", id);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const data = snap.data();
    return {
      id: snap.id,
      nis: data.nis,
      nama: data.nama,
      kelas: data.kelas,
      program: data.program,
      halaqohId: data.halaqohId ?? null,
      isAlumni: data.isAlumni ?? false,
      profilePicture: data.profilePicture ?? null,
      authUid: data.authUid ?? null,
      waliSantri: data.waliSantri ?? null,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  }

  // 2. Fallback: Query by NIS
  const colRef = collection(db, "santri");
  const q = query(colRef, where("nis", "==", id), limit(1));
  const qSnap = await getDocs(q);
  if (!qSnap.empty) {
    const docSnap = qSnap.docs[0];
    const data = docSnap.data();
    return {
      id: docSnap.id,
      nis: data.nis,
      nama: data.nama,
      kelas: data.kelas,
      program: data.program,
      halaqohId: data.halaqohId ?? null,
      isAlumni: data.isAlumni ?? false,
      profilePicture: data.profilePicture ?? null,
      authUid: data.authUid ?? null,
      waliSantri: data.waliSantri ?? null,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  }

  return null;
}

/** Fetch halaqoh by ID */
async function getHalaqohById(id: string): Promise<Halaqoh | null> {
  const ref = doc(db, "halaqoh", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    id: snap.id,
    nama: data.nama,
    kelas: data.kelas,
    program: data.program,
    guruId: data.guruId,
    guruNama: data.guruNama,
    santriIds: data.santriIds ?? [],
    jumlahSantri: data.jumlahSantri ?? 0,
    createdAt: data.createdAt?.toDate?.() ?? new Date(),
    updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
  };
}

/** Fetch guru by ID */
async function getGuruById(id: string): Promise<Guru | null> {
  const ref = doc(db, "guru", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    id: snap.id,
    nip: data.nip,
    nama: data.nama,
    program: data.program,
    phone: data.phone,
    email: data.email,
    profilePicture: data.profilePicture,
    authUid: data.authUid,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

/**
 * Hook for fetching base santri info, profile, halaqoh, guru, and hafalan progress
 */
export function useSantriBaseInfo(santriId: string) {
  // 1. Fetch Santri
  const { data: santri, isLoading: santriLoading } = useQuery({
    queryKey: [...SANTRI_DETAIL_QUERY_KEY, "santri", santriId],
    queryFn: () => getSantriById(santriId),
    enabled: !!santriId,
  });

  // 2. Fetch Halaqoh
  const halaqohId = santri?.halaqohId;
  const { data: halaqoh, isLoading: halaqohLoading } = useQuery({
    queryKey: [...SANTRI_DETAIL_QUERY_KEY, "halaqoh", halaqohId],
    queryFn: () => getHalaqohById(halaqohId!),
    enabled: !!halaqohId,
  });

  // 3. Fetch Guru
  const guruId = halaqoh?.guruId;
  const { data: guru, isLoading: guruLoading } = useQuery({
    queryKey: [...SANTRI_DETAIL_QUERY_KEY, "guru", guruId],
    queryFn: () => getGuruById(guruId!),
    enabled: !!guruId,
  });

  // 4. Fetch Admin Target Hafalan
  const { data: targetList, isLoading: targetLoading } = useGetTargetHafalan();
  const adminTarget = useMemo(() => {
    if (!targetList || !santri) return null;
    const santriProg = normalizeProgramCode(santri.program);
    const cleanKelas = santri.kelas.trim();
    return (
      targetList.find(
        (t) =>
          t.kelas.trim() === cleanKelas &&
          normalizeProgramCode(t.program) === santriProg
      ) ?? null
    );
  }, [targetList, santri]);

  const resolvedSantriId = santri?.id ?? santriId;

  // 5. Fetch Extra Target Juz
  const { data: extraJuzList = [], isLoading: extraLoading } = useQuery({
    queryKey: [...SANTRI_DETAIL_QUERY_KEY, "extraTarget", resolvedSantriId],
    queryFn: () => getSantriExtraTargetJuz(resolvedSantriId),
    enabled: !!resolvedSantriId,
  });

  // 6. Fetch Hafalan Records
  const { data: hafalanRecords = [], isLoading: hafalanLoading } = useQuery({
    queryKey: [...SANTRI_DETAIL_QUERY_KEY, "hafalan", resolvedSantriId],
    queryFn: () => getHafalanBySantriId(resolvedSantriId),
    enabled: !!resolvedSantriId,
  });

  // Calculate progress hafalan synced 1:1 with Mobile calculation engine
  const hafalanProgress = useMemo(() => {
    if (!santri) {
      return {
        adminProgress: 0,
        formattedAdminProgress: "0",
        adminJuzTarget: 0,
        formattedAdminJuzTarget: "0",
        adminJuzCompleted: 0,
        formattedAdminJuzCompleted: "0",
        displayJuzCompleted: 0,
        formattedDisplayJuzCompleted: "0",
        hasExceededTarget: false,
        adminCompletedJuzList: [] as number[],
        targetJuzList: [] as number[],
        memorizedAyatInTarget: 0,
        totalAyatInTarget: 0,
        isAchieved: false,
        extraProgress: 0,
        formattedExtraProgress: "0",
        extraJuzTarget: 0,
        formattedExtraJuzTarget: "0",
        extraJuzCompleted: 0,
        formattedExtraJuzCompleted: "0",
        extraJuzList: [] as number[],
        extraCompletedJuzList: [] as number[],
        memorizedAyatInExtra: 0,
        totalAyatInExtra: 0,
      };
    }

    const prog = normalizeProgramCode(santri.program);
    const calc = calculateSantriHafalan(santri.id, hafalanRecords);

    // 1. Admin Curriculum Target Progress (equal 1.0 weight per juz / sub-range)
    const targetSummary = calculateProgressTowardTarget(
      adminTarget,
      santri.kelas,
      prog,
      calc
    );
    const adminCompletedJuzList = calc.completedJuzList.filter((j) =>
      targetSummary.targetJuzList.includes(j)
    );

    // 2. Extra Target Progress (combines Firestore extraJuzList + memorized juz outside admin target)
    const extraSummary = calculateExtraProgressSummary(
      extraJuzList,
      targetSummary.targetJuzList,
      calc.juzProgressMap
    );
    const extraCompletedJuzList = calc.completedJuzList.filter((j) =>
      extraSummary.extraJuzList.includes(j)
    );

    return {
      adminProgress: targetSummary.percentage,
      formattedAdminProgress: targetSummary.formattedPercentage,
      adminJuzTarget: targetSummary.juzTarget,
      formattedAdminJuzTarget: targetSummary.formattedJuzTarget,
      adminJuzCompleted: targetSummary.juzCompleted,
      formattedAdminJuzCompleted: targetSummary.formattedJuzCompleted,
      displayJuzCompleted: targetSummary.displayJuzCompleted,
      formattedDisplayJuzCompleted: targetSummary.formattedDisplayJuzCompleted,
      hasExceededTarget: targetSummary.hasExceededTarget,
      adminCompletedJuzList,
      targetJuzList: targetSummary.targetJuzList,
      memorizedAyatInTarget: targetSummary.memorizedAyatInTarget,
      totalAyatInTarget: targetSummary.totalAyatInTarget,
      isAchieved: targetSummary.isAchieved,
      extraProgress: extraSummary.extraProgress,
      formattedExtraProgress: extraSummary.formattedExtraProgress,
      extraJuzTarget: extraSummary.extraJuzTarget,
      formattedExtraJuzTarget: extraSummary.formattedExtraJuzTarget,
      extraJuzCompleted: extraSummary.extraJuzCompleted,
      formattedExtraJuzCompleted: extraSummary.formattedExtraJuzCompleted,
      extraJuzList: extraSummary.extraJuzList,
      extraCompletedJuzList,
      memorizedAyatInExtra: extraSummary.memorizedAyatInExtra,
      totalAyatInExtra: extraSummary.totalAyatInExtra,
    };
  }, [santri, adminTarget, extraJuzList, hafalanRecords]);

  // 7. Fetch Sertifikasi for this santri
  const { data: sertifikasiList = [], isLoading: sertifikasiLoading } = useQuery({
    queryKey: [...SANTRI_DETAIL_QUERY_KEY, "sertifikasi", santriId],
    queryFn: () => getSertifikasiBySantriId(santriId),
    enabled: !!santriId,
  });

  // Derived: only passed records, deduplicated per juz and sorted ascending
  const certifiedJuzList = useMemo<SertifikasiTahfidz[]>(
    () => deduplicatePassedSertifikasi(sertifikasiList),
    [sertifikasiList]
  );

  const isLoading =
    santriLoading ||
    halaqohLoading ||
    guruLoading ||
    targetLoading ||
    extraLoading ||
    hafalanLoading ||
    sertifikasiLoading;

  return {
    santri: santri ?? null,
    halaqoh: halaqoh ?? null,
    guru: guru ?? null,
    adminTarget: adminTarget ?? null,
    extraJuzList,
    hafalanProgress,
    sertifikasiList,
    certifiedJuzList,
    isLoading,
  };
}

/**
 * Hook for fetching isolated attendance stats by filter (all time, 7days, 30days, 3months, 6months, specificMonth)
 */
export function useSantriFilteredAttendance(
  santriId: string,
  halaqohId: string | null | undefined,
  santriNis: string | undefined,
  filterType: AttendanceTimeFilter,
  month: number = new Date().getMonth() + 1,
  year: number = new Date().getFullYear()
) {
  const { startDate, endDate, label } = useMemo(() => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);

    let start = new Date(2020, 0, 1);
    let lbl = "Seluruh Waktu";

    switch (filterType) {
      case "all":
        start = new Date(2020, 0, 1);
        lbl = "Seluruh Waktu";
        break;
      case "7days":
        start = new Date(now);
        start.setDate(start.getDate() - 6);
        start.setHours(0, 0, 0, 0);
        lbl = "Seminggu Terakhir";
        break;
      case "30days":
        start = new Date(now);
        start.setDate(start.getDate() - 29);
        start.setHours(0, 0, 0, 0);
        lbl = "Sebulan Terakhir";
        break;
      case "3months":
        start = new Date(now);
        start.setDate(start.getDate() - 89);
        start.setHours(0, 0, 0, 0);
        lbl = "3 Bulan Terakhir";
        break;
      case "6months":
        start = new Date(now);
        start.setDate(start.getDate() - 179);
        start.setHours(0, 0, 0, 0);
        lbl = "6 Bulan Terakhir";
        break;
      case "specificMonth":
        start = new Date(year, month - 1, 1, 0, 0, 0, 0);
        const endMonth = new Date(year, month, 0, 23, 59, 59, 999);
        end.setTime(endMonth.getTime());
        const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
        lbl = `Bulan ${monthNames[month - 1]} ${year}`;
        break;
    }

    return { startDate: start, endDate: end, label: lbl };
  }, [filterType, month, year]);

  const startKey = toLocalDateKey(startDate);
  const endKey = toLocalDateKey(endDate);

  const queryKey = useMemo(
    () => [...SANTRI_DETAIL_QUERY_KEY, "absensi", halaqohId, filterType, startKey, endKey],
    [halaqohId, filterType, startKey, endKey]
  );

  // Scoped one-shot query filtered server-side by halaqohId (backed by composite index).
  // queryKey memuat startKey/endKey yang menentukan startDate/endDate secara 1-ke-1.
  // eslint-disable-next-line @tanstack/query/exhaustive-deps
  const { data: absensiDocs = [], isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () => getAbsensiByHalaqohAndDateRange(halaqohId!, startDate, endDate),
    staleTime: 5 * 60 * 1000,
    enabled: !!halaqohId,
  });

  const attendanceStats = useMemo<SantriFilteredAttendanceStats>(() => {
    let hadirCount = 0;
    let sakitCount = 0;
    let izinCount = 0;
    let alfaCount = 0;
    let totalSessions = 0;

    for (const docData of absensiDocs) {
      if (docData.tanggal < startDate || docData.tanggal > endDate) {
        continue;
      }

      const rec = docData.records.find((r) => r.santriId === santriId || r.nis === santriNis);
      if (!rec) continue;

      totalSessions++;

      switch (rec.status as string) {
        // 'hadir_barcode', 'hadir_manual', and 'terlambat' are legacy Firestore values
        // normalized to 'hadir' here for backward compatibility (read-time normalization)
        case "hadir":
        case "hadir_barcode":
        case "hadir_manual":
        case "terlambat":
          hadirCount++;
          break;
        case "sakit":
          sakitCount++;
          break;
        case "izin":
          izinCount++;
          break;
        case "alfa":
          alfaCount++;
          break;
      }
    }

    const attendancePercentage =
      totalSessions > 0 ? Math.round((hadirCount / totalSessions) * 100) : 0;

    return {
      filterType,
      label,
      month,
      year,
      totalSessions,
      hadirCount,
      sakitCount,
      izinCount,
      alfaCount,
      attendancePercentage,
    };
  }, [santriId, santriNis, absensiDocs, startDate, endDate, filterType, label, month, year]);

  return {
    attendanceStats,
    isLoading,
    isFetching,
  };
}
