"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { 
  Search, 
  Calendar, 
  Clock, 
  BookOpen, 
  UserCheck, 
  Eye, 
  Users,
  Filter
} from "lucide-react";
import type { BadalSessionRecord, BadalTeacherStats } from "../types/kehadiran-guru.types";
import { BadalSessionDetailDialog } from "./badal-session-detail-dialog";

interface BadalHistoryTableProps {
  sessions: BadalSessionRecord[];
  badalTeachers: BadalTeacherStats[];
  isLoading?: boolean;
}

export function BadalHistoryTable({
  sessions,
  badalTeachers,
  isLoading = false,
}: BadalHistoryTableProps) {
  const [search, setSearch] = useState("");
  const [selectedBadalGuruId, setSelectedBadalGuruId] = useState("all");
  const [selectedProgram, setSelectedProgram] = useState("all");
  const [selectedSesi, setSelectedSesi] = useState("all");

  const [activeSession, setActiveSession] = useState<BadalSessionRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Filtered Sessions
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      // 1. Search filter
      if (search) {
        const q = search.toLowerCase();
        const matchHalaqoh = (s.halaqohNama || "").toLowerCase().includes(q);
        const matchBadal = s.badalGuruNama.toLowerCase().includes(q);
        const matchGuruAsli = (s.guruNama || "").toLowerCase().includes(q);
        if (!matchHalaqoh && !matchBadal && !matchGuruAsli) return false;
      }

      // 2. Badal Teacher Filter
      if (selectedBadalGuruId !== "all" && s.badalGuruId !== selectedBadalGuruId) {
        return false;
      }

      // 3. Program Filter
      if (selectedProgram !== "all" && s.program !== selectedProgram) {
        return false;
      }

      // 4. Sesi Filter
      if (selectedSesi !== "all" && s.sesi !== selectedSesi) {
        return false;
      }

      return true;
    });
  }, [sessions, search, selectedBadalGuruId, selectedProgram, selectedSesi]);

  const handleOpenDetail = (session: BadalSessionRecord) => {
    setActiveSession(session);
    setDetailOpen(true);
  };

  return (
    <Card className="rounded-xl border border-border/60 bg-card shadow-xs overflow-hidden">
      {/* Header & Filter Bar */}
      <div className="p-3.5 sm:p-5 border-b border-border/40 bg-muted/20 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-sm sm:text-base font-bold text-foreground">
              Riwayat Log Sesi Badal
            </h3>
            <p className="text-xs text-muted-foreground">
              Daftar seluruh sesi halaqoh yang dipimpin oleh Guru Badal
            </p>
          </div>
          <Badge variant="secondary" className="self-start sm:self-auto text-xs font-semibold">
            {filteredSessions.length} dari {sessions.length} Sesi
          </Badge>
        </div>

        {/* Filters Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari halaqoh, guru..."
              className="pl-8 h-8 text-xs bg-background"
            />
          </div>

          {/* Filter Guru Badal */}
          <Select value={selectedBadalGuruId} onValueChange={(val) => setSelectedBadalGuruId(val || "all")}>
            <SelectTrigger className="h-8 text-xs bg-background">
              <SelectValue placeholder="Semua Guru Badal">
                {selectedBadalGuruId === "all"
                  ? "Semua Guru Badal"
                  : badalTeachers.find((b) => b.badalGuruId === selectedBadalGuruId)?.badalGuruNama || "Guru Badal"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Guru Badal</SelectItem>
              {badalTeachers.map((b) => (
                <SelectItem key={b.badalGuruId} value={b.badalGuruId}>
                  {b.badalGuruNama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Filter Program */}
          <Select value={selectedProgram} onValueChange={(val) => setSelectedProgram(val || "all")}>
            <SelectTrigger className="h-8 text-xs bg-background">
              <SelectValue placeholder="Semua Program">
                {selectedProgram === "all"
                  ? "Semua Program"
                  : selectedProgram === "T"
                  ? "Takhassus"
                  : "Reguler"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Program</SelectItem>
              <SelectItem value="R">Program Reguler</SelectItem>
              <SelectItem value="T">Program Takhassus</SelectItem>
            </SelectContent>
          </Select>

          {/* Filter Sesi */}
          <Select value={selectedSesi} onValueChange={(val) => setSelectedSesi(val || "all")}>
            <SelectTrigger className="h-8 text-xs bg-background">
              <SelectValue placeholder="Semua Sesi">
                {selectedSesi === "all" ? "Semua Sesi" : `Sesi ${selectedSesi}`}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Sesi</SelectItem>
              <SelectItem value="shubuh">Sesi Shubuh</SelectItem>
              <SelectItem value="dhuha">Sesi Dhuha</SelectItem>
              <SelectItem value="siang">Sesi Siang</SelectItem>
              <SelectItem value="ashar">Sesi Ashar</SelectItem>
              <SelectItem value="maghrib">Sesi Maghrib</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <div className="w-full">
        <Table className="w-full">
          <TableHeader className="hidden md:table-header-group">
            <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/40">
              <TableHead className="w-10 text-center font-semibold text-xs py-3">No</TableHead>
              <TableHead className="font-semibold text-xs py-3">Waktu & Sesi</TableHead>
              <TableHead className="font-semibold text-xs py-3">Guru Badal (Pengabsen)</TableHead>
              <TableHead className="font-semibold text-xs py-3">Guru Asli Digantikan</TableHead>
              <TableHead className="font-semibold text-xs py-3">Halaqoh</TableHead>
              <TableHead className="w-28 text-center font-semibold text-xs py-3">Presensi Santri</TableHead>
              <TableHead className="text-right w-24 font-semibold text-xs py-3">Aksi</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="grid grid-cols-1 gap-2.5 p-3.5 sm:p-4 md:p-0 md:table-row-group md:gap-0">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i} className="flex md:table-row animate-pulse">
                  <TableCell colSpan={7} className="h-14 bg-muted/20" />
                </TableRow>
              ))
            ) : filteredSessions.length === 0 ? (
              <TableRow className="flex md:table-row">
                <TableCell colSpan={7} className="w-full text-center py-12 text-muted-foreground text-xs">
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <UserCheck className="w-6 h-6 text-muted-foreground/40" />
                    <p className="font-semibold text-foreground">Tidak Ada Riwayat Badal</p>
                    <p className="text-[11px]">Belum ada sesi absensi halaqoh yang dijalankan oleh guru badal.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredSessions.map((session, index) => {
                const dateStr = session.tanggal.toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                });
                const timeStr = session.createdAt.toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <TableRow
                    key={session.id}
                    className="flex flex-col p-3.5 rounded-xl border border-border/60 bg-card/60 shadow-2xs md:table-row md:p-0 md:rounded-none md:border-0 md:border-b md:border-border/40 md:bg-transparent md:shadow-none hover:bg-muted/30 transition-colors"
                  >
                    {/* Index */}
                    <TableCell className="hidden md:table-cell text-center text-xs text-muted-foreground font-mono py-3">
                      {index + 1}
                    </TableCell>

                    {/* Waktu & Sesi */}
                    <TableCell className="p-0 md:px-4 md:py-3 border-none">
                      <div className="flex items-center justify-between md:justify-start md:flex-col md:items-start gap-1">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-semibold text-primary bg-primary/10 border border-primary/20 uppercase">
                            {session.sesi}
                          </Badge>
                          <span className="text-xs font-semibold text-foreground">
                            {dateStr}
                          </span>
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {timeStr} WIB
                        </span>
                      </div>
                    </TableCell>

                    {/* Guru Badal */}
                    <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3 pt-2 md:pt-3 border-t border-border/30 md:border-t-0">
                      <span className="text-xs font-medium text-muted-foreground md:hidden">Guru Badal:</span>
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px] shrink-0">
                          <UserCheck className="w-3 h-3" />
                        </div>
                        <span className="text-xs font-bold text-foreground">
                          {session.badalGuruNama}
                        </span>
                      </div>
                    </TableCell>

                    {/* Guru Asli Digantikan */}
                    <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3">
                      <span className="text-xs font-medium text-muted-foreground md:hidden">Guru Asli:</span>
                      <span className="text-xs text-foreground font-medium">
                        {session.guruNama || "Ustadz Asli"}
                      </span>
                    </TableCell>

                    {/* Halaqoh & Program */}
                    <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3">
                      <span className="text-xs font-medium text-muted-foreground md:hidden">Halaqoh:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-foreground">
                          {session.halaqohNama}
                        </span>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          Kelas {session.kelas}
                        </Badge>
                      </div>
                    </TableCell>

                    {/* Presensi Santri */}
                    <TableCell className="flex md:table-cell items-center justify-between p-0 md:px-4 md:py-3 md:text-center">
                      <span className="text-xs font-medium text-muted-foreground md:hidden">Kehadiran:</span>
                      <span className="text-xs font-mono font-semibold text-foreground">
                        {session.hadirCount} / {session.totalSantri} Hadir
                      </span>
                    </TableCell>

                    {/* Aksi */}
                    <TableCell className="flex md:table-cell items-center justify-end p-0 md:px-4 md:py-3 pt-2 md:pt-3 border-t border-border/30 md:border-t-0 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenDetail(session)}
                        className="h-7 px-2.5 text-xs text-primary hover:text-primary hover:bg-primary/10 gap-1 rounded-lg cursor-pointer"
                        title="Lihat Rincian Sesi"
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

      {/* Detail Dialog */}
      <BadalSessionDetailDialog
        session={activeSession}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </Card>
  );
}
