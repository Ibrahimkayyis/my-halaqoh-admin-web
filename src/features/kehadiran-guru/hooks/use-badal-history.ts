import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getBadalSessions,
  subscribeBadalSessions,
  subscribeBadalSessionsByGuruId,
} from "@/lib/firestore/queries/badal.queries";
import { useGetGuru } from "@/features/guru/hooks/use-guru";
import { useGetHalaqoh } from "@/features/halaqoh/hooks/use-halaqoh";
import type {
  BadalSessionRecord,
  BadalTeacherStats,
} from "../types/kehadiran-guru.types";

export const BADAL_HISTORY_QUERY_KEY = ["badal-history"];

/**
 * Hook to retrieve all badal sessions and aggregate statistics across all Guru Badal.
 */
export function useBadalHistory() {
  const queryClient = useQueryClient();
  const { data: guruList = [], isLoading: guruLoading } = useGetGuru();
  const { data: halaqohList = [], isLoading: halaqohLoading } = useGetHalaqoh();

  const {
    data: rawSessions = [],
    isLoading: sessionsLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: BADAL_HISTORY_QUERY_KEY,
    queryFn: getBadalSessions,
    staleTime: 60000,
  });

  // Realtime subscription
  useEffect(() => {
    const unsubscribe = subscribeBadalSessions((data) => {
      queryClient.setQueryData(BADAL_HISTORY_QUERY_KEY, data);
    });
    return () => unsubscribe();
  }, [queryClient]);

  // Lookup maps
  const guruMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of guruList) {
      map.set(g.id, g.nama);
    }
    return map;
  }, [guruList]);

  const halaqohMap = useMemo(() => {
    const map = new Map<string, { nama: string; kelas: string; program: "R" | "T" }>();
    for (const h of halaqohList) {
      map.set(h.id, { nama: h.nama, kelas: h.kelas, program: h.program });
    }
    return map;
  }, [halaqohList]);

  // Enriched sessions with teacher names and halaqoh names
  const enrichedSessions = useMemo<BadalSessionRecord[]>(() => {
    return rawSessions.map((session) => {
      const hInfo = halaqohMap.get(session.halaqohId);
      const originalGuruNama = guruMap.get(session.guruId) || "Guru Asli";

      return {
        ...session,
        halaqohNama: hInfo?.nama ?? session.halaqohNama ?? "Halaqoh",
        kelas: hInfo?.kelas ?? session.kelas ?? "-",
        program: hInfo?.program ?? session.program ?? "R",
        guruNama: originalGuruNama,
      };
    });
  }, [rawSessions, halaqohMap, guruMap]);

  // Aggregate stats per Guru Badal
  const badalTeacherStats = useMemo<BadalTeacherStats[]>(() => {
    const badalGurus = guruList.filter((g) => g.isBadal === true);
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const statsMap = new Map<string, BadalTeacherStats>();

    // Initialize map for all known badal teachers
    for (const bg of badalGurus) {
      statsMap.set(bg.id, {
        badalGuruId: bg.id,
        badalGuruNama: bg.nama,
        badalGuruNip: bg.nip,
        program: bg.program,
        profilePicture: bg.profilePicture,
        totalBadalSessions: 0,
        thisMonthSessions: 0,
        lastSessionDate: null,
        halaqohSubstitutedList: [],
      });
    }

    // Populate from sessions
    for (const s of enrichedSessions) {
      let stat = statsMap.get(s.badalGuruId);
      if (!stat) {
        stat = {
          badalGuruId: s.badalGuruId,
          badalGuruNama: s.badalGuruNama,
          totalBadalSessions: 0,
          thisMonthSessions: 0,
          lastSessionDate: null,
          halaqohSubstitutedList: [],
        };
        statsMap.set(s.badalGuruId, stat);
      }

      stat.totalBadalSessions++;

      const sDate = s.tanggal;
      if (sDate.getMonth() === currentMonth && sDate.getFullYear() === currentYear) {
        stat.thisMonthSessions++;
      }

      if (!stat.lastSessionDate || s.createdAt.getTime() > stat.lastSessionDate.getTime()) {
        stat.lastSessionDate = s.createdAt;
      }

      const hName = s.halaqohNama || "Halaqoh";
      if (!stat.halaqohSubstitutedList.includes(hName)) {
        stat.halaqohSubstitutedList.push(hName);
      }
    }

    // Sort by total sessions descending
    return Array.from(statsMap.values()).sort(
      (a, b) => b.totalBadalSessions - a.totalBadalSessions
    );
  }, [guruList, enrichedSessions]);

  return {
    sessions: enrichedSessions,
    badalTeacherStats,
    isLoading: sessionsLoading || guruLoading || halaqohLoading,
    error,
    refetch,
  };
}

/**
 * Hook specifically for a single Guru Badal's detail page.
 */
export function useGuruBadalHistory(badalGuruId: string) {
  const queryClient = useQueryClient();
  const { data: halaqohList = [] } = useGetHalaqoh();
  const { data: guruList = [] } = useGetGuru();

  const queryKey = useMemo(() => ["badal-history-guru", badalGuruId], [badalGuruId]);

  const { data: rawSessions = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const all = await getBadalSessions();
      return all.filter((s) => s.badalGuruId === badalGuruId);
    },
    enabled: !!badalGuruId,
  });

  useEffect(() => {
    if (!badalGuruId) return;
    const unsubscribe = subscribeBadalSessionsByGuruId(badalGuruId, (list) => {
      queryClient.setQueryData(queryKey, list);
    });
    return () => unsubscribe();
  }, [queryClient, queryKey, badalGuruId]);

  // Lookup maps
  const guruMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of guruList) map.set(g.id, g.nama);
    return map;
  }, [guruList]);

  const halaqohMap = useMemo(() => {
    const map = new Map<string, { nama: string; kelas: string; program: "R" | "T" }>();
    for (const h of halaqohList) map.set(h.id, { nama: h.nama, kelas: h.kelas, program: h.program });
    return map;
  }, [halaqohList]);

  const sessions = useMemo<BadalSessionRecord[]>(() => {
    return rawSessions.map((session) => {
      const hInfo = halaqohMap.get(session.halaqohId);
      const originalGuruNama = guruMap.get(session.guruId) || "Guru Asli";

      return {
        ...session,
        halaqohNama: hInfo?.nama ?? session.halaqohNama ?? "Halaqoh",
        kelas: hInfo?.kelas ?? session.kelas ?? "-",
        program: hInfo?.program ?? session.program ?? "R",
        guruNama: originalGuruNama,
      };
    });
  }, [rawSessions, halaqohMap, guruMap]);

  // Stats calculation
  const stats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let thisMonthCount = 0;
    const halaqohs = new Set<string>();

    for (const s of sessions) {
      if (s.tanggal.getMonth() === currentMonth && s.tanggal.getFullYear() === currentYear) {
        thisMonthCount++;
      }
      if (s.halaqohNama) halaqohs.add(s.halaqohNama);
    }

    return {
      totalSessions: sessions.length,
      thisMonthSessions: thisMonthCount,
      uniqueHalaqohCount: halaqohs.size,
      lastSessionDate: sessions.length > 0 ? sessions[0].createdAt : null,
    };
  }, [sessions]);

  return {
    sessions,
    stats,
    isLoading,
  };
}
