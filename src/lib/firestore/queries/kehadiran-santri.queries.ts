import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  onSnapshot,
  doc,
  getDoc,
  Timestamp,
  type QueryConstraint,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import type {
  AbsensiDocData,
  AbsensiSantriRecord,
} from "@/features/kehadiran-santri/types/kehadiran-santri.types";
import type { SesiHalaqoh } from "@/features/kehadiran-guru/types/kehadiran-guru.types";

const FIRESTORE_IN_QUERY_LIMIT = 30;

function mapAbsensiDoc(
  id: string,
  data: Record<string, unknown>
): AbsensiDocData {
  return {
    id,
    halaqohId: (data.halaqohId as string) ?? "",
    guruId: (data.guruId as string) ?? "",
    tanggal: (data.tanggal as Timestamp)?.toDate?.() ?? new Date(),
    sesi: (data.sesi as SesiHalaqoh) ?? "shubuh",
    records: (data.records as AbsensiSantriRecord[]) ?? [],
    createdAt: (data.createdAt as Timestamp)?.toDate?.() ?? new Date(),
    updatedAt: (data.updatedAt as Timestamp)?.toDate?.() ?? new Date(),
    isBadal: data.isBadal === true,
    badalGuruId: data.badalGuruId as string | undefined,
    badalGuruNama: data.badalGuruNama as string | undefined,
  };
}

/**
 * Fetch all absensi records within a date range (start to end inclusive).
 */
export async function getAbsensiByDateRange(
  startDate: Date,
  endDate: Date
): Promise<AbsensiDocData[]> {
  const absensiRef = collection(db, "absensi");
  const q = query(
    absensiRef,
    where("tanggal", ">=", Timestamp.fromDate(startDate)),
    where("tanggal", "<=", Timestamp.fromDate(endDate))
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) =>
    mapAbsensiDoc(docSnap.id, docSnap.data())
  );
}

/**
 * Fetch absensi records for a single halaqoh within a date range.
 * Backed by composite index: absensi (halaqohId ASC, tanggal DESC).
 */
export async function getAbsensiByHalaqohAndDateRange(
  halaqohId: string,
  startDate: Date,
  endDate: Date
): Promise<AbsensiDocData[]> {
  if (!halaqohId) return [];
  const absensiRef = collection(db, "absensi");
  const q = query(
    absensiRef,
    where("halaqohId", "==", halaqohId),
    where("tanggal", ">=", Timestamp.fromDate(startDate)),
    where("tanggal", "<=", Timestamp.fromDate(endDate)),
    orderBy("tanggal", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) =>
    mapAbsensiDoc(docSnap.id, docSnap.data())
  );
}

/**
 * Realtime subscription to absensi records within a date range.
 * Returns an unsubscribe function.
 */
export function subscribeAbsensiByDateRange(
  startDate: Date,
  endDate: Date,
  onData: (data: AbsensiDocData[]) => void,
  onError?: (err: Error) => void
): () => void {
  const absensiRef = collection(db, "absensi");
  const q = query(
    absensiRef,
    where("tanggal", ">=", Timestamp.fromDate(startDate)),
    where("tanggal", "<=", Timestamp.fromDate(endDate))
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map((docSnap) =>
        mapAbsensiDoc(docSnap.id, docSnap.data())
      );
      onData(docs);
    },
    (err) => {
      console.error("Realtime absensi error:", err);
      onError?.(err);
    }
  );
}

/**
 * Realtime subscription to absensi records for a single halaqoh within a date range.
 * Backed by composite index: absensi (halaqohId ASC, tanggal DESC).
 */
export function subscribeAbsensiByHalaqohAndDateRange(
  halaqohId: string,
  startDate: Date,
  endDate: Date,
  onData: (data: AbsensiDocData[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!halaqohId) {
    onData([]);
    return () => {};
  }

  const absensiRef = collection(db, "absensi");
  const q = query(
    absensiRef,
    where("halaqohId", "==", halaqohId),
    where("tanggal", ">=", Timestamp.fromDate(startDate)),
    where("tanggal", "<=", Timestamp.fromDate(endDate)),
    orderBy("tanggal", "desc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map((docSnap) =>
        mapAbsensiDoc(docSnap.id, docSnap.data())
      );
      onData(docs);
    },
    (err) => {
      console.error("Realtime halaqoh absensi error:", err);
      onError?.(err);
    }
  );
}

