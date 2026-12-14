import rawQuranData from "./data/quran.json";
import type {
  QuranMetadata,
  JuzMeta,
  SurahMeta,
  SurahProgressResult,
  JuzProgressResult,
  SantriHafalanCalculation,
} from "./types";
import type {
  HafalanSantriDoc,
  SantriHafalanSummaryDoc,
} from "@/lib/firestore/queries/kehadiran-santri.queries";

const quranData = rawQuranData as unknown as QuranMetadata;

const juzByNumberMap = new Map<number, JuzMeta>();
for (const j of quranData.juz) {
  juzByNumberMap.set(j.number, j);
}

const surahByIdMap = new Map<number, SurahMeta>();
for (const s of quranData.surahs) {
  surahByIdMap.set(s.id, s);
}

/**
 * Returns metadata for a specific Juz (1-30).
 */
export function getJuzMeta(juzNumber: number): JuzMeta | undefined {
  return juzByNumberMap.get(juzNumber);
}

/**
 * Returns total ayat in a specific Juz.
 */
export function getTotalAyatInJuz(juzNumber: number): number {
  return juzByNumberMap.get(juzNumber)?.total_ayat ?? 0;
}

/**
 * Returns total ayat for an array of Juz numbers.
 */
export function getTotalAyatForJuzList(juzNumbers: number[]): number {
  return juzNumbers.reduce((sum, n) => sum + getTotalAyatInJuz(n), 0);
}

/**
 * Returns metadata for a specific Surah (1-114).
 */
export function getSurahById(surahId: number): SurahMeta | undefined {
  return surahByIdMap.get(surahId);
}

/**
 * Returns the full ayat range (1..ayat_count) for a specific surah.
 */
export function getFullSurahRange(surahId: number): {
  surahId: number;
  ayatStart: number;
  ayatEnd: number;
} {
  const surah = surahByIdMap.get(surahId);
  return {
    surahId,
    ayatStart: 1,
    ayatEnd: surah?.ayat_count ?? 286,
  };
}

/**
 * Returns all surah segments (ayat ranges) covering a complete juz.
 */
export function getFullJuzRanges(
  juzNumber: number
): Array<{ surahId: number; ayatStart: number; ayatEnd: number }> {
  const juz = juzByNumberMap.get(juzNumber);
  if (!juz) return [];
  return juz.surahs.map((seg) => ({
    surahId: seg.surah_id,
    ayatStart: seg.ayat_start,
    ayatEnd: seg.ayat_end,
  }));
}

/**
 * Counts exact memorized ayat within [rangeStart, rangeEnd] using `memorizedAyats` Set.
 * Mirrors Mobile's `SurahProgress.countMemorizedInSubRange`.
 */
export function countMemorizedInSubRange(
  sp: SurahProgressResult,
  rangeStart: number,
  rangeEnd: number
): number {
  if (sp.memorizedAyat <= 0 || rangeStart > rangeEnd) return 0;
  if (sp.memorizedAyats.size > 0) {
    let count = 0;
    for (const ayat of sp.memorizedAyats) {
      if (ayat >= rangeStart && ayat <= rangeEnd) {
        count++;
      }
    }
    return count;
  }
  // Fallback sequential estimate only if memorizedAyats wasn't populated
  const memorizedLimit = sp.segmentStart + sp.memorizedAyat - 1;
  const actualStart = Math.max(rangeStart, sp.segmentStart);
  const actualEnd = Math.min(rangeEnd, memorizedLimit);
  return actualStart <= actualEnd ? actualEnd - actualStart + 1 : 0;
}

/**
 * Parses a compact ayat range string (e.g. `"1-42"`, `"1-141,282-286"`, `"5"`)
 * into normalized `{ start, end }` intervals.
 */
export function parseCompactAyatRanges(
  rangeSpec: string
): Array<{ start: number; end: number }> {
  if (!rangeSpec || typeof rangeSpec !== "string") return [];
  const parsed: Array<{ start: number; end: number }> = [];

  for (const rawPart of rangeSpec.split(",")) {
    const part = rawPart.trim();
    if (!part) continue;
    const dashIdx = part.indexOf("-");
    if (dashIdx === -1) {
      const single = Number.parseInt(part, 10);
      if (Number.isFinite(single) && single > 0) {
        parsed.push({ start: single, end: single });
      }
    } else {
      const a = Number.parseInt(part.slice(0, dashIdx).trim(), 10);
      const b = Number.parseInt(part.slice(dashIdx + 1).trim(), 10);
      if (Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0) {
        parsed.push({ start: Math.min(a, b), end: Math.max(a, b) });
      }
    }
  }

  return parsed;
}

/**
 * Shared core calculation engine from a surahId -> ayat intervals map.
 * Used by both raw `hafalan_santri` records and pre-aggregated `santri_hafalan_summary` docs
 * to guarantee 100% identical (0-mismatch) progress calculations.
 */
