import { describe, it, expect } from "vitest";
import { buildKehadiranGuruReportData } from "../aggregate-guru-report";
import type { Guru } from "@/features/guru/types/guru.types";
import type { Halaqoh } from "@/types/models/halaqoh.types";
import type { AbsensiRecord } from "../../types/kehadiran-guru.types";

const makeGuru = (overrides: Partial<Guru> & { id: string; nip: string; nama: string; program: "R" | "T" }): Guru => ({
  phone: null,
  email: null,
  profilePicture: null,
  authUid: null,
  isBadal: false,
  createdAt: null as any,
  updatedAt: null as any,
  ...overrides,
});

const makeHalaqoh = (
  overrides: Partial<Halaqoh> & { id: string; nama: string; program: "R" | "T"; guruId: string; guruNama: string }
): Halaqoh => ({
  kelas: "7",
  santriIds: [],
  jumlahSantri: 0,
  createdAt: new Date(2026, 0, 1),
  updatedAt: new Date(2026, 0, 1),
  ...overrides,
});

describe("buildKehadiranGuruReportData", () => {
  const guruList: Guru[] = [
    makeGuru({ id: "g-reg-1", nip: "554202601001", nama: "Ust. Ahmad", program: "R" }),
    makeGuru({ id: "g-reg-nohalaqoh", nip: "554202601002", nama: "Ust. Tanpa Halaqoh", program: "R" }),
    makeGuru({ id: "g-badal-1", nip: "554202601011B", nama: "Ust. Badal", program: "R", isBadal: true }),
    makeGuru({ id: "g-tak-1", nip: "554202602001", nama: "Ust. Zaid", program: "T" }),
  ];

  const halaqohList: Halaqoh[] = [
    makeHalaqoh({ id: "h-reg-1", nama: "Halaqoh Abu Bakar", program: "R", guruId: "g-reg-1", guruNama: "Ust. Ahmad" }),
    makeHalaqoh({ id: "h-tak-1", nama: "Halaqoh Umar", program: "T", guruId: "g-tak-1", guruNama: "Ust. Zaid", kelas: "8" }),
  ];

  it("excludes teachers without halaqoh and badal-only accounts, and separates Reguler & Takhassus", () => {
    // Mon 23 Nov 2026 (Reguler: shubuh & maghrib; Takhassus: 5 sessions)
    const mon = new Date(2026, 10, 23, 0, 0, 0, 0);
    const now = new Date(2026, 10, 23, 21, 0, 0, 0);

    const absensiRecords: AbsensiRecord[] = [
      {
        id: "abs-1",
        halaqohId: "h-reg-1",
        guruId: "g-reg-1",
        tanggal: new Date(2026, 10, 23, 4, 45, 0, 0), // 04:45 local time (early morning Shubuh)
        sesi: "shubuh",
        createdAt: new Date(2026, 10, 23, 5, 0, 0, 0),
        isBadal: false,
      },
      {
        id: "abs-2",
        halaqohId: "h-reg-1",
        guruId: "g-reg-1",
        tanggal: new Date(2026, 10, 23, 18, 0, 0, 0),
        sesi: "maghrib",
        createdAt: new Date(2026, 10, 23, 18, 10, 0, 0),
        isBadal: true,
        badalGuruId: "g-badal-1",
        badalGuruNama: "Ust. Badal",
      },
      {
        id: "abs-3",
        halaqohId: "h-tak-1",
        guruId: "g-tak-1",
        tanggal: new Date(2026, 10, 23, 5, 0, 0, 0),
        sesi: "shubuh",
        createdAt: new Date(2026, 10, 23, 5, 10, 0, 0),
        isBadal: false,
      },
    ];

    const result = buildKehadiranGuruReportData({
      programFilter: "all",
      rangeMode: "custom",
      periodLabel: "Kustom",
      startDate: mon,
      endDate: mon,
      guruList,
      halaqohList,
      absensiRecords,
      now,
    });

    expect(result.totalTeachers).toBe(2);
    expect(result.sections).toHaveLength(2);

    const reg = result.sections[0];
    expect(reg.program).toBe("R");
    expect(reg.recapRows).toHaveLength(1);
    expect(reg.recapRows[0].guruNip).toBe("554202601001");
    expect(reg.recapRows[0].maxSessions).toBe(2);
    expect(reg.recapRows[0].activeCount).toBe(1);
    expect(reg.recapRows[0].badalCount).toBe(1); // Badal NOT counted as active
    expect(reg.recapRows[0].inactiveCount).toBe(0);
    expect(reg.recapRows[0].activePercentage).toBe(50);

    const regDay = reg.dailyBlocks[0];
    expect(regDay.dateShort).toBe("23/11/26 (Sen)");
    expect(regDay.scheduledSessions).toEqual(["shubuh", "maghrib"]);
    expect(regDay.rows[0].sessions.shubuh?.status).toBe("active");
    expect(regDay.rows[0].sessions.maghrib?.status).toBe("badal");
    expect(regDay.rows[0].sessions.maghrib?.badalGuruNama).toBe("Ust. Badal");

    const tak = result.sections[1];
    expect(tak.program).toBe("T");
    expect(tak.dailyBlocks[0].scheduledSessions).toEqual([
      "shubuh",
      "dhuha",
      "siang",
      "ashar",
      "maghrib",
    ]);
    expect(tak.recapRows[0].maxSessions).toBe(5);
    expect(tak.recapRows[0].activeCount).toBe(1);
    expect(tak.recapRows[0].inactiveCount).toBe(4);
  });

  it("clamps endDate to today so future days in an ongoing month are not counted", () => {
    // Request full Nov 2026, while `now` is 3 Nov 2026
    const start = new Date(2026, 10, 1, 0, 0, 0, 0);
    const end = new Date(2026, 10, 30, 23, 59, 59, 999);
    const now = new Date(2026, 10, 3, 14, 0, 0, 0);

    const result = buildKehadiranGuruReportData({
      programFilter: "R",
      rangeMode: "monthly",
      periodLabel: "Bulanan: November 2026",
      startDate: start,
      endDate: end,
      guruList,
      halaqohList,
      absensiRecords: [],
      now,
    });

    expect(result.isClampedToToday).toBe(true);
    expect(result.totalDays).toBe(3); // Only Nov 1 (Sun), Nov 2 (Mon), Nov 3 (Tue)
    expect(result.sections[0].dailyBlocks.map((b) => b.dateKey)).toEqual([
      "2026-11-01",
      "2026-11-02",
      "2026-11-03",
    ]);
    // Sun (1 session: shubuh) + Mon (2) + Tue (2) = 5 sessions
    expect(result.sections[0].recapRows[0].maxSessions).toBe(5);
  });

  it("uses dynamic scheduled sessions for Friday and Sunday", () => {
    // Fri 27 Nov 2026 -> Sun 29 Nov 2026
    const start = new Date(2026, 10, 27, 0, 0, 0, 0);
    const end = new Date(2026, 10, 29, 23, 59, 59, 999);
    const now = new Date(2026, 10, 29, 20, 0, 0, 0);

    const result = buildKehadiranGuruReportData({
      programFilter: "all",
      rangeMode: "custom",
      periodLabel: "Kustom",
      startDate: start,
      endDate: end,
      guruList,
      halaqohList,
      absensiRecords: [],
      now,
    });

    const regBlocks = result.sections[0].dailyBlocks;
    expect(regBlocks[0].scheduledSessions).toEqual(["maghrib"]); // Fri
    expect(regBlocks[1].scheduledSessions).toEqual(["maghrib"]); // Sat
    expect(regBlocks[2].scheduledSessions).toEqual(["shubuh"]);  // Sun

    const takBlocks = result.sections[1].dailyBlocks;
    expect(takBlocks[0].scheduledSessions).toEqual(["shubuh"]);  // Fri
    expect(takBlocks[1].scheduledSessions).toEqual(["shubuh"]);  // Sat
    expect(takBlocks[2].scheduledSessions).toEqual(["maghrib"]); // Sun
  });

  it("deduplicates multiple records for the same slot by latest createdAt", () => {
    const mon = new Date(2026, 10, 23, 0, 0, 0, 0);
    const absensiRecords: AbsensiRecord[] = [
      {
        id: "old",
        halaqohId: "h-reg-1",
        guruId: "g-reg-1",
        tanggal: new Date(2026, 10, 23, 5, 0, 0, 0),
        sesi: "shubuh",
        createdAt: new Date(2026, 10, 23, 5, 1, 0, 0),
        isBadal: true,
        badalGuruNama: "Old Badal",
      },
      {
        id: "new",
        halaqohId: "h-reg-1",
        guruId: "g-reg-1",
        tanggal: new Date(2026, 10, 23, 5, 0, 0, 0),
        sesi: "shubuh",
        createdAt: new Date(2026, 10, 23, 5, 15, 0, 0),
        isBadal: false,
      },
    ];

    const result = buildKehadiranGuruReportData({
      programFilter: "R",
      rangeMode: "custom",
      periodLabel: "Kustom",
      startDate: mon,
      endDate: mon,
      guruList,
      halaqohList,
      absensiRecords,
      now: new Date(2026, 10, 23, 21, 0, 0, 0),
    });

    expect(result.sections[0].dailyBlocks[0].rows[0].sessions.shubuh?.status).toBe("active");
  });
});
