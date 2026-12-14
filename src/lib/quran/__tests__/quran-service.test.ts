import { describe, it, expect } from "vitest";
import {
  getJuzMeta,
  getTotalAyatInJuz,
  getTotalAyatForJuzList,
  calculateSantriHafalan,
  calculateSantriHafalanFromSummary,
  parseCompactAyatRanges,
  countMemorizedInSubRange,
} from "../quran-service";
import type {
  HafalanSantriDoc,
  SantriHafalanSummaryDoc,
} from "@/lib/firestore/queries/kehadiran-santri.queries";

describe("quran-service", () => {
  it("should return correct Juz metadata and verse counts", () => {
    const juz30 = getJuzMeta(30);
    expect(juz30).toBeDefined();
    expect(juz30?.number).toBe(30);
    expect(juz30?.total_ayat).toBe(564);

    const juz29 = getJuzMeta(29);
    expect(juz29?.total_ayat).toBe(431);

    expect(getTotalAyatInJuz(30)).toBe(564);
    expect(getTotalAyatForJuzList([29, 30])).toBe(431 + 564);
  });

  it("should NOT count 1 surah (An-Naba 1-40) as a completed Juz", () => {
    const record: HafalanSantriDoc = {
      id: "h1",
      santriId: "santri-1",
      juz: 30,
      surah: "An-Naba",
      surahNumber: 78,
      ayatMulai: 1,
      ayatSelesai: 40,
      jenis: "ziyadah",
      nilai: "A",
      nilaiKelancaran: 90,
      nilaiTajwid: 90,
      tanggalSetoran: new Date(),
      createdAt: new Date(),
    };

    // Target is 7 Juz (e.g. [24, 25, 26, 27, 28, 29, 30])
    const target7Juz = [24, 25, 26, 27, 28, 29, 30];
    const totalTargetAyat = getTotalAyatForJuzList(target7Juz);

    const result = calculateSantriHafalan("santri-1", [record], target7Juz);

    // Juz 30 has 564 verses, only 40 are done -> completedJuzCount must be 0!
    expect(result.completedJuzCount).toBe(0);
    expect(result.completedJuzList).toEqual([]);
    expect(result.totalMemorizedAyat).toBe(40);
    expect(result.memorizedAyatInTarget).toBe(40);
    expect(result.totalAyatInTarget).toBe(totalTargetAyat);

    // Progress percentage is 40 / totalTargetAyat * 100 (around 1%)
    const expectedPercentage = Math.round((40 / totalTargetAyat) * 100);
    expect(result.progressPercentage).toBe(expectedPercentage);

    const juz30Progress = result.juzProgressMap.get(30);
    expect(juz30Progress?.memorizedAyat).toBe(40);
    expect(juz30Progress?.isComplete).toBe(false);
  });

  it("should correctly mark Juz as complete when all verses in that Juz are memorized", () => {
    const juz30 = getJuzMeta(30)!;
    const fullJuz30Records: HafalanSantriDoc[] = juz30.surahs.map((seg, idx) => ({
      id: `h-j30-${idx}`,
      santriId: "santri-1",
      juz: 30,
      surah: `Surah-${seg.surah_id}`,
      surahNumber: seg.surah_id,
      ayatMulai: seg.ayat_start,
      ayatSelesai: seg.ayat_end,
      jenis: "ziyadah",
      nilai: "A",
      nilaiKelancaran: 95,
      nilaiTajwid: 95,
      tanggalSetoran: new Date(),
      createdAt: new Date(),
    }));

    const result = calculateSantriHafalan("santri-1", fullJuz30Records, [30]);

    expect(result.completedJuzCount).toBe(1);
    expect(result.completedJuzList).toEqual([30]);
    expect(result.totalMemorizedAyat).toBe(564);
    expect(result.memorizedAyatInTarget).toBe(564);
    expect(result.progressPercentage).toBe(100);

    const juz30Progress = result.juzProgressMap.get(30);
    expect(juz30Progress?.isComplete).toBe(true);
    expect(juz30Progress?.percentage).toBe(100);
  });

  it("should deduplicate overlapping verses within the same surah", () => {
    const overlappingRecords: HafalanSantriDoc[] = [
      {
        id: "h1",
        santriId: "santri-1",
        juz: 30,
        surah: "An-Naba",
        surahNumber: 78,
        ayatMulai: 1,
        ayatSelesai: 20,
        jenis: "ziyadah",
        nilai: "A",
        nilaiKelancaran: 85,
        nilaiTajwid: 85,
        tanggalSetoran: new Date(),
        createdAt: new Date(),
      },
      {
        id: "h2",
        santriId: "santri-1",
        juz: 30,
        surah: "An-Naba",
        surahNumber: 78,
        ayatMulai: 15,
        ayatSelesai: 40,
        jenis: "ziyadah",
        nilai: "A",
        nilaiKelancaran: 85,
        nilaiTajwid: 85,
        tanggalSetoran: new Date(),
        createdAt: new Date(),
      },
    ];

    const result = calculateSantriHafalan("santri-1", overlappingRecords, [30]);

    // 1..20 and 15..40 covers 1..40 -> exactly 40 unique verses, NOT 46
    expect(result.totalMemorizedAyat).toBe(40);
  });

  it("should ignore Muraja'ah records for progress calculation", () => {
    const records: HafalanSantriDoc[] = [
      {
        id: "h1",
        santriId: "santri-1",
        juz: 30,
        surah: "An-Naba",
        surahNumber: 78,
        ayatMulai: 1,
        ayatSelesai: 40,
        jenis: "murajaah", // Should be ignored
        nilai: "A",
        nilaiKelancaran: 85,
        nilaiTajwid: 85,
        tanggalSetoran: new Date(),
        createdAt: new Date(),
      },
    ];

    const result = calculateSantriHafalan("santri-1", records, [30]);

    expect(result.totalMemorizedAyat).toBe(0);
    expect(result.completedJuzCount).toBe(0);
    expect(result.progressPercentage).toBe(0);
  });

  it("should track memorizedAyats Set per surah segment and count sub-ranges accurately", () => {
    const outOfOrderRecord: HafalanSantriDoc = {
      id: "h-baqarah-uas",
      santriId: "santri-1",
      juz: 2,
      surah: "Al-Baqarah",
      surahNumber: 2,
      ayatMulai: 203,
      ayatSelesai: 252,
      jenis: "ziyadah",
      nilai: "A",
      nilaiKelancaran: 90,
      nilaiTajwid: 90,
      tanggalSetoran: new Date(),
      createdAt: new Date(),
    };

    const result = calculateSantriHafalan("santri-1", [outOfOrderRecord], [2]);
    const juz2 = result.juzProgressMap.get(2)!;
    const spBaqarah = juz2.surahProgressList.find((s) => s.surahId === 2)!;

    expect(spBaqarah.memorizedAyat).toBe(50);
    expect(spBaqarah.memorizedAyats.size).toBe(50);
    // UTS sub-range (142..202) should be 0, UAS sub-range (203..252) should be 50
    expect(countMemorizedInSubRange(spBaqarah, 142, 202)).toBe(0);
    expect(countMemorizedInSubRange(spBaqarah, 203, 252)).toBe(50);
  });

  it("should parse compact ayat range specs including disjoint intervals and single verses", () => {
    expect(parseCompactAyatRanges("1-42")).toEqual([{ start: 1, end: 42 }]);
    expect(parseCompactAyatRanges("1-10, 15, 282-286")).toEqual([
      { start: 1, end: 10 },
      { start: 15, end: 15 },
      { start: 282, end: 286 },
    ]);
    expect(parseCompactAyatRanges("")).toEqual([]);
  });

  it("calculateSantriHafalanFromSummary should match calculateSantriHafalan with 0 mismatch including Reguler sub-ranges", () => {
    const summary: SantriHafalanSummaryDoc = {
      santriId: "santri-live-sample",
      juzProgressMap: { "3": 14 / 126, "30": 1 },
      juzMemorizedAyatMap: { "3": 14, "30": 564 },
      memorizedSurahRanges: {
        // Partial Juz 3 (Al-Baqarah 282-286 & Ali Imran 1-9) + Reguler sub-range Ash-Shaff 1-5
        "2": "282-286",
        "3": "1-9",
        "61": "1-5",
      },
      completedJuzList: [],
      totalMemorizedAyat: 19,
      totalZiyadahRecords: 3,
      lastSetoranAt: new Date(),
      updatedAt: new Date(),
    };

    const rawRecords: HafalanSantriDoc[] = [
      {
        id: "r1",
        santriId: "santri-live-sample",
        juz: 3,
        surah: "Al-Baqarah",
        surahNumber: 2,
        ayatMulai: 282,
        ayatSelesai: 286,
        jenis: "ziyadah",
        nilai: "A",
        nilaiKelancaran: 90,
        nilaiTajwid: 90,
        tanggalSetoran: new Date(),
        createdAt: new Date(),
      },
      {
        id: "r2",
        santriId: "santri-live-sample",
        juz: 3,
        surah: "Ali Imran",
        surahNumber: 3,
        ayatMulai: 1,
        ayatSelesai: 9,
        jenis: "ziyadah",
        nilai: "A",
        nilaiKelancaran: 90,
        nilaiTajwid: 90,
        tanggalSetoran: new Date(),
        createdAt: new Date(),
      },
      {
        id: "r3",
        santriId: "santri-live-sample",
        juz: 28,
        surah: "Ash-Shaff",
        surahNumber: 61,
        ayatMulai: 1,
        ayatSelesai: 5,
        jenis: "ziyadah",
        nilai: "A",
        nilaiKelancaran: 90,
        nilaiTajwid: 90,
        tanggalSetoran: new Date(),
        createdAt: new Date(),
      },
    ];

    const fromRaw = calculateSantriHafalan("santri-live-sample", rawRecords, [3, 28]);
    const fromSummary = calculateSantriHafalanFromSummary(
      "santri-live-sample",
      summary,
      [3, 28]
    );

    expect(fromSummary.totalMemorizedAyat).toBe(fromRaw.totalMemorizedAyat);
    expect(fromSummary.completedJuzList).toEqual(fromRaw.completedJuzList);
    expect(fromSummary.juzProgressMap.get(3)?.memorizedAyat).toBe(14);
    const spAshShaff = fromSummary.juzProgressMap
      .get(28)!
      .surahProgressList.find((s) => s.surahId === 61)!;
    expect(countMemorizedInSubRange(spAshShaff, 1, 5)).toBe(5);
    expect(countMemorizedInSubRange(spAshShaff, 6, 14)).toBe(0);
  });
});
