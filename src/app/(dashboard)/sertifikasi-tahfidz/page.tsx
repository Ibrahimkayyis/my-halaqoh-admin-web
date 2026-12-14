"use client";

import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { PageContainer } from "@/components/layout/page-container";
import {
  SertifikasiFilterBar,
  type TimeFilterPreset,
} from "@/features/sertifikasi/components/sertifikasi-filter-bar";
import { SertifikasiTable } from "@/features/sertifikasi/components/sertifikasi-table";
import { SertifikasiScheduleDialog } from "@/features/sertifikasi/components/sertifikasi-schedule-dialog";
import { SertifikasiRejectDialog } from "@/features/sertifikasi/components/sertifikasi-reject-dialog";
import { SertifikasiGradingDialog } from "@/features/sertifikasi/components/sertifikasi-grading-dialog";
import { SertifikasiDetailDialog } from "@/features/sertifikasi/components/sertifikasi-detail-dialog";
import { KelolaPengujiDialog } from "@/features/sertifikasi/components/kelola-penguji-dialog";
import { SertifikasiReportDialog } from "@/features/sertifikasi/components/sertifikasi-report-dialog";
import { useGetSertifikasi } from "@/features/sertifikasi/hooks/use-sertifikasi";
import type { SertifikasiTahfidz } from "@/features/sertifikasi/types/sertifikasi.types";
import { Award, UserCheck, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  TablePagination,
  DEFAULT_TABLE_PAGE_SIZE,
} from "@/components/ui/table-pagination";

function getDateRange(
  preset: TimeFilterPreset,
  customDate: string,
  customStartDate: string,
  customEndDate: string
): { start: Date; end: Date } | null {
  if (preset === "all") return null;

  const now = new Date();

  if (preset === "today") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (preset === "7days") {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (preset === "30days") {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    start.setHours(0, 0, 0, 0);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (preset === "thisMonth") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { start, end };
  }

  if (preset === "customDate") {
    if (!customDate) return null;
    const parts = customDate.split("-").map(Number);
    if (parts.length !== 3) return null;
    const start = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
    const end = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999);
    return { start, end };
  }

  if (preset === "customRange") {
    if (!customStartDate || !customEndDate) return null;
    const sParts = customStartDate.split("-").map(Number);
    const eParts = customEndDate.split("-").map(Number);
    if (sParts.length !== 3 || eParts.length !== 3) return null;
    const start = new Date(sParts[0], sParts[1] - 1, sParts[2], 0, 0, 0, 0);
    const end = new Date(eParts[0], eParts[1] - 1, eParts[2], 23, 59, 59, 999);
    return { start, end };
  }

  return null;
}

