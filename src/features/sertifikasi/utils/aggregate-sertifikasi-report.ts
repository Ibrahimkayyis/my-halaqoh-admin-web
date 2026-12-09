import { clampEndDateToToday } from "@/lib/utils/schedule-helper";
import {
  deduplicatePassedSertifikasi,
  getTimestampMillis,
} from "./sertifikasi-helper";
import type { Halaqoh } from "@/types/models/halaqoh.types";
import type {
  SertifikasiJenjang,
  SertifikasiJenjangFilter,
  SertifikasiProgramFilter,
  SertifikasiProgramReportSection,
  SertifikasiReportData,
  SertifikasiReportJenjangGroup,
  SertifikasiReportRangeMode,
  SertifikasiReportSantriRow,
  SertifikasiTahfidz,
} from "../types/sertifikasi.types";

export interface BuildSertifikasiReportInput {
  programFilter: SertifikasiProgramFilter;
  jenjangFilter: SertifikasiJenjangFilter;
  rangeMode: SertifikasiReportRangeMode;
  periodLabel: string;
  startDate: Date;
  endDate: Date;
  sertifikasiList: SertifikasiTahfidz[];
  halaqohList: Halaqoh[];
  now?: Date;
}

/**
 * Resolve the primary reference timestamp (ms) for a passed certification:
 * tanggalUjian -> completedAt -> createdAt.
 */
export function getSertifikasiReferenceMillis(item: SertifikasiTahfidz): number {
  return (
    getTimestampMillis(item.tanggalUjian) ||
    getTimestampMillis(item.completedAt) ||
    getTimestampMillis(item.createdAt)
  );
}

/**
 * Resolve Jenjang ("SMP" or "SMA") from kelas string ("7".."12").
 */
export function resolveJenjang(kelas: string): SertifikasiJenjang {
  const num = parseInt(String(kelas || "").trim(), 10);
  if (!isNaN(num) && num >= 10) {
    return "SMA";
  }
  return "SMP";
}

/**
 * Sort juz numbers following pesantren tahfidz curriculum order:
 * Late juz descending first (30, 29, 28, 27, 26), followed by early juz ascending (1, 2, 3, ..., 25).
 * Example: [1, 2, 28, 29, 30] -> [30, 29, 28, 1, 2].
 */
export function sortJuzByCurriculum(juzNumbers: number[]): number[] {
  const unique = Array.from(new Set(juzNumbers));
  const late = unique.filter((j) => j >= 26).sort((a, b) => b - a);
  const early = unique.filter((j) => j < 26).sort((a, b) => a - b);
  return [...late, ...early];
}

/**
 * Format sorted juz numbers into compact institutional string:
 * e.g. [30, 29, 28, 1, 2] -> "Juz 30, 29, 28, 1, 2".
 */
export function formatJuzList(juzNumbers: number[]): string {
  if (juzNumbers.length === 0) return "-";
  return `Juz ${juzNumbers.join(", ")}`;
}

function getKelasSortOrder(kelas: string): number {
  const num = parseInt(String(kelas || "").trim(), 10);
  return isNaN(num) ? 99 : num;
}

/**
 * Pure aggregator for the Sertifikasi Tahfidz PDF Report (Per Program & Per Jenjang).
 *
 * Rules applied:
 * - Only includes santri who have at least 1 passed certification (`status === "passed"`)
 *   with an active `halaqohId` within [startDate, effectiveEndDate] (ref date: tanggalUjian ?? completedAt ?? createdAt).
 * - Excludes records without a halaqoh (`!halaqohId`).
 * - Clamps `endDate` to today (`now`) so future dates are excluded.
 * - For each qualifying santri, displays their cumulative deduplicated passed juz up to `effectiveEndDate`,
 *   sorted by tahfidz curriculum order (30, 29, 28, 27, 26, 1, 2, ...).
 * - Separates Program Reguler ("R") and Program Takhassus ("T"), then groups by Jenjang ("SMP" & "SMA").
 * - Within each Jenjang table, sorts santri by Kelas ascending (7->8->9 / 10->11->12), then Nama A–Z.
 * - Omits any Jenjang or Program section with 0 qualifying santri.
 */
