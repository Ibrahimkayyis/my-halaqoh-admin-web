import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getAllFeedback,
  getOpenFeedbackCount,
  subscribeAllFeedback,
  updateFeedbackStatusAndResponse,
} from "@/lib/firestore/queries/feedback.queries";
import { subscribeShared } from "@/lib/firestore/shared-listeners";
import type {
  UserFeedback,
  UpdateFeedbackPayload,
} from "@/types/models/feedback.types";
import { toast } from "sonner";

export const FEEDBACK_QUERY_KEY = ["feedback"];
export const FEEDBACK_OPEN_COUNT_QUERY_KEY = ["feedback", "open-count"];

/**
 * Hook ringan untuk badge jumlah masukan berstatus 'open' di Sidebar.
 * Menggunakan Firestore count aggregation (getCountFromServer) tanpa listener global.
 */
export function useOpenFeedbackCount() {
  return useQuery<number, Error>({
    queryKey: FEEDBACK_OPEN_COUNT_QUERY_KEY,
    queryFn: getOpenFeedbackCount,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook untuk mendapatkan seluruh data feedback dengan sinkronisasi realtime melalui onSnapshot.
 * Menggunakan shared ref-counted listener tanpa parallel getDocs (menghindari double-read).
 */
export function useGetFeedbackList() {
  const queryClient = useQueryClient();
  const [hydrated, setHydrated] = useState(
    () => queryClient.getQueryData(FEEDBACK_QUERY_KEY) !== undefined
  );
  const [snapshotError, setSnapshotError] = useState<Error | null>(null);

  const queryResult = useQuery<UserFeedback[], Error>({
    queryKey: FEEDBACK_QUERY_KEY,
    queryFn: getAllFeedback,
    staleTime: Infinity,
    enabled: false,
  });

  useEffect(() => {
    const unsubscribe = subscribeShared<UserFeedback[]>(
      "feedback:all",
      subscribeAllFeedback,
      (data) => {
        queryClient.setQueryData(FEEDBACK_QUERY_KEY, data);
        queryClient.setQueryData(
          FEEDBACK_OPEN_COUNT_QUERY_KEY,
          data.filter((f) => f.status === "open").length
        );
        setSnapshotError(null);
        setHydrated(true);
      },
      (err) => {
        console.error("Firestore realtime feedback subscription error:", err);
        setSnapshotError(err);
        setHydrated(true);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [queryClient]);

  return {
    data: queryResult.data,
    isLoading: queryResult.data === undefined && !hydrated,
    isFetching: queryResult.isFetching,
    isSuccess: queryResult.data !== undefined,
    isError: Boolean(snapshotError ?? queryResult.error),
    error: snapshotError ?? queryResult.error,
    refetch: queryResult.refetch,
  };
}

/**
 * Hook mutation untuk memperbarui status dan respon tindak lanjut masukan pengguna.
 */
export function useUpdateFeedback() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateFeedbackPayload;
    }) => updateFeedbackStatusAndResponse(id, payload),
    onSuccess: (_, variables) => {
      // Daftar feedback sudah diperbarui otomatis via onSnapshot; cukup sinkronkan badge count.
      queryClient.invalidateQueries({ queryKey: FEEDBACK_OPEN_COUNT_QUERY_KEY });
      const actionLabel =
        variables.payload.status === "resolved"
          ? "diselesaikan dan dibalas"
          : variables.payload.status === "in_progress"
            ? "ditandai sedang diproses"
            : "diperbarui ke status menunggu";
      toast.success(`Masukan berhasil ${actionLabel}.`);
    },
    onError: (error: unknown) => {
      console.error("Gagal memperbarui masukan:", error);
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan sistem";
      toast.error(`Gagal memperbarui tindak lanjut: ${msg}`);
    },
  });
}
