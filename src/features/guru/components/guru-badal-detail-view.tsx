"use client";

import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Clock,
  Calendar,
  BookOpen,
  UserCheck,
  Search,
  Eye,
  TrendingUp,
  Info,
} from "lucide-react";
import type { Guru } from "../types/guru.types";
import { useGuruBadalHistory } from "@/features/kehadiran-guru/hooks/use-badal-history";
import type { BadalSessionRecord } from "@/features/kehadiran-guru/types/kehadiran-guru.types";
import { BadalSessionDetailDialog } from "@/features/kehadiran-guru/components/badal-session-detail-dialog";

interface GuruBadalDetailViewProps {
  guru: Guru;
}

export function GuruBadalDetailView({ guru }: GuruBadalDetailViewProps) {
  const { sessions, stats, isLoading } = useGuruBadalHistory(guru.id);
  const [search, setSearch] = useState("");
  const [activeSession, setActiveSession] = useState<BadalSessionRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const filteredSessions = useMemo(() => {
    if (!search) return sessions;
    const q = search.toLowerCase();
    return sessions.filter(
      (s) =>
        (s.halaqohNama || "").toLowerCase().includes(q) ||
        (s.guruNama || "").toLowerCase().includes(q) ||
        s.sesi.toLowerCase().includes(q)
    );
  }, [sessions, search]);

  const lastDateStr = stats.lastSessionDate
    ? stats.lastSessionDate.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Belum pernah";

  const handleOpenDetail = (session: BadalSessionRecord) => {
    setActiveSession(session);
    setDetailOpen(true);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. Badal Teacher Announcement Card */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h4 className="font-bold text-sm text-foreground">
              Akun Pengajar: Guru Badal
            </h4>
            <p className="text-muted-foreground leading-relaxed">
              Ustadz ini bertugas fleksibel menggantikan guru halaqoh yang berhalangan hadir pada{" "}
              <strong>Program {guru.program === "T" ? "Takhassus" : "Reguler"}</strong>. Akun ini tidak terikat pada satu kelompok halaqoh tetap.
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="bg-primary/10 text-primary border border-primary/20 shrink-0 font-semibold px-2.5 py-1">
          Badal {guru.program === "T" ? "Takhassus" : "Reguler"}
        </Badge>
      </div>

      {/* 2. KPI Metrics Grid for this specific teacher */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Sesi */}
        <Card className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Total Sesi Badal
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {stats.totalSessions}
            </span>
            <span className="text-xs text-muted-foreground">Sesi</span>
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Sepanjang masa penugasan
          </span>
        </Card>

        {/* Sesi Bulan Ini */}
        <Card className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Bulan Ini
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {stats.thisMonthSessions}
            </span>
            <span className="text-xs text-muted-foreground">Sesi</span>
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Keaktifan membadali bulan ini
          </span>
        </Card>

        {/* Halaqoh yang Pernah Digantikan */}
        <Card className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Halaqoh Pernah Digantikan
          </span>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {stats.uniqueHalaqohCount}
            </span>
            <span className="text-xs text-muted-foreground">Kelompok</span>
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Variasi kelompok santri
          </span>
        </Card>

        {/* Terakhir Membadali */}
        <Card className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Terakhir Membadali
          </span>
          <div className="mt-2">
            <span className="text-sm sm:text-base font-bold text-foreground block truncate">
              {lastDateStr}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground mt-1 block">
            Waktu aktivitas terakhir
          </span>
        </Card>
      </div>

      {/* 3. Detailed Session History Table */}
      <Card className="rounded-xl border border-border/60 bg-card shadow-xs overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-border/40 bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">
              Riwayat Penugasan Badal Ustadz {guru.nama}
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari halaqoh, guru asli..."
              className="pl-8 h-8 text-xs bg-background"
            />
          </div>
        </div>

        <div className="w-full">
          <Table className="w-full">
            <TableHeader className="hidden md:table-header-group">
              <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/40">
                <TableHead className="w-10 text-center font-semibold text-xs py-3">No</TableHead>
                <TableHead className="font-semibold text-xs py-3">Tanggal & Waktu</TableHead>
                <TableHead className="font-semibold text-xs py-3">Sesi</TableHead>
                <TableHead className="font-semibold text-xs py-3">Guru Asli yang Digantikan</TableHead>
                <TableHead className="font-semibold text-xs py-3">Halaqoh</TableHead>
                <TableHead className="text-center font-semibold text-xs py-3">Presensi Santri</TableHead>
                <TableHead className="text-right w-24 font-semibold text-xs py-3">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody className="grid grid-cols-1 gap-2.5 p-3.5 sm:p-4 md:p-0 md:table-row-group md:gap-0">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i} className="flex md:table-row animate-pulse">
                    <TableCell colSpan={7} className="h-12 bg-muted/20" />
                  </TableRow>
                ))
              ) : filteredSessions.length === 0 ? (
                <TableRow className="flex md:table-row">
                  <TableCell colSpan={7} className="w-full text-center py-10 text-muted-foreground text-xs">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Clock className="w-5 h-5 text-muted-foreground/50" />
                      <p className="font-semibold text-foreground">Belum Ada Riwayat Sesi Badal</p>
                      <p className="text-[11px]">Ustadz ini belum pernah mengabsen sesi badal di aplikasi mobile.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredSessions.map((s, index) => {
                  const dateStr = s.tanggal.toLocaleDateString("id-ID", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  });
                  const timeStr = s.createdAt.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <TableRow
                      key={s.id}
                      className="flex flex-col p-3 rounded-xl border border-border/60 bg-card/60 shadow-2xs md:table-row md:p-0 md:rounded-none md:border-0 md:border-b md:border-border/40 md:bg-transparent md:shadow-none hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="hidden md:table-cell text-center text-xs text-muted-foreground font-mono py-3">
                        {index + 1}
                      </TableCell>

                      <TableCell className="p-0 md:px-4 md:py-3 border-none">
                        <div className="flex items-center justify-between md:justify-start md:flex-col md:items-start gap-1">
                          <span className="text-xs font-semibold text-foreground">
                            {dateStr}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {timeStr} WIB
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3">
                        <span className="text-xs font-medium text-muted-foreground md:hidden">Sesi:</span>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-semibold text-primary bg-primary/10 border border-primary/20 uppercase">
                          {s.sesi}
                        </Badge>
                      </TableCell>

                      <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3">
                        <span className="text-xs font-medium text-muted-foreground md:hidden">Guru Asli:</span>
                        <span className="text-xs font-bold text-foreground">
                          {s.guruNama}
                        </span>
                      </TableCell>

                      <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3">
                        <span className="text-xs font-medium text-muted-foreground md:hidden">Halaqoh:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-foreground font-medium">
                            {s.halaqohNama}
                          </span>
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            Kelas {s.kelas}
                          </Badge>
                        </div>
                      </TableCell>

                      <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3 md:text-center">
                        <span className="text-xs font-medium text-muted-foreground md:hidden">Kehadiran:</span>
                        <span className="text-xs font-mono font-semibold text-foreground">
                          {s.hadirCount} / {s.totalSantri} Hadir
                        </span>
                      </TableCell>

                      <TableCell className="flex md:table-cell items-center justify-end p-0 md:px-4 md:py-3 pt-2 md:pt-3 border-t border-border/30 md:border-t-0 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenDetail(s)}
                          className="h-7 px-2.5 text-xs text-primary hover:text-primary hover:bg-primary/10 gap-1 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Rincian</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <BadalSessionDetailDialog
          session={activeSession}
          open={detailOpen}
          onOpenChange={setDetailOpen}
        />
      </Card>
    </div>
  );
}