/** Raw setoran hafalan document */
export interface HafalanSantriDoc {
  id: string;
  santriId: string;
  guruId?: string;
  halaqohId?: string;
  tanggalSetoran: Date;
  jenis: "ziyadah" | "murajaah" | string;
  juz: number;
  surah: string;
  surahNumber: number;
  ayatMulai: number;
  ayatSelesai: number;
  nilai: string;
  nilaiKelancaran: number;
  nilaiTajwid: number;
  catatan?: string;
  createdAt: Date;
}

/** Helper to parse Firestore doc into HafalanSantriDoc */
export function mapHafalanDoc(id: string, data: Record<string, any>): HafalanSantriDoc {
  const tanggal = (data.tanggalSetoran as Timestamp)?.toDate
    ? (data.tanggalSetoran as Timestamp).toDate()
    : (data.createdAt as Timestamp)?.toDate
    ? (data.createdAt as Timestamp).toDate()
    : (data.tanggal as Timestamp)?.toDate
    ? (data.tanggal as Timestamp).toDate()
    : new Date();

  const jenisRaw = String(data.jenis || "ziyadah").toLowerCase().trim();
  const jenis = jenisRaw.includes("mura") ? "murajaah" : "ziyadah";

  const kelancaran = typeof data.nilaiKelancaran === "number" ? data.nilaiKelancaran : typeof data.nilai === "number" ? data.nilai : 85;
  const tajwid = typeof data.nilaiTajwid === "number" ? data.nilaiTajwid : typeof data.nilai === "number" ? data.nilai : 85;

  return {
    id,
    santriId: (data.santriId as string) ?? "",
    guruId: data.guruId as string | undefined,
    halaqohId: data.halaqohId as string | undefined,
    tanggalSetoran: tanggal,
    jenis,
    juz: (data.juz as number) ?? 1,
    surah: (data.surahName as string) ?? (data.surah as string) ?? "",
    surahNumber: (data.surahId as number) ?? (data.surahNumber as number) ?? 1,
    ayatMulai: (data.ayatMulai as number) ?? 1,
    ayatSelesai: (data.ayatSelesai as number) ?? 1,
    nilai: String(data.nilai ?? "A"),
    nilaiKelancaran: kelancaran,
    nilaiTajwid: tajwid,
    catatan: data.catatan as string | undefined,
    createdAt: (data.createdAt as Timestamp)?.toDate?.() ?? tanggal,
  };
}

/**
 * Fetch all memorization records (setoran hafalan) for a specific santri.
 */
export async function getHafalanBySantriId(
  santriId: string
): Promise<HafalanSantriDoc[]> {
  const hafalanRef = collection(db, "hafalan_santri");
  const q = query(hafalanRef, where("santriId", "==", santriId));

  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => mapHafalanDoc(docSnap.id, docSnap.data()));
}

/**
 * Fetch memorization records for multiple santri using chunked `in` queries (max 30 IDs per query).
 * When startDate and endDate are provided, filters server-side by `tanggalSetoran`
 * (backed by composite index: hafalan_santri (santriId ASC, tanggalSetoran DESC)).
 */
export async function getHafalanBySantriIds(
  santriIds: string[],
  startDate?: Date,
  endDate?: Date
): Promise<Record<string, HafalanSantriDoc[]>> {
  if (!santriIds || santriIds.length === 0) return {};

  const uniqueIds = Array.from(new Set(santriIds.filter(Boolean)));
  const results: Record<string, HafalanSantriDoc[]> = {};
  for (const id of uniqueIds) {
    results[id] = [];
  }

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += FIRESTORE_IN_QUERY_LIMIT) {
    chunks.push(uniqueIds.slice(i, i + FIRESTORE_IN_QUERY_LIMIT));
  }

  const hafalanRef = collection(db, "hafalan_santri");
  await Promise.all(
    chunks.map(async (chunk) => {
      const constraints: QueryConstraint[] = [where("santriId", "in", chunk)];
      if (startDate) {
        constraints.push(
          where("tanggalSetoran", ">=", Timestamp.fromDate(startDate))
        );
      }
      if (endDate) {
        constraints.push(
          where("tanggalSetoran", "<=", Timestamp.fromDate(endDate))
        );
      }
      if (startDate || endDate) {
        constraints.push(orderBy("tanggalSetoran", "desc"));
      }

      const q = query(hafalanRef, ...constraints);
      const snapshot = await getDocs(q);
      for (const docSnap of snapshot.docs) {
        const mapped = mapHafalanDoc(docSnap.id, docSnap.data());
        if (results[mapped.santriId]) {
          results[mapped.santriId].push(mapped);
        }
      }
    })
  );

  return results;
}

