import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import { SertifikasiReportDialog } from "../sertifikasi-report-dialog";
import * as reportHook from "../../hooks/use-sertifikasi-report";

vi.mock("../../hooks/use-sertifikasi-report", () => ({
  useSertifikasiReport: vi.fn(),
}));

vi.mock("@react-pdf/renderer", () => ({
  Document: ({ children }: any) => <div>{children}</div>,
  Page: ({ children }: any) => <div>{children}</div>,
  Text: ({ children }: any) => <span>{children}</span>,
  View: ({ children }: any) => <div>{children}</div>,
  Image: () => null,
  StyleSheet: { create: (s: any) => s },
  pdf: vi.fn(() => ({
    toBlob: vi
      .fn()
      .mockResolvedValue(new Blob(["pdf"], { type: "application/pdf" })),
  })),
}));

describe("SertifikasiReportDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(reportHook.useSertifikasiReport).mockReturnValue({
      reportData: null,
      isLoading: false,
      error: null,
    });
  });

  it("renders dialog header, range tabs, and action buttons when open", () => {
    renderWithProviders(
      <SertifikasiReportDialog open={true} onOpenChange={vi.fn()} />
    );

    expect(
      screen.getByText(
        /Buat Laporan Sertifikasi Tahfidz|Generate Tahfidz Certification Report/i
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/Filter Program/i)).toBeInTheDocument();
    expect(screen.getByText(/Filter Jenjang/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Bulanan/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pekanan/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Kustom/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Pratinjau PDF|Preview PDF/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Unduh PDF|Download PDF/i })
    ).toBeInTheDocument();
  });

  it("switches to Pekanan mode and displays week selector", () => {
    renderWithProviders(
      <SertifikasiReportDialog open={true} onOpenChange={vi.fn()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /Pekanan/i }));
    expect(
      screen.getByText(/Pilih Pekan \(Senin s\/d Minggu\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Pekan 1")).toBeInTheDocument();
  });

  it("switches to Kustom mode and validates max 180 days range", () => {
    renderWithProviders(
      <SertifikasiReportDialog open={true} onOpenChange={vi.fn()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /Kustom/i }));
    const dateInputs = document.querySelectorAll('input[type="date"]');
    expect(dateInputs.length).toBe(2);

    fireEvent.change(dateInputs[0], { target: { value: "2025-01-01" } });
    fireEvent.change(dateInputs[1], { target: { value: "2025-12-31" } });

    expect(
      screen.getByText(/Rentang waktu maksimal adalah 6 bulan \(180 hari\)/i)
    ).toBeInTheDocument();
  });
});
