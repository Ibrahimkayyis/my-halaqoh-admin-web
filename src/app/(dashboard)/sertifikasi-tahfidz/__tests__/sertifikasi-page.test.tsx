import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import SertifikasiTahfidzPage from "../page";
import * as sertifikasiHooks from "@/features/sertifikasi/hooks/use-sertifikasi";
import { Timestamp } from "firebase/firestore";

const mockEmptyList: any[] = [];

vi.mock("@/features/sertifikasi/hooks/use-sertifikasi", () => ({
  useGetSertifikasi: vi.fn(),
  useApproveSertifikasi: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useRejectSertifikasi: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useGradeSertifikasi: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useGetPengujiSertifikasi: vi.fn(() => ({ data: [], isLoading: false })),
  useAddPengujiSertifikasi: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useRemovePengujiSertifikasi: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
}));

vi.mock("@/features/guru/hooks/use-guru", () => ({
  useGetGuru: vi.fn(() => ({ data: mockEmptyList, isLoading: false })),
}));

vi.mock("@/features/kelas-program/hooks/use-kelas", () => ({
  useGetKelas: vi.fn(() => ({ data: mockEmptyList, isLoading: false })),
}));

vi.mock("@/features/kelas-program/hooks/use-program", () => ({
  useGetProgram: vi.fn(() => ({ data: mockEmptyList, isLoading: false })),
}));

const mockData = [
  {
    id: "sert-1",
    santriId: "santri-1",
    santriNama: "Ahmad Fauzi",
    nis: "2024001",
    kelas: "7A",
    program: "R",
    halaqohId: "hal-1",
    halaqohNama: "Halaqoh Utsman",
    guruId: "guru-1",
    guruNama: "Ustadz Maulana",
    juz: 30,
    status: "pending",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
  {
    id: "sert-2",
    santriId: "santri-2",
    santriNama: "Budi Santoso",
    nis: "2024002",
    kelas: "8B",
    program: "T",
    halaqohId: "hal-2",
    halaqohNama: "Halaqoh Ali",
    guruId: "guru-2",
    guruNama: "Ustadz Abdullah",
    juz: 1,
    status: "scheduled",
    tanggalUjian: Timestamp.now(),
    sesiUjian: "Pagi (08:00 - 09:30 WIB)",
    pengujiNama: "MUFTI ALFARUQI",
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  },
];

describe("SertifikasiTahfidzPage Integration Test", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(sertifikasiHooks.useGetSertifikasi).mockReturnValue({
      data: mockData,
      isLoading: false,
    } as any);
  });

  it("should render page subtitle, filter tabs, and items in table", () => {
    renderWithProviders(<SertifikasiTahfidzPage />);

    expect(
      screen.getByText(/Kelola pendaftaran, jadwal|Manage registrations, schedules/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Ahmad Fauzi")).toBeInTheDocument();
    expect(screen.getByText("Budi Santoso")).toBeInTheDocument();
  });

  it("should open schedule dialog when clicking Setujui on pending item", () => {
    renderWithProviders(<SertifikasiTahfidzPage />);

    fireEvent.click(screen.getByRole("button", { name: /Aksi untuk Ahmad Fauzi/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Setujui/i }));

    expect(
      screen.getByRole("heading", { name: /Setujui & Jadwalkan|Approve & Schedule/i })
    ).toBeInTheDocument();
  });

  it("should open reject dialog when clicking Tolak on pending item", () => {
    renderWithProviders(<SertifikasiTahfidzPage />);

    fireEvent.click(screen.getByRole("button", { name: /Aksi untuk Ahmad Fauzi/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Tolak/i }));

    expect(
      screen.getByRole("heading", { name: /Tolak Pengajuan Sertifikasi|Reject Certification/i })
    ).toBeInTheDocument();
  });

  it("should open grading dialog when clicking Input Nilai on scheduled item", () => {
    renderWithProviders(<SertifikasiTahfidzPage />);

    fireEvent.click(screen.getByRole("button", { name: /Aksi untuk Budi Santoso/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Input Nilai/i }));

    expect(
      screen.getByRole("heading", { name: /Input Hasil Ujian|Input Certification Exam/i })
    ).toBeInTheDocument();
  });

  it("should open detail dialog when clicking Lihat Rincian", () => {
    renderWithProviders(<SertifikasiTahfidzPage />);

    fireEvent.click(screen.getByRole("button", { name: /Aksi untuk Ahmad Fauzi/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Lihat Rincian/i }));

    expect(
      screen.getByRole("heading", { name: /Rincian Sertifikasi Tahfidz|Tahfidz Certification Details/i })
    ).toBeInTheDocument();
  });

  it("should open kelola penguji dialog when clicking Kelola Penguji button", () => {
    renderWithProviders(<SertifikasiTahfidzPage />);

    const kelolaBtn = screen.getByRole("button", { name: /Kelola Penguji|Manage Examiners/i });
    fireEvent.click(kelolaBtn);

    expect(
      screen.getByRole("heading", { name: /Kelola Dewan Penguji Tahfidz|Manage Certification Examiners/i })
    ).toBeInTheDocument();
  });

  it("should paginate items at max 25 per page and navigate to page 2", () => {
    const manyItems = Array.from({ length: 30 }, (_, i) => ({
      ...mockData[0],
      id: `sert-page-${i + 1}`,
      santriId: `santri-page-${i + 1}`,
      santriNama: `Santri Uji ${i + 1}`,
      nis: `2024${String(i + 1).padStart(3, "0")}`,
    }));

    vi.mocked(sertifikasiHooks.useGetSertifikasi).mockReturnValue({
      data: manyItems,
      isLoading: false,
    } as any);

    renderWithProviders(<SertifikasiTahfidzPage />);

    // Page 1 shows item 1..25, hides item 26
    expect(screen.getByText("Santri Uji 1")).toBeInTheDocument();
    expect(screen.getByText("Santri Uji 25")).toBeInTheDocument();
    expect(screen.queryByText("Santri Uji 26")).not.toBeInTheDocument();
    expect(screen.getByText("1–25")).toBeInTheDocument();

    // Navigate to Page 2
    fireEvent.click(screen.getByRole("button", { name: "Halaman berikutnya" }));

    expect(screen.queryByText("Santri Uji 1")).not.toBeInTheDocument();
    expect(screen.getByText("Santri Uji 26")).toBeInTheDocument();
    expect(screen.getByText("Santri Uji 30")).toBeInTheDocument();
    expect(screen.getByText("26–30")).toBeInTheDocument();
  });
});
