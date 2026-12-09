"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Calendar, 
  Clock, 
  Award, 
  ArrowRight,
  UserCheck,
  TrendingUp,
} from "lucide-react";
import type { BadalTeacherStats, BadalSessionRecord } from "../types/kehadiran-guru.types";

interface BadalSummaryCardsProps {
  stats: BadalTeacherStats[];
  sessions: BadalSessionRecord[];
}

export function BadalSummaryCards({ stats, sessions }: BadalSummaryCardsProps) {
  const totalSessions = sessions.length;
  
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const thisMonthSessions = sessions.filter((s) => {
    return s.tanggal.getMonth() === currentMonth && s.tanggal.getFullYear() === currentYear;
  }).length;

  const totalBadalTeachers = stats.length;
  const topTeacher = stats.length > 0 && stats[0].totalBadalSessions > 0 ? stats[0] : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Global KPI Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Sesi Badal */}
        <Card className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Total Sesi Badal
            </span>
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {totalSessions}
            </span>
            <span className="text-xs text-muted-foreground font-medium">Sesi</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Akumulasi seluruh sesi yang dibadali
          </p>
        </Card>

        {/* Sesi Bulan Ini */}
        <Card className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Bulan Ini
            </span>
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {thisMonthSessions}
            </span>
            <span className="text-xs text-muted-foreground font-medium">Sesi</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Penugasan aktif bulan berjalan
          </p>
        </Card>

        {/* Total Guru Badal Terdaftar */}
        <Card className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Guru Badal Tetap
            </span>
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {totalBadalTeachers}
            </span>
            <span className="text-xs text-muted-foreground font-medium">Pengajar</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Akun badal terdaftar di sistem
          </p>
        </Card>

        {/* Guru Badal Teraktif */}
        <Card className="rounded-xl border border-border/60 bg-card p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Paling Sering Bertugas
            </span>
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 min-w-0">
            <p className="text-base sm:text-lg font-bold text-foreground truncate">
              {topTeacher ? topTeacher.badalGuruNama : "-"}
            </p>
            <span className="text-xs font-semibold text-primary">
              {topTeacher ? `${topTeacher.totalBadalSessions} kali membadali` : "Belum ada data"}
            </span>
          </div>
        </Card>
      </div>

      {/* 2. Guru Badal Performance Cards (Leaderboard / Roster) */}
      <Card className="rounded-xl border border-border/60 bg-card shadow-xs overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-border/40 bg-muted/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">
              Rekapitulasi Tugas per Guru Badal
            </h3>
          </div>
          <Badge variant="secondary" className="text-xs font-semibold">
            {stats.length} Pengajar Badal
          </Badge>
        </div>

        <div className="p-3.5 sm:p-4">
          {stats.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">
              Belum ada akun Guru Badal tetap yang terdaftar. Tambahkan akun Guru Badal melalui menu Guru.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.map((teacher, idx) => {
                const lastDateStr = teacher.lastSessionDate
                  ? teacher.lastSessionDate.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "Belum pernah";

                return (
                  <div
                    key={teacher.badalGuruId}
                    className="p-3.5 rounded-xl border border-border/60 bg-surface hover:border-primary/40 transition-all flex flex-col justify-between gap-3 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary font-bold text-sm flex items-center justify-center shrink-0 border border-primary/20 overflow-hidden">
                          {teacher.profilePicture ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={teacher.profilePicture}
                              alt={teacher.badalGuruNama}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            teacher.badalGuruNama.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <Link
                            href={`/guru/${teacher.badalGuruId}`}
                            className="text-xs sm:text-sm font-bold text-foreground hover:text-primary transition-colors block truncate"
                          >
                            {teacher.badalGuruNama}
                          </Link>
                          <p className="text-[10px] text-muted-foreground font-mono">
                            NIP: {teacher.badalGuruNip || "-"}
                          </p>
                        </div>
                      </div>

                      <Badge
                        variant="secondary"
                        className="text-[10px] px-1.5 py-0 font-semibold bg-primary/10 text-primary border border-primary/20 shrink-0"
                      >
                        {teacher.program === "T" ? "Takhassus" : "Reguler"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/40 text-center">
                      <div className="p-1.5 rounded-lg bg-muted/40">
                        <span className="text-[10px] text-muted-foreground block">Total Badal</span>
                        <span className="text-sm font-extrabold text-foreground">{teacher.totalBadalSessions} Sesi</span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-primary/5 border border-primary/20">
                        <span className="text-[10px] text-primary block font-medium">Bulan Ini</span>
                        <span className="text-sm font-extrabold text-primary">{teacher.thisMonthSessions} Sesi</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                      <span>Terakhir: <strong className="text-foreground">{lastDateStr}</strong></span>
                      <Link
                        href={`/guru/${teacher.badalGuruId}`}
                        className="text-primary hover:underline font-semibold flex items-center gap-1 text-[11px]"
                      >
                        Riwayat
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