function buildSantriHafalanCalculation(
  santriId: string,
  rangesBySurah: Map<number, Array<{ start: number; end: number }>>,
  targetJuzList: number[] = []
): SantriHafalanCalculation {
  // Evaluate each Juz (1-30)
  const completedJuzList: number[] = [];
  const juzProgressMap = new Map<number, JuzProgressResult>();
  let totalMemorizedAyat = 0;

  for (const j of quranData.juz) {
    const surahProgressList: SurahProgressResult[] = [];
    let juzMemorized = 0;

    for (const seg of j.surahs) {
      const surahMeta = surahByIdMap.get(seg.surah_id);
      const surahSegInJuz =
        surahMeta?.juz_mappings.find((m) => m.juz === j.number) ?? {
          juz: j.number,
          ayat_start: seg.ayat_start,
          ayat_end: seg.ayat_end,
        };

      const ranges = rangesBySurah.get(seg.surah_id) ?? [];
      const memorizedAyatSet = new Set<number>();

      for (const r of ranges) {
        if (r.end < surahSegInJuz.ayat_start || r.start > surahSegInJuz.ayat_end) {
          continue;
        }
        const s = Math.max(r.start, surahSegInJuz.ayat_start);
        const e = Math.min(r.end, surahSegInJuz.ayat_end);
        for (let a = s; a <= e; a++) {
          memorizedAyatSet.add(a);
        }
      }

      juzMemorized += memorizedAyatSet.size;
      surahProgressList.push({
        surahId: seg.surah_id,
        surahName: surahMeta?.name ?? "",
        totalAyat: surahSegInJuz.ayat_end - surahSegInJuz.ayat_start + 1,
        memorizedAyat: memorizedAyatSet.size,
        memorizedAyats: memorizedAyatSet,
        segmentStart: surahSegInJuz.ayat_start,
        segmentEnd: surahSegInJuz.ayat_end,
      });
    }

    const isComplete = j.total_ayat > 0 && juzMemorized >= j.total_ayat;
    if (isComplete) {
      completedJuzList.push(j.number);
    }

    totalMemorizedAyat += juzMemorized;
    const rawPercentage =
      j.total_ayat > 0 ? Math.min(100, (juzMemorized / j.total_ayat) * 100) : 0;

    juzProgressMap.set(j.number, {
      juzNumber: j.number,
      totalAyat: j.total_ayat,
      memorizedAyat: juzMemorized,
      percentage: Math.round(rawPercentage),
      rawPercentage,
      isComplete,
      surahProgressList,
    });
  }

  // Calculate progress percentage towards target juz (legacy summary fallback)
  let memorizedAyatInTarget = 0;
  let totalAyatInTarget = 0;

  if (targetJuzList.length > 0) {
    for (const jNum of targetJuzList) {
      const jMeta = juzByNumberMap.get(jNum);
      const jProg = juzProgressMap.get(jNum);
      if (jMeta) {
        totalAyatInTarget += jMeta.total_ayat;
        memorizedAyatInTarget += jProg?.memorizedAyat ?? 0;
      }
    }
  }

  let progressPercentage = 0;
  if (totalAyatInTarget > 0) {
    progressPercentage = Math.min(
      100,
      Math.round((memorizedAyatInTarget / totalAyatInTarget) * 100)
    );
  } else if (targetJuzList.length > 0) {
    progressPercentage = Math.min(
      100,
      Math.round((completedJuzList.length / targetJuzList.length) * 100)
    );
  }

  return {
    santriId,
    completedJuzList,
    completedJuzCount: completedJuzList.length,
    totalMemorizedAyat,
    memorizedAyatInTarget,
    totalAyatInTarget,
    progressPercentage,
    juzProgressMap,
  };
}

/**
 * Calculates complete and precise hafalan progress for a santri from raw `hafalan_santri` records.
 */
export function calculateSantriHafalan(
  santriId: string,
  records: HafalanSantriDoc[],
  targetJuzList: number[] = []
): SantriHafalanCalculation {
  const ziyadahRecords = records.filter(
    (r) => r.santriId === santriId && String(r.jenis || "").toLowerCase() === "ziyadah"
  );

  const rangesBySurah = new Map<number, Array<{ start: number; end: number }>>();
  for (const r of ziyadahRecords) {
    const sid = r.surahNumber;
    if (!sid || sid < 1 || sid > 114) continue;
    const start = Math.min(r.ayatMulai, r.ayatSelesai);
    const end = Math.max(r.ayatMulai, r.ayatSelesai);
    if (start <= 0 || end <= 0) continue;

    const existing = rangesBySurah.get(sid) ?? [];
    existing.push({ start, end });
    rangesBySurah.set(sid, existing);
  }

  return buildSantriHafalanCalculation(santriId, rangesBySurah, targetJuzList);
}

/**
 * Reconstructs exact `SantriHafalanCalculation` from a pre-aggregated
 * `/santri_hafalan_summary/{santriId}` document (`memorizedSurahRanges`).
 * Guarantees 0-mismatch parity for both full-juz Takhassus and sub-range Reguler targets.
 */
export function calculateSantriHafalanFromSummary(
  santriId: string,
  summary: SantriHafalanSummaryDoc | null | undefined,
  targetJuzList: number[] = []
): SantriHafalanCalculation {
  const rangesBySurah = new Map<number, Array<{ start: number; end: number }>>();

  if (summary?.memorizedSurahRanges) {
    for (const [surahKey, rangeSpec] of Object.entries(
      summary.memorizedSurahRanges
    )) {
      const sid = Number.parseInt(surahKey, 10);
      if (!Number.isFinite(sid) || sid < 1 || sid > 114) continue;
      const intervals = parseCompactAyatRanges(rangeSpec);
      if (intervals.length > 0) {
        rangesBySurah.set(sid, intervals);
      }
    }
  }

  return buildSantriHafalanCalculation(santriId, rangesBySurah, targetJuzList);
}
