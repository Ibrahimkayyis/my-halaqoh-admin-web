import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  getAllHalaqoh,
  createHalaqoh,
  updateHalaqoh,
  deleteHalaqoh,
  bulkCreateHalaqoh,
  type BulkHalaqohItem,
} from "@/lib/firestore/queries/halaqoh.queries";
import { syncCurrentPublicStats } from "@/lib/firestore/queries/dashboard.queries";
import { getFirebaseCallableErrorMessage } from "@/lib/utils/auth-uid";

export const HALAQOH_QUERY_KEY = ["halaqoh"];

// ==================== READ ====================

const MASTER_DATA_STALE_TIME = 15 * 60 * 1000; // 15 minutes

export function useGetHalaqoh(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: HALAQOH_QUERY_KEY,
    queryFn: getAllHalaqoh,
    staleTime: MASTER_DATA_STALE_TIME,
    enabled: options?.enabled ?? true,
  });
}

// ==================== CREATE ====================

export function useCreateHalaqoh() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (data: {
      nama: string;
      kelas: string;
      program: "R" | "T";
      guruId: string;
      guruNama: string;
      santriIds: string[];
    }) => createHalaqoh(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: HALAQOH_QUERY_KEY });
      // Also invalidate santri since halaqohId fields changed
      queryClient.invalidateQueries({ queryKey: ["santri"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "counts"] });
      void syncCurrentPublicStats();
      toast.success("Halaqoh berhasil ditambahkan");
      router.push("/halaqoh");
    },
    onError: (error) => {
      console.error("Error creating halaqoh:", error);
      toast.error(
        "Gagal menambahkan halaqoh. " +
          (error instanceof Error ? error.message : "")
      );
    },
  });
}

// ==================== UPDATE ====================

export function useUpdateHalaqoh(redirectTo?: string) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: {
        nama: string;
        kelas: string;
        program: "R" | "T";
        guruId: string;
        guruNama: string;
        santriIds: string[];
      };
    }) => updateHalaqoh(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: HALAQOH_QUERY_KEY });
      // Also invalidate santri since halaqohId fields changed
      queryClient.invalidateQueries({ queryKey: ["santri"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "counts"] });
      void syncCurrentPublicStats();
      toast.success("Halaqoh berhasil diperbarui");
      router.push(redirectTo ?? "/halaqoh");
    },
    onError: (error) => {
      console.error("Error updating halaqoh:", error);
      toast.error(
        getFirebaseCallableErrorMessage(error, "Gagal memperbarui halaqoh")
      );
    },
  });
}

// ==================== DELETE ====================

export function useDeleteHalaqoh() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteHalaqoh,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: HALAQOH_QUERY_KEY });
      // Also invalidate santri since halaqohId fields were cleared
      queryClient.invalidateQueries({ queryKey: ["santri"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "counts"] });
      void syncCurrentPublicStats();
      toast.success("Halaqoh berhasil dihapus");
    },
    onError: (error) => {
      console.error("Error deleting halaqoh:", error);
      toast.error(
        getFirebaseCallableErrorMessage(error, "Gagal menghapus halaqoh")
      );
    },
  });
}

// ==================== BULK CREATE ====================

export function useBulkCreateHalaqoh() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: BulkHalaqohItem[]) => bulkCreateHalaqoh(items),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: HALAQOH_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ["santri"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "counts"] });
      void syncCurrentPublicStats();
      if (result.failCount === 0) {
        toast.success(`${result.successCount} halaqoh berhasil diimport`);
      } else {
        toast.warning(
          `${result.successCount} berhasil, ${result.failCount} gagal`
        );
      }
    },
    onError: (error) => {
      console.error("Error bulk creating halaqoh:", error);
      toast.error("Gagal mengimport data halaqoh");
    },
  });
}