export function buildSertifikasiReportData(
  input: BuildSertifikasiReportInput
): SertifikasiReportData {
  const {
    programFilter,
    jenjangFilter,
    rangeMode,
    periodLabel,
    startDate,
    endDate,
    sertifikasiList,
    halaqohList,
    now = new Date(),
  } = input;

  const startBoundary = new Date(
    startDate.getFullYear(),
    startDate.getMonth(),
    startDate.getDate(),
    0,
    0,
    0,
    0
  );

  const { effectiveEndDate, isClampedToToday, isFutureRange } =
    clampEndDateToToday(startBoundary, endDate, now);

  if (isFutureRange) {
    return {
      programFilter,
      jenjangFilter,
      rangeMode,
      periodLabel,
      startDate: startBoundary,
      effectiveEndDate,
      isClampedToToday,
      sections: [],
      overallSummary: {
        totalJenjang: 0,
        totalSantri: 0,
        totalJuz: 0,
      },
      generatedAt: now,
    };
  }

  const startMs = startBoundary.getTime();
  const endMs = effectiveEndDate.getTime();

  // Authoritative halaqoh map
  const halaqohById = new Map<string, Halaqoh>();
  for (const h of halaqohList) {
    halaqohById.set(h.id, h);
  }

  // 1. Collect all passed certifications up to effectiveEndDate per santriId (for cumulative juz list)
  const cumulativePassedBySantri = new Map<string, SertifikasiTahfidz[]>();

  // 2. Identify santri who passed at least 1 certification with active halaqoh within [startMs, endMs]
  const qualifyingSantriMeta = new Map<
    string,
    {
      santriId: string;
      santriNama: string;
      kelas: string;
      program: "R" | "T";
      jenjang: SertifikasiJenjang;
      latestRefMs: number;
    }
  >();

  for (const item of sertifikasiList) {
    if (item.status !== "passed" || !item.santriId) continue;

    const refMs = getSertifikasiReferenceMillis(item);
    if (!refMs || refMs > endMs) continue;

    // Accumulate all passed records up to effectiveEndDate for this santri
    const cumArr = cumulativePassedBySantri.get(item.santriId);
    if (cumArr) {
      cumArr.push(item);
    } else {
      cumulativePassedBySantri.set(item.santriId, [item]);
    }

    // Check if this record qualifies the santri for the selected period
    if (refMs < startMs) continue;

    const halaqohId = (item.halaqohId || "").trim();
    if (!halaqohId) continue; // Exclude santri without halaqoh (testing data)

    const halaqohMeta = halaqohById.get(halaqohId);
    const resolvedProgram: "R" | "T" =
      halaqohMeta?.program ?? (item.program === "T" ? "T" : "R");
    const resolvedKelas = (item.kelas || halaqohMeta?.kelas || "").trim() || "-";
    const resolvedJenjang = resolveJenjang(resolvedKelas);

    if (programFilter !== "all" && resolvedProgram !== programFilter) {
      continue;
    }
    if (jenjangFilter !== "all" && resolvedJenjang !== jenjangFilter) {
      continue;
    }

    const existing = qualifyingSantriMeta.get(item.santriId);
    if (!existing || refMs >= existing.latestRefMs) {
      qualifyingSantriMeta.set(item.santriId, {
        santriId: item.santriId,
        santriNama: item.santriNama || "-",
        kelas: resolvedKelas,
        program: resolvedProgram,
        jenjang: resolvedJenjang,
        latestRefMs: refMs,
      });
    }
  }

  // Group qualifying santri by Program -> Jenjang
  const bucket: Record<
    "R" | "T",
    Record<SertifikasiJenjang, SertifikasiReportSantriRow[]>
  > = {
    R: { SMP: [], SMA: [] },
    T: { SMP: [], SMA: [] },
  };

  for (const meta of qualifyingSantriMeta.values()) {
    const allPassed = cumulativePassedBySantri.get(meta.santriId) ?? [];
    const deduped = deduplicatePassedSertifikasi(allPassed);
    if (deduped.length === 0) continue;

    const sortedJuz = sortJuzByCurriculum(deduped.map((d) => d.juz));

    bucket[meta.program][meta.jenjang].push({
      santriId: meta.santriId,
      santriNama: meta.santriNama,
      kelas: meta.kelas,
      juzList: sortedJuz,
      juzFormatted: formatJuzList(sortedJuz),
      totalJuzCount: sortedJuz.length,
    });
  }

  const targetPrograms: ("R" | "T")[] =
    programFilter === "all" ? ["R", "T"] : [programFilter];
  const targetJenjangs: SertifikasiJenjang[] =
    jenjangFilter === "all" ? ["SMP", "SMA"] : [jenjangFilter];

  const sections: SertifikasiProgramReportSection[] = [];

  for (const prog of targetPrograms) {
    const jenjangGroups: SertifikasiReportJenjangGroup[] = [];

    for (const jenjang of targetJenjangs) {
      const rows = bucket[prog][jenjang];
      if (rows.length === 0) continue;

      // Sort by Kelas ascending (7->8->9 / 10->11->12), then Nama A–Z
      rows.sort(
        (a, b) =>
          getKelasSortOrder(a.kelas) - getKelasSortOrder(b.kelas) ||
          a.santriNama.localeCompare(b.santriNama)
      );

      const totalJuz = rows.reduce((sum, r) => sum + r.totalJuzCount, 0);

      jenjangGroups.push({
        jenjang,
        jenjangLabel:
          jenjang === "SMP"
            ? "Jenjang SMP (Kelas 7–9)"
            : "Jenjang SMA (Kelas 10–12)",
        program: prog,
        santriRows: rows,
        totalSantri: rows.length,
        totalJuz,
      });
    }

    if (jenjangGroups.length === 0) continue;

    const totalSantri = jenjangGroups.reduce(
      (sum, g) => sum + g.totalSantri,
      0
    );
    const totalJuz = jenjangGroups.reduce((sum, g) => sum + g.totalJuz, 0);

    sections.push({
      program: prog,
      programLabel: prog === "T" ? "Program Takhassus" : "Program Reguler",
      jenjangGroups,
      totalJenjang: jenjangGroups.length,
      totalSantri,
      totalJuz,
    });
  }

  const overallSummary = {
    totalJenjang: sections.reduce((sum, s) => sum + s.totalJenjang, 0),
    totalSantri: sections.reduce((sum, s) => sum + s.totalSantri, 0),
    totalJuz: sections.reduce((sum, s) => sum + s.totalJuz, 0),
  };

  return {
    programFilter,
    jenjangFilter,
    rangeMode,
    periodLabel,
    startDate: startBoundary,
    effectiveEndDate,
    isClampedToToday,
    sections,
    overallSummary,
    generatedAt: now,
  };
}
