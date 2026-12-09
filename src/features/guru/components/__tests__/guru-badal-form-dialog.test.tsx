import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/test-utils";
import { GuruBadalFormDialog } from "../guru-badal-form-dialog";
import * as guruHooks from "../../hooks/use-guru";

vi.mock("../../hooks/use-guru", () => ({
  useCreateGuru: vi.fn(),
  useUpdateGuru: vi.fn(),
}));

vi.mock("@/lib/firebase/storage", () => ({
  uploadGuruPhoto: vi.fn(),
}));

describe("GuruBadalFormDialog Component", () => {
  const mockCreateMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(guruHooks.useCreateGuru).mockReturnValue({
      mutateAsync: mockCreateMutate,
      isPending: false,
    } as any);
  });

  it("should render Add Guru Badal dialog title, callout info, and inputs", () => {
    renderWithProviders(<GuruBadalFormDialog open={true} onOpenChange={vi.fn()} />);

    expect(screen.getByText("Tambah Guru Badal Tetap")).toBeInTheDocument();
    expect(screen.getByText(/Guru badal tidak memiliki kelompok halaqoh tetap/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Contoh: 19850101001/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Contoh: Ustadz Badal Ahmad/i)).toBeInTheDocument();
  });

  it("should submit with isBadal: true and selected program", async () => {
    mockCreateMutate.mockResolvedValueOnce("uid-123");
    const onOpenChange = vi.fn();

    renderWithProviders(<GuruBadalFormDialog open={true} onOpenChange={onOpenChange} />);

    fireEvent.change(screen.getByPlaceholderText(/Contoh: 19850101001/i), {
      target: { value: "19900101001" },
    });
    fireEvent.change(screen.getByPlaceholderText(/Contoh: Ustadz Badal Ahmad/i), {
      target: { value: "Ustadz Badal Baru" },
    });

    const submitBtn = screen.getByRole("button", { name: "Tambah Guru Badal" });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          nip: "19900101001",
          nama: "Ustadz Badal Baru",
          isBadal: true,
          program: "R",
        })
      );
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
