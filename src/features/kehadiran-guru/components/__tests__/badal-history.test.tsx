import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import { BadalSummaryCards } from "../badal-summary-cards";
import { BadalHistoryTable } from "../badal-history-table";
import { BadalSessionDetailDialog } from "../badal-session-detail-dialog";
import type { BadalSessionRecord, BadalTeacherStats } from "../../types/kehadiran-guru.types";

const mockBadalTeachers: BadalTeacherStats[] = [
  {
    badalGuruId: "badal-1",
    badalGuruNama: "Ustadz Badal Ahmad",
    badalGuruNip: "19900101001",
    program: "T",
    totalBadalSessions: 12,
    thisMonthSessions: 5,
    halaqohSubstitutedList: ["h-1", "h-2", "h-3", "h-4"],
    lastSessionDate: new Date("2026-11-18T05:30:00Z"),
  },
  {
    badalGuruId: "badal-2",
    badalGuruNama: "Ustadz Badal Umar",
    badalGuruNip: "19900101002",
    program: "R",
    totalBadalSessions: 4,
    thisMonthSessions: 1,
    halaqohSubstitutedList: ["h-2", "h-5"],
    lastSessionDate: new Date("2026-11-10T16:00:00Z"),
  },
];

const mockSessions: BadalSessionRecord[] = [
  {
    id: "session-1",
    halaqohId: "h-1",
    halaqohNama: "Halaqoh Al-Furqan",
    kelas: "8",
    program: "T",
    guruId: "g-original-1",
    guruNama: "Ustadz Faisal",
    badalGuruId: "badal-1",
    badalGuruNama: "Ustadz Badal Ahmad",
    tanggal: new Date(),
    sesi: "shubuh",
    createdAt: new Date(),
    totalSantri: 10,
    hadirCount: 8,
    sakitCount: 1,
    izinCount: 1,
    alpaCount: 0,
    records: [
      {
        santriId: "s-1",
        santriNama: "Ahmad Santri",
        status: "Hadir",
      },
      {
        santriId: "s-2",
        santriNama: "Budi Santri",
        status: "Sakit",
      },
    ],
  },
  {
    id: "session-2",
    halaqohId: "h-2",
    halaqohNama: "Halaqoh An-Nur",
    kelas: "7",
    program: "R",
    guruId: "g-original-2",
    guruNama: "Ustadz Hendra",
    badalGuruId: "badal-2",
    badalGuruNama: "Ustadz Badal Umar",
    tanggal: new Date(),
    sesi: "ashar",
    createdAt: new Date(),
    totalSantri: 12,
    hadirCount: 12,
    sakitCount: 0,
    izinCount: 0,
    alpaCount: 0,
    records: [],
  },
];

describe("BadalSummaryCards Component", () => {
  it("should render global KPI cards and teacher performance cards", () => {
    renderWithProviders(
      <BadalSummaryCards stats={mockBadalTeachers} sessions={mockSessions} />
    );

    // KPI Summary
    expect(screen.getByText("Total Sesi Badal")).toBeInTheDocument();
    expect(screen.getAllByText("2").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Ustadz Badal Ahmad").length).toBe(2);
    expect(screen.getByText("12 kali membadali")).toBeInTheDocument();

    // Roster Cards
    expect(screen.getByText("Ustadz Badal Umar")).toBeInTheDocument();
    expect(screen.getByText("12 Sesi")).toBeInTheDocument();
    expect(screen.getByText("4 Sesi")).toBeInTheDocument();
  });

  it("should render empty state when no badal teachers exist", () => {
    renderWithProviders(<BadalSummaryCards stats={[]} sessions={[]} />);
    expect(
      screen.getByText(/Belum ada akun Guru Badal tetap yang terdaftar/i)
    ).toBeInTheDocument();
  });
});

describe("BadalHistoryTable Component", () => {
  it("should render list of badal sessions with original teacher and halaqoh", () => {
    renderWithProviders(
      <BadalHistoryTable
        sessions={mockSessions}
        badalTeachers={mockBadalTeachers}
      />
    );

    expect(screen.getByText("Riwayat Log Sesi Badal")).toBeInTheDocument();
    expect(screen.getByText("Halaqoh Al-Furqan")).toBeInTheDocument();
    expect(screen.getByText("Ustadz Faisal")).toBeInTheDocument();
    expect(screen.getByText("Halaqoh An-Nur")).toBeInTheDocument();
    expect(screen.getByText("Ustadz Hendra")).toBeInTheDocument();
  });

  it("should filter sessions by search input", () => {
    renderWithProviders(
      <BadalHistoryTable
        sessions={mockSessions}
        badalTeachers={mockBadalTeachers}
      />
    );

    const searchInput = screen.getByPlaceholderText(/Cari halaqoh, guru/i);
    fireEvent.change(searchInput, { target: { value: "Al-Furqan" } });

    expect(screen.getByText("Halaqoh Al-Furqan")).toBeInTheDocument();
    expect(screen.queryByText("Halaqoh An-Nur")).not.toBeInTheDocument();
  });

  it("should open detail modal when clicking action button", () => {
    renderWithProviders(
      <BadalHistoryTable
        sessions={mockSessions}
        badalTeachers={mockBadalTeachers}
      />
    );

    const detailButtons = screen.getAllByRole("button", { name: /Rincian/i });
    expect(detailButtons.length).toBeGreaterThan(0);
    fireEvent.click(detailButtons[0]);

    // Detail dialog should open
    expect(screen.getByText(/Rincian Sesi Badal — Halaqoh Al-Furqan/i)).toBeInTheDocument();
  });
});

describe("BadalSessionDetailDialog Component", () => {
  it("should render detailed attendance breakdown and student records", () => {
    const onOpenChange = vi.fn();
    renderWithProviders(
      <BadalSessionDetailDialog
        session={mockSessions[0]}
        open={true}
        onOpenChange={onOpenChange}
      />
    );

    expect(screen.getByText(/Rincian Sesi Badal — Halaqoh Al-Furqan/i)).toBeInTheDocument();
    expect(screen.getByText("Ahmad Santri")).toBeInTheDocument();
    expect(screen.getByText("Budi Santri")).toBeInTheDocument();
    expect(screen.getAllByText("Hadir").length).toBe(2);
    expect(screen.getAllByText("Sakit").length).toBe(2);
  });

  it("should render nothing when session is null", () => {
    const { container } = renderWithProviders(
      <BadalSessionDetailDialog session={null} open={false} onOpenChange={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });
});
