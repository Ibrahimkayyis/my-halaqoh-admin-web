import { describe, it, expect } from "vitest";
import {
  buildSertifikasiReportData,
  formatJuzList,
  resolveJenjang,
  sortJuzByCurriculum,
} from "../aggregate-sertifikasi-report";
import type { SertifikasiTahfidz } from "../../types/sertifikasi.types";
import type { Halaqoh } from "@/types/models/halaqoh.types";

const makeTs = (date: Date) =>
  ({
    toDate: () => date,
    toMillis: () => date.getTime(),
  }) as any;

const makeHalaqoh = (
  overrides: Partial<Halaqoh> & {
    id: string;
    nama: string;
    program: "R" | "T";
    guruId: string;
    guruNama: string;
  }
): Halaqoh => ({
  kelas: "10",
  santriIds: [],
  jumlahSantri: 0,
  createdAt: new Date(2026, 0, 1),
  updatedAt: new Date(2026, 0, 1),
  ...overrides,
});

const makeSertifikasi = (
  overrides: Partial<SertifikasiTahfidz> & {
    id: string;
    santriId: string;
    santriNama: string;
    halaqohId: string;
    juz: number;
  }
): SertifikasiTahfidz => ({
  nis: "0110001",
  kelas: "8",
  program: "R",
  halaqohNama: "Halaqoh Default",
  guruId: "g-1",
  guruNama: "Ust. Default",
  status: "passed",
  nilai: 95,
  predikat: "Mumtaz (Istimewa)",
  tanggalUjian: makeTs(new Date(2026, 10, 18, 8, 0, 0)),
  completedAt: makeTs(new Date(2026, 10, 19, 8, 0, 0)),
  createdAt: makeTs(new Date(2026, 10, 15, 8, 0, 0)),
  updatedAt: makeTs(new Date(2026, 10, 19, 8, 0, 0)),
  ...overrides,
});

describe("sertifikasi report helpers", () => {
  it("resolves jenjang SMP for kelas 7-9 and SMA for kelas 10-12", () => {
    expect(resolveJenjang("7")).toBe("SMP");
    expect(resolveJenjang("9")).toBe("SMP");
    expect(resolveJenjang("10")).toBe("SMA");
    expect(resolveJenjang("12")).toBe("SMA");
  });

  it("sorts juz numbers by tahfidz curriculum order (30..26 desc, then 1..25 asc) and formats cleanly", () => {
    const sorted = sortJuzByCurriculum([1, 2, 28, 29, 30, 30]);
    expect(sorted).toEqual([30, 29, 28, 1, 2]);
    expect(formatJuzList(sorted)).toBe("Juz 30, 29, 28, 1, 2");
  });
});

