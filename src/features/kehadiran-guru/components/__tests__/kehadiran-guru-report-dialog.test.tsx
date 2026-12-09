import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import { KehadiranGuruReportDialog } from "../kehadiran-guru-report-dialog";
import * as reportHook from "../../hooks/use-kehadiran-guru-report";

vi.mock("../../hooks/use-kehadiran-guru-report", () => ({
  useKehadiranGuruReport: vi.fn(),
}));

vi.mock("@react-pdf/renderer", () => ({
  Document: ({ children }: any) => <div>{children}</div>,
  Page: ({ children }: any) => <div>{children}</div>,
  Text: ({ children }: any) => <span>{children}</span>,
  View: ({ children }: any) => <div>{children}</div>,
  Image: () => null,
  StyleSheet: { create: (s: any) => s },
  pdf: vi.fn(() => ({
    toBlob: vi.fn().mockResolvedValue(new Blob(["pdf"], { type: "application/pdf" })),
  })),
}));

describe("KehadiranGuruReportDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(reportHook.useKehadiranGuruReport).mockReturnValue({
      reportData: null,
      isLoading: false,
      error: null,
    });
  });

  it("renders dialog header, range tabs, and action buttons when open", () => {
    renderWithProviders(
      <KehadiranGuruReportDialog open={true} onOpenChange={vi.fn()} />
    );

    expect(
      screen.getByText(/Buat Laporan Kehadiran Guru|Generate Teacher Attendance Report/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Bulanan/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pekanan/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Kustom/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pratinjau PDF|Preview PDF/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Unduh PDF|Download PDF/i })).toBeInTheDocument();
  });

  it("switches to Pekanan mode and displays week selector", () => {
    renderWithProviders(
      <KehadiranGuruReportDialog open={true} onOpenChange={vi.fn()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /Pekanan/i }));
    expect(screen.getByText(/Pilih Pekan \(Senin s\/d Minggu\)/i)).toBeInTheDocument();
    expect(screen.getByText("Pekan 1")).toBeInTheDocument();
  });

  it("switches to Kustom mode and validates max 180 days range", () => {
    renderWithProviders(
      <KehadiranGuruReportDialog open={true} onOpenChange={vi.fn()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /Kustom/i }));
    expect(screen.getByText(/Tanggal Mulai/i)).toBeInTheDocument();
    expect(screen.getByText(/Tanggal Selesai/i)).toBeInTheDocument();

    const dateInputs = document.querySelectorAll('input[type="date"]');
    expect(dateInputs.length).toBe(2);

    fireEvent.change(dateInputs[0], { target: { value: "2025-01-01" } });
    fireEvent.change(dateInputs[1], { target: { value: "2025-12-31" } });

    expect(
      screen.getByText(/Rentang waktu maksimal adalah 6 bulan \(180 hari\)/i)
    ).toBeInTheDocument();
  });

  it("shows validation error when selected month is completely in the future", () => {
    renderWithProviders(
      <KehadiranGuruReportDialog open={true} onOpenChange={vi.fn()} />
    );

    // Click next year arrow once -> next year is completely in the future
    fireEvent.click(screen.getByRole("button", { name: /Tahun berikutnya/i }));
    fireEvent.click(screen.getByRole("button", { name: "Des" }));

    expect(
      screen.getByText(/Rentang tanggal yang dipilih belum dimulai/i)
    ).toBeInTheDocument();
  });
});