/**
 * Fetch extra juz target for a specific santri.
 */
export async function getSantriExtraTargetJuz(
  santriId: string
): Promise<number[]> {
  try {
    const docRef = doc(db, "santriExtraTarget", santriId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return (data.juzList as number[]) ?? (data.extraJuz as number[]) ?? [];
    }

    const colRef = collection(db, "santriExtraTarget");
    const q = query(colRef, where("santriId", "==", santriId), limit(1));
    const querySnap = await getDocs(q);
    if (!querySnap.empty) {
      const data = querySnap.docs[0].data();
      return (data.juzList as number[]) ?? (data.extraJuz as number[]) ?? [];
    }
  } catch (err) {
    console.warn("Failed to fetch extra target:", err);
  }
  return [];
}

/**
 * Pre-aggregated memorization summary document stored in `/santri_hafalan_summary/{santriId}`.
 * Maintained automatically by Cloud Function `syncSantriHafalanSummary` on every Ziyadah write.
 */
export interface SantriHafalanSummaryDoc {
  santriId: string;
  juzProgressMap: Record<string, number>;
  juzMemorizedAyatMap: Record<string, number>;
  memorizedSurahRanges: Record<string, string>;
  completedJuzList: number[];
  totalMemorizedAyat: number;
  totalZiyadahRecords: number;
  lastSetoranAt: Date | null;
  updatedAt: Date | null;
}

/**
 * Fetch all pre-aggregated santri hafalan summaries (1 doc per santri, O(N santri)).
 * Used by Dashboard hafalan chart instead of full-scanning `hafalan_santri`.
 */
export async function getAllSantriHafalanSummaries(): Promise<
  SantriHafalanSummaryDoc[]
> {
  const summaryRef = collection(db, "santri_hafalan_summary");
  const snapshot = await getDocs(summaryRef);
  return snapshot.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      santriId: (data.santriId as string) || docSnap.id,
      juzProgressMap: (data.juzProgressMap as Record<string, number>) ?? {},
      juzMemorizedAyatMap:
        (data.juzMemorizedAyatMap as Record<string, number>) ?? {},
      memorizedSurahRanges:
        (data.memorizedSurahRanges as Record<string, string>) ?? {},
      completedJuzList: Array.isArray(data.completedJuzList)
        ? (data.completedJuzList as number[])
        : [],
      totalMemorizedAyat:
        typeof data.totalMemorizedAyat === "number"
          ? data.totalMemorizedAyat
          : 0,
      totalZiyadahRecords:
        typeof data.totalZiyadahRecords === "number"
          ? data.totalZiyadahRecords
          : 0,
      lastSetoranAt: (data.lastSetoranAt as Timestamp)?.toDate?.() ?? null,
      updatedAt: (data.updatedAt as Timestamp)?.toDate?.() ?? null,
    };
  });
}

/**
 * @deprecated Prefer `getAllSantriHafalanSummaries()` for dashboard aggregation
 * to avoid full-collection scans on `hafalan_santri`.
 */
export async function getAllHafalanRecords(): Promise<HafalanSantriDoc[]> {
  const hafalanRef = collection(db, "hafalan_santri");
  const snapshot = await getDocs(hafalanRef);
  return snapshot.docs.map((docSnap) => mapHafalanDoc(docSnap.id, docSnap.data()));
}

/**
 * Realtime subscription to all hafalan records for a specific halaqoh.
 * Uses the `halaqohId` field on each doc (single listener for all members).
 * Returns an unsubscribe function.
 */
export function subscribeHafalanByHalaqohId(
  halaqohId: string,
  onData: (data: HafalanSantriDoc[]) => void,
  onError?: (err: Error) => void
): () => void {
  const hafalanRef = collection(db, "hafalan_santri");
  const q = query(hafalanRef, where("halaqohId", "==", halaqohId));

  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map((docSnap) =>
        mapHafalanDoc(docSnap.id, docSnap.data())
      );
      onData(docs);
    },
    (err) => {
      console.error("Realtime hafalan error:", err);
      onError?.(err);
    }
  );
}