describe("buildSertifikasiReportData (per Program & per Jenjang)", () => {
  const halaqohList: Halaqoh[] = [
    makeHalaqoh({
      id: "h-reg-smp",
      nama: "Halaqoh Reguler SMP",
      program: "R",
      guruId: "g-1",
      guruNama: "Ust. Agus",
      kelas: "8",
    }),
    makeHalaqoh({
      id: "h-reg-sma",
      nama: "Halaqoh Reguler SMA",
      program: "R",
      guruId: "g-2",
      guruNama: "Ust. Budi",
      kelas: "11",
    }),
    makeHalaqoh({
      id: "h-tak-sma",
      nama: "Halaqoh Takhassus SMA",
      program: "T",
      guruId: "g-3",
      guruNama: "Ust. Addien",
      kelas: "10",
    }),
  ];

  it("groups by Program -> Jenjang, shows cumulative juz up to endDate sorted by curriculum, and sorts rows by Kelas asc then Nama A-Z", () => {
    const sertifikasiList: SertifikasiTahfidz[] = [
      // Santri A (Kelas 8, Reguler SMP): previously passed 30, 29, 28, 1; passed Juz 2 in Nov 2026
      makeSertifikasi({
        id: "a-30",
        santriId: "san-a",
        santriNama: "Zaki Ahmad",
        kelas: "8",
        halaqohId: "h-reg-smp",
        program: "R",
        juz: 30,
        tanggalUjian: makeTs(new Date(2025, 2, 10)),
      }),
      makeSertifikasi({
        id: "a-29",
        santriId: "san-a",
        santriNama: "Zaki Ahmad",
        kelas: "8",
        halaqohId: "h-reg-smp",
        program: "R",
        juz: 29,
        tanggalUjian: makeTs(new Date(2025, 6, 10)),
      }),
      makeSertifikasi({
        id: "a-28",
        santriId: "san-a",
        santriNama: "Zaki Ahmad",
        kelas: "8",
        halaqohId: "h-reg-smp",
        program: "R",
        juz: 28,
        tanggalUjian: makeTs(new Date(2025, 10, 10)),
      }),
      makeSertifikasi({
        id: "a-1",
        santriId: "san-a",
        santriNama: "Zaki Ahmad",
        kelas: "8",
        halaqohId: "h-reg-smp",
        program: "R",
        juz: 1,
        tanggalUjian: makeTs(new Date(2026, 4, 10)),
      }),
      makeSertifikasi({
        id: "a-2",
        santriId: "san-a",
        santriNama: "Zaki Ahmad",
        kelas: "8",
        halaqohId: "h-reg-smp",
        program: "R",
        juz: 2,
        tanggalUjian: makeTs(new Date(2026, 10, 18)),
      }),
      // Santri B (Kelas 7, Reguler SMP): passed Juz 30 in Nov 2026 -> should appear BEFORE Kelas 8
      makeSertifikasi({
        id: "b-30",
        santriId: "san-b",
        santriNama: "Budi Santoso",
        kelas: "7",
        halaqohId: "h-reg-smp",
        program: "R",
        juz: 30,
        tanggalUjian: makeTs(new Date(2026, 10, 12)),
      }),
      // Pending record -> must be excluded
      makeSertifikasi({
        id: "c-pending",
        santriId: "san-c",
        santriNama: "Candra Pending",
        kelas: "9",
        halaqohId: "h-reg-smp",
        program: "R",
        juz: 30,
        status: "pending",
        tanggalUjian: makeTs(new Date(2026, 10, 15)),
      }),
      // Record without halaqohId (testing data) -> must be excluded
      makeSertifikasi({
        id: "test-nohalaqoh",
        santriId: "san-test",
        santriNama: "Testing Santri",
        kelas: "12",
        halaqohId: "",
        program: "T",
        juz: 5,
        tanggalUjian: makeTs(new Date(2026, 10, 18)),
      }),
      // Takhassus SMA santri passed Juz 26 in Nov 2026 (plus Juz 30 earlier)
      makeSertifikasi({
        id: "t-30",
        santriId: "san-t1",
        santriNama: "Fakhri Yusuf",
        kelas: "10",
        halaqohId: "h-tak-sma",
        program: "T",
        juz: 30,
        tanggalUjian: makeTs(new Date(2026, 2, 1)),
      }),
      makeSertifikasi({
        id: "t-26",
        santriId: "san-t1",
        santriNama: "Fakhri Yusuf",
        kelas: "10",
        halaqohId: "h-tak-sma",
        program: "T",
        juz: 26,
        tanggalUjian: makeTs(new Date(2026, 10, 18)),
      }),
    ];

    const result = buildSertifikasiReportData({
      programFilter: "all",
      jenjangFilter: "all",
      rangeMode: "monthly",
      periodLabel: "Bulanan: November 2026",
      startDate: new Date(2026, 10, 1),
      endDate: new Date(2026, 10, 30),
      sertifikasiList,
      halaqohList,
      now: new Date(2026, 11, 5),
    });

    expect(result.sections).toHaveLength(2);
    expect(result.overallSummary).toEqual({
      totalJenjang: 2, // Reguler SMP + Takhassus SMA (empty jenjang omitted)
      totalSantri: 3,
      totalJuz: 8, // 1 + 5 + 2
    });

    // Section 1: Reguler -> only SMP group (SMA has 0 qualifying santri)
    const reg = result.sections[0];
    expect(reg.program).toBe("R");
    expect(reg.jenjangGroups).toHaveLength(1);
    expect(reg.jenjangGroups[0].jenjang).toBe("SMP");
    expect(reg.jenjangGroups[0].santriRows.map((r) => r.santriNama)).toEqual([
      "Budi Santoso", // Kelas 7 first
      "Zaki Ahmad",   // Kelas 8 second
    ]);
    expect(reg.jenjangGroups[0].santriRows[1]).toMatchObject({
      kelas: "8",
      juzList: [30, 29, 28, 1, 2],
      juzFormatted: "Juz 30, 29, 28, 1, 2",
      totalJuzCount: 5,
    });

    // Section 2: Takhassus -> only SMA group
    const tak = result.sections[1];
    expect(tak.program).toBe("T");
    expect(tak.jenjangGroups).toHaveLength(1);
    expect(tak.jenjangGroups[0].jenjang).toBe("SMA");
    expect(tak.jenjangGroups[0].santriRows[0]).toMatchObject({
      santriNama: "Fakhri Yusuf",
      kelas: "10",
      juzList: [30, 26],
      juzFormatted: "Juz 30, 26",
      totalJuzCount: 2,
    });
  });

  it("filters by jenjangFilter and clamps endDate to today", () => {
    const sertifikasiList: SertifikasiTahfidz[] = [
      makeSertifikasi({
        id: "smp-1",
        santriId: "san-smp",
        santriNama: "Santri SMP",
        kelas: "8",
        halaqohId: "h-reg-smp",
        program: "R",
        juz: 30,
        tanggalUjian: makeTs(new Date(2026, 10, 16, 8, 0, 0)),
      }),
      makeSertifikasi({
        id: "sma-1",
        santriId: "san-sma",
        santriNama: "Santri SMA",
        kelas: "11",
        halaqohId: "h-reg-sma",
        program: "R",
        juz: 29,
        tanggalUjian: makeTs(new Date(2026, 10, 16, 8, 0, 0)),
      }),
    ];

    const result = buildSertifikasiReportData({
      programFilter: "all",
      jenjangFilter: "SMA",
      rangeMode: "custom",
      periodLabel: "Kustom",
      startDate: new Date(2026, 10, 10),
      endDate: new Date(2026, 10, 30),
      sertifikasiList,
      halaqohList,
      now: new Date(2026, 10, 17, 15, 0, 0),
    });

    expect(result.isClampedToToday).toBe(true);
    expect(result.sections).toHaveLength(1);
    expect(result.sections[0].jenjangGroups).toHaveLength(1);
    expect(result.sections[0].jenjangGroups[0].jenjang).toBe("SMA");
    expect(result.sections[0].jenjangGroups[0].santriRows[0].santriNama).toBe(
      "Santri SMA"
    );
  });

  it("returns empty sections when no santri passed certification in the period", () => {
    const result = buildSertifikasiReportData({
      programFilter: "all",
      jenjangFilter: "all",
      rangeMode: "weekly",
      periodLabel: "Pekanan",
      startDate: new Date(2026, 9, 1),
      endDate: new Date(2026, 9, 7),
      sertifikasiList: [],
      halaqohList,
      now: new Date(2026, 11, 5),
    });

    expect(result.sections).toHaveLength(0);
    expect(result.overallSummary).toEqual({
      totalJenjang: 0,
      totalSantri: 0,
      totalJuz: 0,
    });
  });
});
