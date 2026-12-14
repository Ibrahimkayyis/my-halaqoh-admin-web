import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import { SantriTable } from "../santri-table";
import type { Santri } from "../../types/santri.types";
import type { SantriTableHafalanProgress } from "../../hooks/use-santri-hafalan-summaries";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

describe("SantriTable Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockSantriList: Santri[] = [
    {
      id: "s1",
      nis: "2024001",
      nama: "Muhammad Ali",
      kelas: "7",
      program: "R",
      isAlumni: false,
      authUid: "auth-santri-1",
      createdAt: null as any,
      updatedAt: null as any,
    },
    {
      id: "s2",
      nis: "2024002",
      nama: "Ahmad Zaki",
      kelas: "8",
      program: "T",
      isAlumni: true,
      authUid: undefined,
      createdAt: null as any,
      updatedAt: null as any,
    },
  ];

  const mockProgressMap = new Map<string, SantriTableHafalanProgress>([
    [
      "s1",
      {
        santriId: "s1",
        juzCompleted: 3,
        displayJuzCompleted: 5,
        formattedDisplayJuzCompleted: "5",
        extraJuzCompleted: 2,
        formattedExtraJuzCompleted: "2",
        targetJuz: 3,
        formattedTargetJuz: "3",
        hasTarget: true,
        progressPercentage: 100,
        formattedProgressPercentage: "100",
        isAchieved: true,
        hasExceededTarget: true,
        memorizedAyatInTarget: 1200,
        totalAyatInTarget: 1200,
        totalMemorizedAyat: 2000,
      },
    ],
    [
      "s2",
      {
        santriId: "s2",
        juzCompleted: 0,
        displayJuzCompleted: 6,
        formattedDisplayJuzCompleted: "6",
        extraJuzCompleted: 6,
        formattedExtraJuzCompleted: "6",
        targetJuz: 0,
        formattedTargetJuz: "0",
        hasTarget: false,
        progressPercentage: 0,
        formattedProgressPercentage: "0",
        isAchieved: false,
        hasExceededTarget: false,
        memorizedAyatInTarget: 0,
        totalAyatInTarget: 0,
        totalMemorizedAyat: 2400,
      },
    ],
  ]);

  const defaultProps = {
    data: mockSantriList,
    isLoading: false,
    progressMap: mockProgressMap,
    isProgressLoading: false,
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onResetPassword: vi.fn(),
  };

  it("should render loading skeleton when isLoading is true", () => {
    const { container } = renderWithProviders(
      <SantriTable {...defaultProps} data={[]} isLoading={true} />
    );

    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("should render empty state message when data is empty", () => {
    renderWithProviders(<SantriTable {...defaultProps} data={[]} isLoading={false} />);

    expect(
      screen.getByText(/Belum ada data santri|No student data available/i)
    ).toBeInTheDocument();
  });

  it("should render student row details, exceeded juz progress (5 / 3 Juz), and status badge", () => {
    renderWithProviders(<SantriTable {...defaultProps} />);

    expect(screen.getByText("Muhammad Ali")).toBeInTheDocument();
    expect(screen.getByText("2024001")).toBeInTheDocument();
    expect(screen.getByText("5 / 3 Juz")).toBeInTheDocument();
    expect(screen.getByText("+2 Juz tambahan")).toBeInTheDocument();
    expect(screen.getByText(/Tercapai|Achieved/i)).toBeInTheDocument();
    expect(screen.getByText("Ahmad Zaki")).toBeInTheDocument();
    expect(screen.getByText("6 Juz")).toBeInTheDocument();
  });

  it("should invoke onEdit callback from the 3-dots action dropdown menu", () => {
    const onEdit = vi.fn();
    renderWithProviders(<SantriTable {...defaultProps} onEdit={onEdit} />);

    const triggers = screen.getAllByRole("button", { name: /Aksi untuk/i });
    fireEvent.click(triggers[0]);

    const editItem = screen.getByRole("menuitem", { name: /Edit|Ubah/i });
    fireEvent.click(editItem);

    expect(onEdit).toHaveBeenCalledWith(mockSantriList[0]);
  });

  it("should invoke onDelete callback from the 3-dots action dropdown menu", () => {
    const onDelete = vi.fn();
    renderWithProviders(<SantriTable {...defaultProps} onDelete={onDelete} />);

    const triggers = screen.getAllByRole("button", { name: /Aksi untuk/i });
    fireEvent.click(triggers[0]);

    const deleteItem = screen.getByRole("menuitem", { name: /Hapus|Delete/i });
    fireEvent.click(deleteItem);

    expect(onDelete).toHaveBeenCalledWith(mockSantriList[0]);
  });

  it("should invoke onResetPassword callback from the 3-dots dropdown for santri with valid authUid", () => {
    const onResetPassword = vi.fn();
    renderWithProviders(<SantriTable {...defaultProps} onResetPassword={onResetPassword} />);

    const triggers = screen.getAllByRole("button", { name: /Aksi untuk/i });
    fireEvent.click(triggers[0]);

    const resetItem = screen.getByRole("menuitem", { name: /Reset Password/i });
    fireEvent.click(resetItem);

    expect(onResetPassword).toHaveBeenCalledWith(mockSantriList[0]);
  });

  it("should disable reset password menu item if santri has no valid authUid", () => {
    renderWithProviders(<SantriTable {...defaultProps} />);

    const triggers = screen.getAllByRole("button", { name: /Aksi untuk/i });
    fireEvent.click(triggers[1]);

    const resetItem = screen.getByRole("menuitem", { name: /Reset Password/i });
    expect(resetItem).toHaveAttribute("aria-disabled", "true");
  });

  it("should not render checkboxes when isSelectionMode is false", () => {
    renderWithProviders(<SantriTable {...defaultProps} isSelectionMode={false} />);

    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("should call onToggleSelect when row checkbox is clicked in selection mode", () => {
    const onToggleSelect = vi.fn();
    renderWithProviders(
      <SantriTable
        {...defaultProps}
        isSelectionMode={true}
        selectedIds={["s1"]}
        onToggleSelect={onToggleSelect}
      />
    );

    const checkboxes = screen.getAllByRole("checkbox");
    // checkboxes[0] is header checkbox, checkboxes[1] is first row
    fireEvent.click(checkboxes[1]);
    expect(onToggleSelect).toHaveBeenCalledWith("s1");
  });

  it("should call onToggleSelectAll when header checkbox is clicked in selection mode", () => {
    const onToggleSelectAll = vi.fn();
    renderWithProviders(
      <SantriTable
        {...defaultProps}
        isSelectionMode={true}
        onToggleSelectAll={onToggleSelectAll}
      />
    );

    const headerCheckbox = screen.getByRole("checkbox", { name: /Pilih Semua Santri/i });
    fireEvent.click(headerCheckbox);
    expect(onToggleSelectAll).toHaveBeenCalledWith(["s1", "s2"]);
  });
});
