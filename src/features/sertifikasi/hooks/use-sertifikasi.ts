import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getAllSertifikasi,
  subscribeAllSertifikasi,
  getPengujiSertifikasi,
  addPengujiSertifikasi,
  removePengujiSertifikasi,
  approveSertifikasi,
  rejectSertifikasi,
  gradeSertifikasi,
  type ApproveSertifikasiData,
  type GradeSertifikasiData,
} from "@/lib/firestore/queries/sertifikasi.queries";
import { subscribeShared } from "@/lib/firestore/shared-listeners";
import type { SertifikasiTahfidz } from "../types/sertifikasi.types";
import { toast } from "sonner";

export const SERTIFIKASI_QUERY_KEY = ["sertifikasi"];
export const PENGUJI_SERTIFIKASI_QUERY_KEY = ["penguji-sertifikasi"];

// ==================== READ (REAL-TIME) ====================

/**
 * Realtime hook untuk seluruh data sertifikasi tahfidz.
 * Menggunakan 1 shared ref-counted onSnapshot listener tanpa parallel getDocs.
 */
export function useGetSertifikasi(options?: { enabled?: boolean }) {
  const enabled = options?.enabled ?? true;
  const queryClient = useQueryClient();
  const [hydrated, setHydrated] = useState(
    () => queryClient.getQueryData(SERTIFIKASI_QUERY_KEY) !== undefined
  );
  const [snapshotError, setSnapshotError] = useState<Error | null>(null);

  const queryResult = useQuery<SertifikasiTahfidz[], Error>({
    queryKey: SERTIFIKASI_QUERY_KEY,
    queryFn: getAllSertifikasi,
    staleTime: Infinity,
    enabled: false,
  });

  useEffect(() => {
    if (!enabled) return;

    const unsubscribe = subscribeShared<SertifikasiTahfidz[]>(
      "sertifikasi:all",
      subscribeAllSertifikasi,
      (data) => {
        queryClient.setQueryData(SERTIFIKASI_QUERY_KEY, data);
        setSnapshotError(null);
        setHydrated(true);
      },
      (err) => {
        console.error("Firestore realtime all sertifikasi error:", err);
        setSnapshotError(err);
        setHydrated(true);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [queryClient, enabled]);

  return {
    data: queryResult.data,
    isLoading: enabled && queryResult.data === undefined && !hydrated,
    isFetching: queryResult.isFetching,
    isSuccess: queryResult.data !== undefined,
    isError: Boolean(snapshotError ?? queryResult.error),
    error: snapshotError ?? queryResult.error,
    refetch: queryResult.refetch,
  };
}

/**
 * One-shot query untuk daftar dewan penguji sertifikasi (jarang berubah; hemat listener).
 */
export function useGetPengujiSertifikasi(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: PENGUJI_SERTIFIKASI_QUERY_KEY,
    queryFn: getPengujiSertifikasi,
    staleTime: 10 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
}

export function useAddPengujiSertifikasi() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (guru: { id: string; nip: string; nama: string }) =>
      addPengujiSertifikasi(guru),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: PENGUJI_SERTIFIKASI_QUERY_KEY });
      toast.success(`Ustadz ${variables.nama} berhasil ditambahkan ke dewan penguji`);
    },
    onError: (error: unknown) => {
      console.error("Gagal menambahkan penguji:", error);
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(`Gagal menambahkan penguji: ${msg}`);
    },
  });
}

export function useRemovePengujiSertifikasi() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => removePengujiSertifikasi(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PENGUJI_SERTIFIKASI_QUERY_KEY });
      toast.success("Penguji berhasil dihapus dari daftar");
    },
    onError: (error: unknown) => {
      console.error("Gagal menghapus penguji:", error);
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(`Gagal menghapus penguji: ${msg}`);
    },
  });
}

// ==================== MUTATIONS ====================

export function useApproveSertifikasi() {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ApproveSertifikasiData }) =>
      approveSertifikasi(id, data),
    onSuccess: () => {
      // Cache SERTIFIKASI_QUERY_KEY diperbarui otomatis oleh shared onSnapshot listener.
      toast.success("Pengajuan sertifikasi berhasil disetujui & dijadwalkan");
    },
    onError: (error: unknown) => {
      console.error("Gagal menyetujui sertifikasi:", error);
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(`Gagal menyetujui sertifikasi: ${msg}`);
    },
  });
}

export function useRejectSertifikasi() {
  return useMutation({
    mutationFn: ({ id, alasan }: { id: string; alasan: string }) =>
      rejectSertifikasi(id, alasan),
    onSuccess: () => {
      toast.success("Pengajuan sertifikasi telah ditolak");
    },
    onError: (error: unknown) => {
      console.error("Gagal menolak sertifikasi:", error);
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(`Gagal menolak sertifikasi: ${msg}`);
    },
  });
}

export function useGradeSertifikasi() {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: GradeSertifikasiData }) =>
      gradeSertifikasi(id, data),
    onSuccess: () => {
      toast.success("Hasil ujian sertifikasi berhasil disimpan");
    },
    onError: (error: unknown) => {
      console.error("Gagal menyimpan hasil sertifikasi:", error);
      const msg = error instanceof Error ? error.message : "Terjadi kesalahan";
      toast.error(`Gagal menyimpan hasil sertifikasi: ${msg}`);
    },
  });
}
