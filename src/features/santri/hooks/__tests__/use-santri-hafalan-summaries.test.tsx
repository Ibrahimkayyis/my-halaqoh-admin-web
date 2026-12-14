import { describe, it, expect } from "vitest";
import { Timestamp } from "firebase/firestore";
import { buildSantriHafalanProgressMap } from "../use-santri-hafalan-summaries";
import { getJuzMeta } from "@/lib/quran/quran-service";
import type { Santri } from "../../types/santri.types";
import type { TargetHafalan } from "@/features/target-hafalan/types/target-hafalan.types";
import type { SantriHafalanSummaryDoc } from "@/lib/firestore/queries/kehadiran-santri.queries";

function buildSummaryForJuz(
  santriId: string,
  juzNumbers: number[]
): SantriHafalanSummaryDoc {
  const rangesBySurah = new Map<number, string[]>();
  for (const jNum of juzNumbers) {
    const jMeta = getJuzMeta(jNum);
    if (!jMeta) continue;
    for (const seg of jMeta.surahs) {
      const list = rangesBySurah.get(seg.surah_id) ?? [];
      list.push(`${seg.ayat_start}-${seg.ayat_end}`);
      rangesBySurah.set(seg.surah_id, list);
    }
  }
  const memorizedSurahRanges: Record<string, string> = {};
  for (const [sid, list] of rangesBySurah.entries()) {
    memorizedSurahRanges[String(sid)] = list.join(",");
  }

  return {
    santriId,
    juzProgressMap: Object.fromEntries(juzNumbers.map((j) => [String(j), 1])),
    juzMemorizedAyatMap: {},
    memorizedSurahRanges,
    completedJuzList: juzNumbers,
    totalMemorizedAyat: 0,
    totalZiyadahRecords: juzNumbers.length,
    lastSetoranAt: new Date(),
    updatedAt: new Date(),
  };
}

describe("buildSantriHafalanProgressMap", () => {
  const targets: TargetHafalan[] = [
    {
      id: "8_Reguler",
      kelas: "8",
      program: "R",
      tahunAjaran: "2026/2027",
      semesterAktif: 1, // Target: Juz 30, 29, 28 (3 Juz)
    },
  ];

  const santriList: Santri[] = [
    {
      id: "s-exceed",
      nis: "1001",
      nama: "Santri Melampaui Target",
      kelas: "8",
      program: "R",
      isAlumni: false,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    },
    {
      id: "s-progress",
      nis: "1002",
      nama: "Santri Belum Tercapai",
      kelas: "8",
      program: "R",
      isAlumni: false,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    },
    {
      id: "s-alumni",
      nis: "1003",
      nama: "Santri Alumni",
      kelas: "12",
      program: "T",
      isAlumni: true,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    },
  ];

  it("computes exceeded target (5 / 3 Juz), in-progress curriculum only, and alumni total juz", () => {
    const summaries: SantriHafalanSummaryDoc[] = [
      // Achieved all 3 target juz (30, 29, 28) + 2 extra juz (1, 2) -> 5 / 3 Juz
      buildSummaryForJuz("s-exceed", [30, 29, 28, 1, 2]),
      // Only 1 target juz (30) + 1 out-of-order extra juz (1) -> NOT achieved, stays 1 / 3 Juz
      buildSummaryForJuz("s-progress", [30, 1]),
      // Alumni with 4 juz memorized -> hasTarget=false, displayJuzCompleted=4
      buildSummaryForJuz("s-alumni", [30, 29, 28, 27]),
    ];

    const map = buildSantriHafalanProgressMap(santriList, targets, summaries);

    const exceed = map.get("s-exceed")!;
    expect(exceed.hasTarget).toBe(true);
    expect(exceed.isAchieved).toBe(true);
    expect(exceed.hasExceededTarget).toBe(true);
    expect(exceed.formattedDisplayJuzCompleted).toBe("5");
    expect(exceed.formattedTargetJuz).toBe("3");
    expect(exceed.formattedExtraJuzCompleted).toBe("2");
    expect(exceed.formattedProgressPercentage).toBe("100");

    const progress = map.get("s-progress")!;
    expect(progress.hasTarget).toBe(true);
    expect(progress.isAchieved).toBe(false);
    expect(progress.hasExceededTarget).toBe(false);
    expect(progress.formattedDisplayJuzCompleted).toBe("1");
    expect(progress.formattedTargetJuz).toBe("3");

    const alumni = map.get("s-alumni")!;
    expect(alumni.hasTarget).toBe(false);
    expect(alumni.isAchieved).toBe(false);
    expect(alumni.formattedDisplayJuzCompleted).toBe("4");
  });
});
