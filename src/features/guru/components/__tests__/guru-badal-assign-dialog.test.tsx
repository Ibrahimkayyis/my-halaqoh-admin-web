import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import { GuruBadalAssignDialog } from "../guru-badal-assign-dialog";
import * as guruHooks from "../../hooks/use-guru";
import * as halaqohHooks from "@/features/halaqoh/hooks/use-halaqoh";
import type { Guru } from "../../types/guru.types";

vi.mock("../../hooks/use-guru", () => ({
  useCreateGuru: vi.fn(),
  useUpdateGuru: vi.fn(),
}));

vi.mock("@/features/halaqoh/hooks/use-halaqoh", () => ({
  useGetHalaqoh: vi.fn(),
}));

describe("GuruBadalAssignDialog Component", () => {
  const mockCreateMutate = vi.fn();

  const mockGuruList: Guru[] = [
    {
      id: "g-jailani",
      nip: "554202601011",
      nama: "UST. ABDURRAHMAN JAILANI",
      program: "R",
      isBadal: false,
      createdAt: null as any,
      updatedAt: null as any,
    },
    {
      id: "g-active",
      nip: "554202601001",
      nama: "UST. AHMAD HALAQOH",
      program: "T",
      isBadal: false,
      createdAt: null as any,
      updatedAt: null as any,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(guruHooks.useCreateGuru).mockReturnValue({
      mutateAsync: mockCreateMutate,
      isPending: false,
    } as any);

    vi.mocked(halaqohHooks.useGetHalaqoh).mockReturnValue({
      data: [
        {
          id: "h-1",
          nama: "Halaqoh Al-Furqan",
          kelas: "8",
          program: "T",
          guruId: "g-active",
          guruNama: "UST. AHMAD HALAQOH",
          santriIds: [],
        },
      ],
      isLoading: false,
    } as any);
  });

  it("should render dialog title, info callout, and candidate status", () => {
    renderWithProviders(
      <GuruBadalAssignDialog
        open={true}
        onOpenChange={vi.fn()}
        guruList={mockGuruList}
      />
    );

    expect(
      screen.getByText("Buat Akun Badal dari Guru Terdaftar")
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Sistem akan membuatkan akun baru mandiri untuk keperluan badal/i)
    ).toBeInTheDocument();
    expect(screen.getByText("UST. ABDURRAHMAN JAILANI")).toBeInTheDocument();
    expect(screen.getByText("Tidak Ada Halaqoh Binaan")).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("UST. ABDURRAHMAN JAILANI - Badal")
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("554202601011B")).toBeInTheDocument();
  });

  it("should submit createGuru with isBadal: true, parentGuruId, and formatted credentials", async () => {
    mockCreateMutate.mockResolvedValueOnce("new-badal-uid");
    const onOpenChange = vi.fn();

    renderWithProviders(
      <GuruBadalAssignDialog
        open={true}
        onOpenChange={onOpenChange}
        guruList={mockGuruList}
      />
    );

    const submitBtn = screen.getByRole("button", {
      name: "Buat Akun Badal",
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateMutate).toHaveBeenCalledWith({
        nip: "554202601011B",
        nama: "UST. ABDURRAHMAN JAILANI - Badal",
        program: "R",
        phone: null,
        isBadal: true,
        parentGuruId: "g-jailani",
      });
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
