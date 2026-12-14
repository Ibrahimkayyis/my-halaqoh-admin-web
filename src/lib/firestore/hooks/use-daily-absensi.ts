import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAbsensiByDateRange,
  subscribeAbsensiByDateRange,
} from "@/lib/firestore/queries/kehadiran-santri.queries";
import { subscribeShared } from "@/lib/firestore/shared-listeners";
import type { AbsensiDocData } from "@/features/kehadiran-santri/types/kehadiran-santri.types";

export const DAILY_ABSENSI_QUERY_KEY = ["absensi-by-date"] as const;

/** Format a Date as local YYYY-MM-DD (avoids UTC day-shift bugs). */
export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Shared daily absensi hook used by both /kehadiran-santri and /kehadiran-guru
 * (and across Reguler & Takhassus sections on the same page).
 *
 * - For TODAY: opens ONE ref-counted realtime `onSnapshot` listener (0 parallel `getDocs`).
 * - For PAST/OTHER DATES: executes ONE one-shot `getDocs` cached for 10 minutes (0 listeners).
 * - Never depends on master data lists (guru/halaqoh/santri) so listeners never re-subscribe.
 */
export function useDailyAbsensi(selectedDate: Date, enabled = true) {
  const queryClient = useQueryClient();

  const dateKey = toLocalDateKey(selectedDate);
  const todayKey = toLocalDateKey(new Date());
  const isToday = dateKey === todayKey;

  const { startDate, endDate } = useMemo(() => {
    const [y, m, d] = dateKey.split("-").map(Number);
    const start = new Date(y, m - 1, d, 0, 0, 0, 0);
    const end = new Date(y, m - 1, d, 23, 59, 59, 999);
    return { startDate: start, endDate: end };
  }, [dateKey]);

  const queryKey = useMemo(
    () => [...DAILY_ABSENSI_QUERY_KEY, dateKey] as const,
    [dateKey]
  );

  // Track realtime listener hydration/error state when viewing today
  const [snapshotState, setSnapshotState] = useState<{
    dateKey: string;
    hydrated: boolean;
    error: Error | null;
  }>(() => ({
    dateKey,
    hydrated: queryClient.getQueryData(queryKey) !== undefined,
    error: null,
  }));

  // One-shot query for historical dates; disabled for today (hydrated by shared onSnapshot)
  const {
    data: absensiDocs,
    isLoading: queryLoading,
    error: queryError,
    refetch,
    // queryKey encodes dateKey which uniquely determines startDate/endDate.
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
  } = useQuery({
    queryKey,
    queryFn: () => getAbsensiByDateRange(startDate, endDate),
    staleTime: isToday ? Infinity : 10 * 60 * 1000,
    enabled: enabled && !isToday,
  });

  useEffect(() => {
    if (!enabled || !isToday) return;

    const unsubscribe = subscribeShared<AbsensiDocData[]>(
      `absensi-by-date:${dateKey}`,
      (onData, onError) =>
        subscribeAbsensiByDateRange(startDate, endDate, onData, onError),
      (docs) => {
        queryClient.setQueryData(queryKey, docs);
        setSnapshotState({ dateKey, hydrated: true, error: null });
      },
      (err) => {
        setSnapshotState({ dateKey, hydrated: true, error: err });
      }
    );

    return () => {
      unsubscribe();
    };
  }, [queryClient, queryKey, dateKey, isToday, enabled, startDate, endDate]);

  const isLoading = !enabled
    ? false
    : isToday
      ? absensiDocs === undefined &&
        !(snapshotState.dateKey === dateKey && snapshotState.hydrated)
      : queryLoading;

  const error = isToday
    ? snapshotState.dateKey === dateKey
      ? snapshotState.error
      : null
    : queryError;

  return {
    absensiDocs,
    isLoading,
    error,
    refetch,
    isToday,
    dateKey,
  };
}
