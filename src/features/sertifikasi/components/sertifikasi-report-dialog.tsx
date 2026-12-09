"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { pdf } from "@react-pdf/renderer";
import {
  FileText,
  Calendar as CalendarIcon,
  Download,
  Loader2,
  AlertCircle,
  Eye,
  ArrowLeft,
  Clock,
  ChevronLeft,
  ChevronRight,
  Check,
  Filter,
  Info,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  clampEndDateToToday,
  getWeeksInMonth,
  toLocalDateKey,
} from "@/lib/utils/schedule-helper";
import { useSertifikasiReport } from "../hooks/use-sertifikasi-report";
import { SertifikasiReportPDF } from "./sertifikasi-report-pdf";
import type {
  SertifikasiJenjangFilter,
  SertifikasiProgramFilter,
  SertifikasiReportRangeMode,
} from "../types/sertifikasi.types";

interface SertifikasiReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

interface MonthYearPickerProps {
  month: number;
  year: number;
  onSelect: (month: number, year: number) => void;
}

function MonthYearPicker({ month, year, onSelect }: MonthYearPickerProps) {
  const [currentYear, setCurrentYear] = useState<number>(year);

  return (
    <div className="p-2.5 bg-muted/20 border border-border/50 rounded-xl space-y-2">
      <div className="flex items-center justify-between px-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => setCurrentYear((prev) => prev - 1)}
          aria-label="Tahun sebelumnya"
          className="h-6 w-6 rounded-md hover:bg-background border border-transparent hover:border-border/40 cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>

        <span className="font-bold text-xs text-foreground tracking-tight">
          {currentYear}
        </span>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => setCurrentYear((prev) => prev + 1)}
          aria-label="Tahun berikutnya"
          className="h-6 w-6 rounded-md hover:bg-background border border-transparent hover:border-border/40 cursor-pointer"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-1">
        {SHORT_MONTH_NAMES.map((mName, idx) => {
          const mNum = idx + 1;
          const isSelected = month === mNum && year === currentYear;

          return (
            <button
              key={mName}
              type="button"
              onClick={() => onSelect(mNum, currentYear)}
              className={`h-7 rounded-md text-[11px] font-semibold transition-all select-none cursor-pointer ${
                isSelected
                  ? "bg-primary text-primary-foreground font-bold shadow-xs scale-[0.98]"
                  : "bg-surface text-foreground hover:bg-accent/80 hover:text-accent-foreground border border-border/40"
              }`}
            >
              {mName}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SertifikasiReportDialog({
  open,
  onOpenChange,
}: SertifikasiReportDialogProps) {
  const { t } = useTranslation(["sertifikasi", "common"]);

  const now = useMemo(() => new Date(), []);
  const [programFilter, setProgramFilter] =
    useState<SertifikasiProgramFilter>("all");
  const [jenjangFilter, setJenjangFilter] =
    useState<SertifikasiJenjangFilter>("all");
  const [rangeMode, setRangeMode] =
    useState<SertifikasiReportRangeMode>("monthly");
  const [selectedMonth, setSelectedMonth] = useState<number>(
    now.getMonth() + 1
  );
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedWeek, setSelectedWeek] = useState<number>(1);

  const defaultCustomDates = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 30);
    return {
      startStr: toLocalDateKey(start),
      endStr: toLocalDateKey(end),
    };
  }, []);

  const [customStartStr, setCustomStartStr] = useState<string>(
    defaultCustomDates.startStr
  );
  const [customEndStr, setCustomEndStr] = useState<string>(
    defaultCustomDates.endStr
  );

  const [viewMode, setViewMode] = useState<"form" | "preview">("form");
  const [actionType, setActionType] = useState<"download" | "preview" | null>(
    null
  );
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [shouldFetch, setShouldFetch] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);

  const availableWeeks = useMemo(
    () => getWeeksInMonth(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  useEffect(() => {
    return () => {
      if (previewBlobUrl) {
        URL.revokeObjectURL(previewBlobUrl);
      }
    };
  }, [previewBlobUrl]);

  const invalidatePreview = useCallback(() => {
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
      setPreviewBlobUrl(null);
    }
  }, [previewBlobUrl]);

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      if (!newOpen) {
        if (previewBlobUrl) {
          URL.revokeObjectURL(previewBlobUrl);
          setPreviewBlobUrl(null);
        }
        setViewMode("form");
        setActionType(null);
        setIsGenerating(false);
        setShouldFetch(false);
        setErrorMessage(null);
      }
      onOpenChange(newOpen);
    },
    [previewBlobUrl, onOpenChange]
  );

  const {
    parsedStartDate,
    parsedEndDate,
    effectiveEndDate,
    isClampedToToday,
    isFutureRange,
    periodLabel,
  } = useMemo(() => {
    let start: Date | null = null;
    let end: Date | null = null;
    let label = "";

    if (rangeMode === "monthly") {
      start = new Date(selectedYear, selectedMonth - 1, 1, 0, 0, 0, 0);
      end = new Date(selectedYear, selectedMonth, 0, 23, 59, 59, 999);
      label = `Bulanan: ${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`;
    } else if (rangeMode === "weekly") {
      const weekObj =
        availableWeeks.find((w) => w.weekIndex === selectedWeek) ??
        availableWeeks[0];
      if (weekObj) {
        start = weekObj.startDate;
        end = weekObj.endDate;
        label = `Pekanan: ${weekObj.label}`;
      } else {
        label = "Pekanan";
      }
    } else if (customStartStr && customEndStr) {
      const [sy, sm, sd] = customStartStr.split("-").map(Number);
      const [ey, em, ed] = customEndStr.split("-").map(Number);
      start = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
      end = new Date(ey, em - 1, ed, 23, 59, 59, 999);
      label = `Kustom: ${customStartStr} s/d ${customEndStr}`;
    } else {
      label = "Kustom";
    }

    if (!start || !end) {
      return {
        parsedStartDate: null,
        parsedEndDate: null,
        effectiveEndDate: null,
        isClampedToToday: false,
        isFutureRange: false,
        periodLabel: label,
      };
    }

    const clamped = clampEndDateToToday(start, end);
    return {
      parsedStartDate: start,
      parsedEndDate: end,
      effectiveEndDate: clamped.effectiveEndDate,
      isClampedToToday: clamped.isClampedToToday,
      isFutureRange: clamped.isFutureRange,
      periodLabel: label,
    };
  }, [
    rangeMode,
    selectedMonth,
    selectedYear,
    selectedWeek,
    availableWeeks,
    customStartStr,
    customEndStr,
  ]);

  const validationError = useMemo(() => {
    if (!parsedStartDate || !parsedEndDate) {
      return "Silakan tentukan tanggal mulai dan tanggal selesai laporan.";
    }
    if (parsedStartDate > parsedEndDate) {
      return "Tanggal mulai harus sebelum atau sama dengan tanggal selesai.";
    }
    if (isFutureRange) {
      return "Rentang tanggal yang dipilih belum dimulai (melewati hari ini).";
    }
    const diffMs = Math.abs(
      parsedEndDate.getTime() - parsedStartDate.getTime()
    );
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays > 180) {
      return "Rentang waktu maksimal adalah 6 bulan (180 hari).";
    }
    return null;
  }, [parsedStartDate, parsedEndDate, isFutureRange]);

  const { reportData, isLoading: isDataLoading } = useSertifikasiReport(
    parsedStartDate,
    parsedEndDate,
    programFilter,
    jenjangFilter,
    rangeMode,
    periodLabel,
    shouldFetch
  );

  const buildFilename = useCallback(() => {
    const startKey = parsedStartDate
      ? toLocalDateKey(parsedStartDate)
      : "start";
    const endKey = effectiveEndDate ? toLocalDateKey(effectiveEndDate) : "end";
    const progSlug =
      programFilter === "R"
        ? "Reguler"
        : programFilter === "T"
          ? "Takhassus"
          : "Semua_Program";
    const jenjangSlug =
      jenjangFilter === "SMP"
        ? "SMP"
        : jenjangFilter === "SMA"
          ? "SMA"
          : "SMP_SMA";
    return `Laporan_Sertifikasi_Tahfidz_${progSlug}_${jenjangSlug}_${startKey}_s-d_${endKey}.pdf`;
  }, [parsedStartDate, effectiveEndDate, programFilter, jenjangFilter]);

  const handleStartProcess = (type: "download" | "preview") => {
    if (validationError) return;

    if (type === "preview" && previewBlobUrl && viewMode === "form") {
      setViewMode("preview");
      return;
    }

    setErrorMessage(null);
    setActionType(type);
    setIsGenerating(true);
    setShouldFetch(true);
  };

  useEffect(() => {
    if (
      shouldFetch &&
      !isDataLoading &&
      reportData &&
      isGenerating &&
      actionType
    ) {
      const processPdf = async () => {
        try {
          const logoUrl = "/images/my_halaqoh_logo_new.png";
          const doc = (
            <SertifikasiReportPDF reportData={reportData} logoUrl={logoUrl} />
          );
          const asBlob = await pdf(doc).toBlob();
          const url = URL.createObjectURL(asBlob);

          if (actionType === "download") {
            const link = document.createElement("a");
            link.href = url;
            link.download = buildFilename();
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            handleOpenChange(false);
          } else if (actionType === "preview") {
            if (previewBlobUrl) {
              URL.revokeObjectURL(previewBlobUrl);
            }
            setPreviewBlobUrl(url);
            setViewMode("preview");
          }
        } catch (err: unknown) {
          console.error("PDF Generation error:", err);
          setErrorMessage("Gagal membuat file PDF. Silakan coba lagi.");
        } finally {
          setIsGenerating(false);
          setShouldFetch(false);
          setActionType(null);
        }
      };

      void processPdf();
    }
  }, [
    shouldFetch,
    isDataLoading,
    reportData,
    isGenerating,
    actionType,
    previewBlobUrl,
    buildFilename,
    handleOpenChange,
  ]);

  const handleDownloadFromPreview = () => {
    if (!previewBlobUrl) return;
    const link = document.createElement("a");
    link.href = previewBlobUrl;
    link.download = buildFilename();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const programLabel =
    programFilter === "R"
      ? "Program Reguler (R)"
      : programFilter === "T"
        ? "Program Takhassus (T)"
        : "Semua Program (R & T)";

  const jenjangLabel =
    jenjangFilter === "SMP"
      ? "Jenjang SMP (Kelas 7–9)"
      : jenjangFilter === "SMA"
        ? "Jenjang SMA (Kelas 10–12)"
        : "Semua Jenjang (SMP & SMA)";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={
          viewMode === "preview"
            ? "sm:max-w-5xl w-[95vw] h-[88vh] flex flex-col p-6 rounded-xl overflow-hidden"
            : "sm:max-w-[500px] w-[95vw] max-h-[90vh] flex flex-col p-0 rounded-xl overflow-hidden shadow-2xl"
        }
      >
        {viewMode === "preview" ? (
          /* PREVIEW MODE VIEW */
          <div className="flex flex-col h-full p-3.5 sm:p-6 space-y-3 sm:space-y-4">
            <DialogHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-2 border-b border-border/40 gap-3">
              <div className="space-y-1">
                <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                  <FileText className="h-4 w-4 text-primary" />
                  {t("sertifikasi:report.previewTitle", {
                    defaultValue: "Pratinjau Laporan Sertifikasi Tahfidz",
                  })}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                  <span>{programLabel}</span>
                  <span>•</span>
                  <span>{jenjangLabel}</span>
                  <span>•</span>
                  <span>{periodLabel}</span>
                </DialogDescription>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setViewMode("form")}
                  className="flex-1 sm:flex-initial h-8 text-xs gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t("sertifikasi:report.backToFilter", {
                    defaultValue: "Kembali",
                  })}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleDownloadFromPreview}
                  className="flex-1 sm:flex-initial h-8 text-xs gap-1.5 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t("sertifikasi:report.downloadPdf", {
                    defaultValue: "Unduh PDF",
                  })}
                </Button>
              </div>
            </DialogHeader>

            <div className="flex-1 w-full bg-slate-900/10 rounded-lg overflow-hidden border border-border/50 shadow-inner">
              {previewBlobUrl ? (
                <iframe
                  src={previewBlobUrl}
                  className="w-full h-full border-none"
                  title="Pratinjau PDF Laporan Sertifikasi Tahfidz"
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-2 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">Memuat pratinjau PDF...</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* FORM CONFIGURATION VIEW */
          <>
            <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-3 border-b border-border/40 shrink-0">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                  <FileText className="h-4.5 w-4.5 text-primary" />
                  {t("sertifikasi:report.dialogTitle", {
                    defaultValue: "Buat Laporan Sertifikasi Tahfidz",
                  })}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  {t("sertifikasi:report.dialogDesc", {
                    defaultValue:
                      "Cetak rekapitulasi sertifikasi tahfidz per program dan jenjang (SMP & SMA) dalam format PDF.",
                  })}
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3.5 space-y-3.5">
              {/* Program & Jenjang Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">
                    Filter Program
                  </label>
                  <Select
                    value={programFilter}
                    onValueChange={(v) => {
                      setProgramFilter(v as SertifikasiProgramFilter);
                      invalidatePreview();
                    }}
                  >
                    <SelectTrigger className="h-9 w-full text-xs font-medium bg-background border-border/60 rounded-lg shadow-xs cursor-pointer">
                      <SelectValue placeholder="Pilih Program" />
                    </SelectTrigger>
                    <SelectContent className="rounded-lg border-border/60 shadow-md">
                      <SelectItem value="all" className="text-xs cursor-pointer">
                        Semua Program (R & T)
                      </SelectItem>
                      <SelectItem value="R" className="text-xs cursor-pointer">
                        Reguler Saja (R)
                      </SelectItem>
                      <SelectItem value="T" className="text-xs cursor-pointer">
                        Takhassus Saja (T)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">
                    Filter Jenjang
                  </label>
                  <Select
                    value={jenjangFilter}
                    onValueChange={(v) => {
                      setJenjangFilter(v as SertifikasiJenjangFilter);
                      invalidatePreview();
                    }}
                  >
                    <SelectTrigger className="h-9 w-full text-xs font-medium bg-background border-border/60 rounded-lg shadow-xs cursor-pointer">
                      <SelectValue placeholder="Pilih Jenjang" />
                    </SelectTrigger>
                    <SelectContent className="rounded-lg border-border/60 shadow-md">
                      <SelectItem value="all" className="text-xs cursor-pointer">
                        Semua Jenjang (SMP & SMA)
                      </SelectItem>
                      <SelectItem value="SMP" className="text-xs cursor-pointer">
                        Jenjang SMP (Kelas 7–9)
                      </SelectItem>
                      <SelectItem value="SMA" className="text-xs cursor-pointer">
                        Jenjang SMA (Kelas 10–12)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Segmented Range Mode Selector */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  Rentang Waktu Laporan
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-muted/40 rounded-xl border border-border/40">
                  <button
                    type="button"
                    onClick={() => {
                      setRangeMode("monthly");
                      invalidatePreview();
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      rangeMode === "monthly"
                        ? "bg-background text-primary shadow-xs font-bold border border-border/40"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <CalendarIcon className="h-3.5 w-3.5" />
                    Bulanan
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRangeMode("weekly");
                      invalidatePreview();
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      rangeMode === "weekly"
                        ? "bg-background text-primary shadow-xs font-bold border border-border/40"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Pekanan
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setRangeMode("custom");
                      invalidatePreview();
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      rangeMode === "custom"
                        ? "bg-background text-primary shadow-xs font-bold border border-border/40"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Filter className="h-3.5 w-3.5" />
                    Kustom
                  </button>
                </div>
              </div>

              {/* Dynamic Inputs Based on Range Mode */}
              {rangeMode === "monthly" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Pilih Bulan & Tahun Laporan
                  </label>
                  <MonthYearPicker
                    month={selectedMonth}
                    year={selectedYear}
                    onSelect={(m, y) => {
                      setSelectedMonth(m);
                      setSelectedYear(y);
                      invalidatePreview();
                    }}
                  />
                </div>
              )}

              {rangeMode === "weekly" && (
                <div className="space-y-2.5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Pilih Bulan & Tahun
                    </label>
                    <MonthYearPicker
                      month={selectedMonth}
                      year={selectedYear}
                      onSelect={(m, y) => {
                        setSelectedMonth(m);
                        setSelectedYear(y);
                        setSelectedWeek(1);
                        invalidatePreview();
                      }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Pilih Pekan (Senin s/d Minggu)
                    </label>
                    <div className="space-y-1 max-h-[120px] overflow-y-auto pr-1">
                      {availableWeeks.map((w) => {
                        const isSelected = selectedWeek === w.weekIndex;
                        return (
                          <button
                            key={w.weekIndex}
                            type="button"
                            onClick={() => {
                              setSelectedWeek(w.weekIndex);
                              invalidatePreview();
                            }}
                            className={`w-full p-2 rounded-lg border text-left transition-all flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? "bg-primary/10 border-primary text-primary shadow-xs font-bold"
                                : "bg-surface border-border/50 text-foreground hover:bg-accent/60"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-bold border-none ${
                                  isSelected
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                Pekan {w.weekIndex}
                              </Badge>
                              <span className="text-xs font-medium">
                                {w.startDate.toLocaleDateString("id-ID", {
                                  day: "2-digit",
                                  month: "short",
                                })}{" "}
                                –{" "}
                                {w.endDate.toLocaleDateString("id-ID", {
                                  day: "2-digit",
                                  month: "short",
                                })}
                              </span>
                            </div>

                            {isSelected && (
                              <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {rangeMode === "custom" && (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-2.5 rounded-xl bg-muted/20 border border-border/40">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-foreground">
                        Tanggal Mulai
                      </label>
                      <div className="relative">
                        <Input
                          type="date"
                          value={customStartStr}
                          onChange={(e) => {
                            setCustomStartStr(e.target.value);
                            invalidatePreview();
                          }}
                          className="h-8 w-full pl-7 pr-2 text-xs font-medium bg-background border-border/60 rounded-lg shadow-xs"
                        />
                        <CalendarIcon className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-foreground">
                        Tanggal Selesai
                      </label>
                      <div className="relative">
                        <Input
                          type="date"
                          value={customEndStr}
                          onChange={(e) => {
                            setCustomEndStr(e.target.value);
                            invalidatePreview();
                          }}
                          className="h-8 w-full pl-7 pr-2 text-xs font-medium bg-background border-border/60 rounded-lg shadow-xs"
                        />
                        <CalendarIcon className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground px-0.5">
                    Maksimal rentang waktu laporan kustom adalah 6 bulan (180 hari).
                  </p>
                </div>
              )}

              {/* Period Summary Badge */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-primary/5 border border-primary/20 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Clock className="h-4 w-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-muted-foreground font-semibold uppercase block">
                      Periode Terpilih
                    </span>
                    <span className="font-bold text-foreground truncate block">
                      {periodLabel}
                    </span>
                  </div>
                </div>

                <Badge
                  variant="outline"
                  className="text-[10px] font-bold text-primary border-primary/30 bg-background shrink-0"
                >
                  {rangeMode === "monthly"
                    ? "BULANAN"
                    : rangeMode === "weekly"
                      ? "PEKANAN"
                      : "KUSTOM"}
                </Badge>
              </div>

              {/* Clamp Notice */}
              {isClampedToToday && !validationError && effectiveEndDate && (
                <div className="p-2 rounded-lg bg-primary/5 border border-primary/20 text-foreground text-[11px] flex items-start gap-2">
                  <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>
                    Periode berakhir dibatasi otomatis hingga hari ini (
                    <strong>
                      {effectiveEndDate.toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </strong>
                    ). Hanya santri yang lulus sertifikasi pada periode ini yang ditampilkan beserta akumulasi juz tersertifikasinya.
                  </span>
                </div>
              )}

              {/* Validation & Error Messages */}
              {validationError && (
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              {errorMessage && (
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* Sticky Footer Actions */}
            <div className="px-4 sm:px-5 py-3 border-t border-border/40 bg-muted/20 shrink-0 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleOpenChange(false)}
                disabled={isGenerating || isDataLoading}
                className="w-full sm:w-auto h-9 sm:h-8 text-xs cursor-pointer"
              >
                Batal
              </Button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleStartProcess("preview")}
                  disabled={!!validationError || isGenerating || isDataLoading}
                  className="flex-1 sm:flex-initial h-9 sm:h-8 text-xs gap-1.5 font-semibold text-foreground hover:bg-accent cursor-pointer"
                >
                  {isGenerating && actionType === "preview" ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Memuat Pratinjau...
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-primary" />
                      {t("sertifikasi:report.previewPdf", {
                        defaultValue: "Pratinjau PDF",
                      })}
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleStartProcess("download")}
                  disabled={!!validationError || isGenerating || isDataLoading}
                  className="flex-1 sm:flex-initial h-9 sm:h-8 text-xs gap-1.5 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
                >
                  {isGenerating && actionType === "download" ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Memproses PDF...
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      {t("sertifikasi:report.downloadPdf", {
                        defaultValue: "Unduh PDF",
                      })}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
