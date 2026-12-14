import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { useDailyAbsensi } from "../use-daily-absensi";
import * as kehadiranSantriQueries from "@/lib/firestore/queries/kehadiran-santri.queries";
import { clearAllSharedListeners } from "@/lib/firestore/shared-listeners";

vi.mock("@/lib/firestore/queries/kehadiran-santri.queries", () => ({
  getAbsensiByDateRange: vi.fn(),
  subscribeAbsensiByDateRange: vi.fn(),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useDailyAbsensi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearAllSharedListeners();
  });

  it("shares ONE onSnapshot listener across concurrent Reguler & Takhassus callers for today without calling getDocs", async () => {
    const mockTodayDocs = [
      {
        id: "abs-today",
        halaqohId: "h-1",
        guruId: "g-1",
        tanggal: new Date(),
        sesi: "shubuh" as const,
        records: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        isBadal: false,
      },
    ];

    const unsubMock = vi.fn();
    vi.mocked(kehadiranSantriQueries.subscribeAbsensiByDateRange).mockImplementation(
      (_start, _end, onData) => {
        onData(mockTodayDocs);
        return unsubMock;
      }
    );

    const wrapper = createWrapper();
    const today = new Date();

    const hookA = renderHook(() => useDailyAbsensi(today), { wrapper });
    const hookB = renderHook(() => useDailyAbsensi(today), { wrapper });

    await waitFor(() => {
      expect(hookA.result.current.absensiDocs).toEqual(mockTodayDocs);
      expect(hookB.result.current.absensiDocs).toEqual(mockTodayDocs);
    });

    expect(kehadiranSantriQueries.subscribeAbsensiByDateRange).toHaveBeenCalledTimes(1);
    expect(kehadiranSantriQueries.getAbsensiByDateRange).not.toHaveBeenCalled();

    hookA.unmount();
    expect(unsubMock).not.toHaveBeenCalled();

    hookB.unmount();
    expect(unsubMock).toHaveBeenCalledTimes(1);
  });

  it("uses one-shot getDocs and opens 0 onSnapshot listeners for historical dates", async () => {
    const pastDate = new Date(2025, 0, 15);
    const mockPastDocs = [
      {
        id: "abs-past",
        halaqohId: "h-1",
        guruId: "g-1",
        tanggal: pastDate,
        sesi: "maghrib" as const,
        records: [],
        createdAt: pastDate,
        updatedAt: pastDate,
        isBadal: false,
      },
    ];

    vi.mocked(kehadiranSantriQueries.getAbsensiByDateRange).mockResolvedValueOnce(
      mockPastDocs
    );

    const { result } = renderHook(() => useDailyAbsensi(pastDate), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.absensiDocs).toEqual(mockPastDocs);
    });

    expect(kehadiranSantriQueries.getAbsensiByDateRange).toHaveBeenCalledTimes(1);
    expect(kehadiranSantriQueries.subscribeAbsensiByDateRange).not.toHaveBeenCalled();
  });
});
