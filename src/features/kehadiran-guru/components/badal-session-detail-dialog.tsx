"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Calendar, Clock, BookOpen, UserCheck, Users } from "lucide-react";
import type { BadalSessionRecord } from "../types/kehadiran-guru.types";

interface BadalSessionDetailDialogProps {
  session: BadalSessionRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BadalSessionDetailDialog({
  session,
  open,
  onOpenChange,
}: BadalSessionDetailDialogProps) {
  if (!session) return null;

  const formattedDate = session.tanggal.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const formattedTime = session.createdAt.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const records = session.records || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[600px] max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-2xl">
        <DialogHeader className="space-y-1.5 pb-3 border-b border-border/40">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-primary/10 text-primary border border-primary/20 text-xs font-semibold capitalize">
              Sesi {session.sesi}
            </Badge>
            <Badge variant="secondary" className="text-xs font-semibold">
              Program {session.program === "T" ? "Takhassus" : "Reguler"}
            </Badge>
          </div>
          <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
            Rincian Sesi Badal — {session.halaqohNama}
          </DialogTitle>
          <p className="text-xs text-muted-foreground flex items-center gap-2">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              {formattedDate}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-mono">
              <Clock className="h-3.5 w-3.5 text-primary" />
              {formattedTime} WIB
            </span>
          </p>
        </DialogHeader>

        {/* Teachers Overview Card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-muted/30 border border-border/50 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Guru Badal (Pengabsen)
            </span>
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                <UserCheck className="h-3.5 w-3.5" />
              </div>
              <p className="font-bold text-foreground truncate">
                {session.badalGuruNama}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Guru Asli yang Digantikan
            </span>
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-full bg-muted text-muted-foreground flex items-center justify-center font-bold text-xs shrink-0">
                <BookOpen className="h-3.5 w-3.5" />
              </div>
              <p className="font-bold text-foreground truncate">
                {session.guruNama || "Ustadz Asli"}
              </p>
            </div>
          </div>
        </div>

        {/* Attendance Stats Pills */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-muted/30 border border-border/40 text-foreground">
            <span className="text-[10px] font-medium text-muted-foreground block">Hadir</span>
            <span className="text-sm sm:text-base font-extrabold font-mono">{session.hadirCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-muted/30 border border-border/40 text-foreground">
            <span className="text-[10px] font-medium text-muted-foreground block">Sakit</span>
            <span className="text-sm sm:text-base font-extrabold font-mono">{session.sakitCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-muted/30 border border-border/40 text-foreground">
            <span className="text-[10px] font-medium text-muted-foreground block">Izin</span>
            <span className="text-sm sm:text-base font-extrabold font-mono">{session.izinCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-muted/30 border border-border/40 text-foreground">
            <span className="text-[10px] font-medium text-muted-foreground block">Alpa</span>
            <span className="text-sm sm:text-base font-extrabold font-mono">{session.alpaCount}</span>
          </div>
        </div>

        {/* Student List Table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs sm:text-sm font-bold text-foreground flex items-center gap-1.5">
              <Users className="h-4 w-4 text-primary" />
              Daftar Presensi Santri ({records.length} Santri)
            </h4>
          </div>

          <div className="rounded-xl border border-border/60 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="w-10 text-center text-xs py-2.5">No</TableHead>
                  <TableHead className="text-xs py-2.5">ID / Nama Santri</TableHead>
                  <TableHead className="w-24 text-center text-xs py-2.5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-xs py-6 text-muted-foreground">
                      Tidak ada detail absensi santri.
                    </TableCell>
                  </TableRow>
                ) : (
                  records.map((r, i) => {
                    let statusBadgeClass = "bg-muted text-muted-foreground border border-border/60";
                    if (r.status === "Hadir") statusBadgeClass = "bg-primary/10 text-primary border border-primary/20";
                    else if (r.status === "Sakit") statusBadgeClass = "bg-muted text-muted-foreground border border-border/60";
                    else if (r.status === "Izin") statusBadgeClass = "bg-muted text-muted-foreground border border-border/60";
                    else if (r.status === "Alpa") statusBadgeClass = "bg-destructive/10 text-destructive border border-destructive/20";

                    return (
                      <TableRow key={r.santriId || i} className="hover:bg-muted/30">
                        <TableCell className="text-center font-mono text-xs py-2.5 text-muted-foreground">
                          {i + 1}
                        </TableCell>
                        <TableCell className="text-xs py-2.5 font-medium text-foreground">
                          {r.santriNama || r.santriId}
                        </TableCell>
                        <TableCell className="text-center py-2.5">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadgeClass}`}>
                            {r.status}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
