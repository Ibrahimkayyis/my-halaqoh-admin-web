import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getTargetHafalan,
  updateGlobalTargetHafalan,
} from "@/lib/firestore/queries/target-hafalan.queries";

export const TARGET_HAFALAN_QUERY_KEY = ["target-hafalan"];

// ==================== READ ====================

const MASTER_DATA_STALE_TIME = 15 * 60 * 1000; // 15 minutes

export function useGetTargetHafalan(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: TARGET_HAFALAN_QUERY_KEY,
    queryFn: getTargetHafalan,
    staleTime: MASTER_DATA_STALE_TIME,
    enabled: options?.enabled ?? true,
  });
}

// ==================== UPDATE (BATCH) ====================

export function useUpdateGlobalTarget() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tahunAjaran,
      semesterAktif,
    }: {
      tahunAjaran: string | null;
      semesterAktif: 1 | 2 | null;
    }) => updateGlobalTargetHafalan(tahunAjaran, semesterAktif),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TARGET_HAFALAN_QUERY_KEY });
      toast.success("Konfigurasi target berhasil diperbarui");
    },
    onError: (error) => {
      console.error("Error updating global targets:", error);
      toast.error(
        "Gagal memperbarui konfigurasi. " +
          (error instanceof Error ? error.message : "")
      );
    },
  });
}