export default function SertifikasiTahfidzPage() {
  const { t } = useTranslation(["sertifikasi", "common"]);

  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);
  const sevenDaysAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0];
  }, []);

  // Filter States
  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState("semua");
  const [selectedKelas, setSelectedKelas] = useState("semua");
  const [selectedProgram, setSelectedProgram] = useState("semua");
  const [timePreset, setTimePreset] = useState<TimeFilterPreset>("all");
  const [customDate, setCustomDate] = useState(todayStr);
  const [customStartDate, setCustomStartDate] = useState(sevenDaysAgoStr);
  const [customEndDate, setCustomEndDate] = useState(todayStr);
  const [currentPage, setCurrentPage] = useState(1);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };
  const handleStatusChange = (val: string) => {
    setActiveStatus(val);
    setCurrentPage(1);
  };
  const handleKelasChange = (val: string) => {
    setSelectedKelas(val);
    setCurrentPage(1);
  };
  const handleProgramChange = (val: string) => {
    setSelectedProgram(val);
    setCurrentPage(1);
  };
  const handleTimePresetChange = (val: TimeFilterPreset) => {
    setTimePreset(val);
    setCurrentPage(1);
  };
  const handleCustomDateChange = (val: string) => {
    setCustomDate(val);
    setCurrentPage(1);
  };
  const handleCustomStartDateChange = (val: string) => {
    setCustomStartDate(val);
    setCurrentPage(1);
  };
  const handleCustomEndDateChange = (val: string) => {
    setCustomEndDate(val);
    setCurrentPage(1);
  };


  // Dialog States & Selected Item
  const [selectedItem, setSelectedItem] = useState<SertifikasiTahfidz | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [gradingOpen, setGradingOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [managePengujiOpen, setManagePengujiOpen] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  // Queries
  const { data: sertifikasiList = [], isLoading } = useGetSertifikasi();

  // Status Counts for Tabs
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      pending: 0,
      scheduled: 0,
      passed: 0,
      failed: 0,
      rejected: 0,
    };
    for (const item of sertifikasiList) {
      if (counts[item.status] !== undefined) {
        counts[item.status]++;
      }
    }
    return counts;
  }, [sertifikasiList]);

  const dateRange = useMemo(
    () => getDateRange(timePreset, customDate, customStartDate, customEndDate),
    [timePreset, customDate, customStartDate, customEndDate]
  );

  // Client-side filtering logic
  const filteredList = useMemo(() => {
    return sertifikasiList.filter((item) => {
      // 1. Filter by Active Tab Status
      if (activeStatus !== "semua" && item.status !== activeStatus) {
        return false;
      }

      // 2. Filter by search (Nama or NIS)
      if (search) {
        const queryVal = search.toLowerCase();
        const matchNama = item.santriNama.toLowerCase().includes(queryVal);
        const matchNis = item.nis.includes(queryVal);
        if (!matchNama && !matchNis) return false;
      }

      // 3. Filter by Kelas
      if (selectedKelas !== "semua" && item.kelas !== selectedKelas) {
        return false;
      }

      // 4. Filter by Program
      if (selectedProgram !== "semua" && item.program !== selectedProgram) {
        return false;
      }

      // 5. Filter by Time / Date Range
      if (dateRange) {
        const { start, end } = dateRange;
        const dCreated = item.createdAt?.toDate ? item.createdAt.toDate() : null;
        const dUjian = item.tanggalUjian?.toDate ? item.tanggalUjian.toDate() : null;
        const dCompleted = item.completedAt?.toDate ? item.completedAt.toDate() : null;

        const inRange = [dCreated, dUjian, dCompleted].some((d) => {
          if (!d) return false;
          const time = d.getTime();
          return time >= start.getTime() && time <= end.getTime();
        });

        if (!inRange) return false;
      }

      return true;
    });
  }, [sertifikasiList, activeStatus, search, selectedKelas, selectedProgram, dateRange]);

  // Pagination (max 25 rows per page)
  const totalPages = Math.max(
    1,
    Math.ceil(filteredList.length / DEFAULT_TABLE_PAGE_SIZE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = useMemo(() => {
    const startIdx = (safePage - 1) * DEFAULT_TABLE_PAGE_SIZE;
    return filteredList.slice(startIdx, startIdx + DEFAULT_TABLE_PAGE_SIZE);
  }, [filteredList, safePage]);

  // Handlers for Table Actions
  const handleApproveClick = (item: SertifikasiTahfidz) => {
    setSelectedItem(item);
    setScheduleOpen(true);
  };

  const handleRejectClick = (item: SertifikasiTahfidz) => {
    setSelectedItem(item);
    setRejectOpen(true);
  };

  const handleGradeClick = (item: SertifikasiTahfidz) => {
    setSelectedItem(item);
    setGradingOpen(true);
  };

  const handleDetailClick = (item: SertifikasiTahfidz) => {
    setSelectedItem(item);
    setDetailOpen(true);
  };

  return (
    <PageContainer>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
            <Award className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                {t("sertifikasi:title", "Sertifikasi Tahfidz")}
              </h1>
              <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 gap-1.5 text-[11px] font-medium py-0.5 shrink-0 hidden xs:inline-flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Live Real-time</span>
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {t("sertifikasi:subtitle", "Kelola pendaftaran, jadwal, dan penilaian ujian sertifikasi 1 juz santri")}
            </p>
          </div>
        </div>

        {/* Actions: Kelola Penguji & Buat Laporan PDF */}
        <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setManagePengujiOpen(true)}
            className="w-full xs:w-auto h-10 sm:h-9 shrink-0 gap-2 cursor-pointer shadow-xs border-border hover:bg-muted/60"
          >
            <UserCheck className="h-4 w-4 text-primary" />
            <span>{t("sertifikasi:managePenguji.headerBtn", "Kelola Penguji")}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => setReportDialogOpen(true)}
            className="w-full xs:w-auto h-10 sm:h-9 px-4 text-xs font-semibold gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>{t("sertifikasi:report.generateButton", "Buat Laporan PDF")}</span>
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <SertifikasiFilterBar
        search={search}
        setSearch={handleSearchChange}
        activeStatus={activeStatus}
        setActiveStatus={handleStatusChange}
        selectedKelas={selectedKelas}
        setSelectedKelas={handleKelasChange}
        selectedProgram={selectedProgram}
        setSelectedProgram={handleProgramChange}
        timePreset={timePreset}
        setTimePreset={handleTimePresetChange}
        customDate={customDate}
        setCustomDate={handleCustomDateChange}
        customStartDate={customStartDate}
        setCustomStartDate={handleCustomStartDateChange}
        customEndDate={customEndDate}
        setCustomEndDate={handleCustomEndDateChange}
        statusCounts={statusCounts}
        filteredCount={filteredList.length}
        totalCount={sertifikasiList.length}
      />


      {/* Main Table */}
      <SertifikasiTable
        data={paginatedList}
        isLoading={isLoading}
        onApprove={handleApproveClick}
        onReject={handleRejectClick}
        onGrade={handleGradeClick}
        onDetail={handleDetailClick}
      />

      {/* Pagination (max 25 items per page) */}
      {!isLoading && (
        <TablePagination
          currentPage={safePage}
          totalItems={filteredList.length}
          pageSize={DEFAULT_TABLE_PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemLabel="pengajuan"
        />
      )}

      {/* Dialogs — conditionally mounted to avoid eager listeners & queries when closed */}
      {scheduleOpen && (
        <SertifikasiScheduleDialog
          open={scheduleOpen}
          onOpenChange={setScheduleOpen}
          item={selectedItem}
        />
      )}

      {rejectOpen && (
        <SertifikasiRejectDialog
          open={rejectOpen}
          onOpenChange={setRejectOpen}
          item={selectedItem}
        />
      )}

      {gradingOpen && (
        <SertifikasiGradingDialog
          open={gradingOpen}
          onOpenChange={setGradingOpen}
          item={selectedItem}
        />
      )}

      {detailOpen && (
        <SertifikasiDetailDialog
          open={detailOpen}
          onOpenChange={setDetailOpen}
          item={selectedItem}
        />
      )}

      {managePengujiOpen && (
        <KelolaPengujiDialog
          open={managePengujiOpen}
          onOpenChange={setManagePengujiOpen}
        />
      )}

      {reportDialogOpen && (
        <SertifikasiReportDialog
          open={reportDialogOpen}
          onOpenChange={setReportDialogOpen}
        />
      )}
    </PageContainer>
  );
}
