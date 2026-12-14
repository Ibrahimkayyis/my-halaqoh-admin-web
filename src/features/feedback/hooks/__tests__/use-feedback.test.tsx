import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useGetFeedbackList,
  useOpenFeedbackCount,
  useUpdateFeedback,
} from "../use-feedback";
import * as feedbackQueries from "@/lib/firestore/queries/feedback.queries";
import { clearAllSharedListeners } from "@/lib/firestore/shared-listeners";
import { toast } from "sonner";
import React from "react";

vi.mock("@/lib/firestore/queries/feedback.queries", () => ({
  getAllFeedback: vi.fn(),
  getOpenFeedbackCount: vi.fn(),
  subscribeAllFeedback: vi.fn(() => vi.fn()),
  updateFeedbackStatusAndResponse: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe("Feedback Hooks (use-feedback)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearAllSharedListeners();
  });

  it("useGetFeedbackList should subscribe via shared onSnapshot without parallel getAllFeedback", async () => {
    const mockList = [
      {
        id: "fb-1",
        userName: "Ustadz Hanif",
        category: "bug",
        status: "open",
        title: "Pemberitahuan tidak muncul",
      },
    ];

    vi.mocked(feedbackQueries.subscribeAllFeedback).mockImplementation((onData) => {
      onData(mockList as any);
      return vi.fn();
    });

    const { result } = renderHook(() => useGetFeedbackList(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(mockList);
    });

    expect(result.current.isLoading).toBe(false);
    expect(feedbackQueries.subscribeAllFeedback).toHaveBeenCalledTimes(1);
    expect(feedbackQueries.getAllFeedback).not.toHaveBeenCalled();
  });

  it("useOpenFeedbackCount should fetch lightweight open feedback count without opening onSnapshot", async () => {
    vi.mocked(feedbackQueries.getOpenFeedbackCount).mockResolvedValueOnce(3);

    const { result } = renderHook(() => useOpenFeedbackCount(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toBe(3);
    expect(feedbackQueries.getOpenFeedbackCount).toHaveBeenCalledTimes(1);
    expect(feedbackQueries.subscribeAllFeedback).not.toHaveBeenCalled();
  });

  it("useUpdateFeedback should call updateFeedbackStatusAndResponse and toast on success", async () => {
    vi.mocked(feedbackQueries.updateFeedbackStatusAndResponse).mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useUpdateFeedback(), {
      wrapper: createWrapper(),
    });

    await result.current.mutateAsync({
      id: "fb-1",
      payload: {
        status: "resolved",
        adminResponse: "Masalah telah diperbaiki.",
        adminName: "Super Admin",
      },
    });

    expect(feedbackQueries.updateFeedbackStatusAndResponse).toHaveBeenCalledWith("fb-1", {
      status: "resolved",
      adminResponse: "Masalah telah diperbaiki.",
      adminName: "Super Admin",
    });
    expect(toast.success).toHaveBeenCalledWith(expect.stringContaining("diselesaikan dan dibalas"));
  });

  it("useUpdateFeedback should toast error on failure", async () => {
    vi.mocked(feedbackQueries.updateFeedbackStatusAndResponse).mockRejectedValueOnce(
      new Error("Koneksi gagal")
    );

    const { result } = renderHook(() => useUpdateFeedback(), {
      wrapper: createWrapper(),
    });

    await expect(
      result.current.mutateAsync({
        id: "fb-1",
        payload: {
          status: "in_progress",
          adminName: "Admin",
        },
      })
    ).rejects.toThrow("Koneksi gagal");

    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Koneksi gagal"));
  });
});
