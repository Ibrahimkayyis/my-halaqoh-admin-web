import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import { GuruBadalDetailView } from "../guru-badal-detail-view";
import * as badalHooks from "@/features/kehadiran-guru/hooks/use-badal-history";
import type { Guru } from "../../types/guru.types";

vi.mock("@/features/kehadiran-guru/hooks/use-badal-history", () => ({
  useGuruBadalHistory: vi.fn(),
}));

describe("GuruBadalDetailView Component", () => {
  const mockGuru: Guru = {
    id: "badal-1",
    nip: "19900101001",
    nama: "Ustadz Badal Ahmad",
    program: "T",
    isBadal: true,
    createdAt: null as any,
    updatedAt: null as any,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(badalHooks.useGuruBadalHistory).mockReturnValue({
      sessions: [
        {
          id: "abs-1",
          halaqohId: "h-1",
          halaqohNama: "Halaqoh Al-Furqan",
          kelas: "8",
          program: "T",
          guruId: "g-original",
          guruNama: "Ustadz Faisal",
          badalGuruId: "badal-1",
          badalGuruNama: "Ustadz Badal Ahmad",
          tanggal: new Date("2026-11-15T05:00:00Z"),
          sesi: "shubuh",
          createdAt: new Date("2026-11-15T05:45:00Z"),
          totalSantri: 10,
          hadirCount: 9,
          sakitCount: 1,
          izinCount: 0,
          alpaCount: 0,
          records: [],
        },
      ],
      stats: {
        totalSessions: 5,
        thisMonthSessions: 3,
        uniqueHalaqohCount: 2,
        lastSessionDate: new Date("2026-11-15T05:45:00Z"),
      },
      isLoading: false,
    } as any);
  });

  it("should render Guru Badal announcement callout and KPI metrics", () => {
    renderWithProviders(<GuruBadalDetailView guru={mockGuru} />);

    expect(screen.getByText("Akun Pengajar: Guru Badal")).toBeInTheDocument();
    expect(screen.getByText("Badal Takhassus")).toBeInTheDocument();

    // Check KPI values
    expect(screen.getByText("5")).toBeInTheDocument(); // Total Sessions
    expect(screen.getByText("3")).toBeInTheDocument(); // Bulan ini
    expect(screen.getByText("2")).toBeInTheDocument(); // Unique halaqoh
  });

  it("should render badal session history table with halaqoh and original teacher", () => {
    renderWithProviders(<GuruBadalDetailView guru={mockGuru} />);

    expect(screen.getByText(/Riwayat Penugasan Badal Ustadz Ustadz Badal Ahmad/i)).toBeInTheDocument();
    expect(screen.getByText("Halaqoh Al-Furqan")).toBeInTheDocument();
    expect(screen.getByText("Ustadz Faisal")).toBeInTheDocument();
    expect(screen.getByText("9 / 10 Hadir")).toBeInTheDocument();
  });
});
