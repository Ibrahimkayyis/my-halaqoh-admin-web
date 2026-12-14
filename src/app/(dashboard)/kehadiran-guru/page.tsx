"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ClipboardCheck, UserCheck, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProgramKehadiranSection } from "@/features/kehadiran-guru/components/program-kehadiran-section";
import { BadalHistorySection } from "@/features/kehadiran-guru/components/badal-history-section";
import { KehadiranGuruReportDialog } from "@/features/kehadiran-guru/components/kehadiran-guru-report-dialog";

// ==================== LOADING SKELETON ====================

function PageSkeleton() {
  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-lg bg-muted animate-pulse" />
        <div className="h-4 w-80 sm:w-96 rounded-lg bg-muted animate-pulse" />
      </div>
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-2 items-start">
        <div className="space-y-5">
          <div className="h-[340px] rounded-[20px] border border-border/40 bg-card animate-pulse" />
          <div className="h-[300px] rounded-[20px] border border-border/40 bg-card animate-pulse" />
        </div>
        <div className="space-y-5">
          <div className="h-[340px] rounded-[20px] border border-border/40 bg-card animate-pulse" />
          <div className="h-[300px] rounded-[20px] border border-border/40 bg-card animate-pulse" />
        </div>
      </div>
    </div>
  );
}

// ==================== MAIN PAGE COMPONENT ====================

export default function KehadiranGuruPage() {
  const { t } = useTranslation("kehadiranGuru");
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("presensi-sesi");
  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  // SSR Hydration guard
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <PageSkeleton />;
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-card border border-border/60 shadow-xs">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="p-2 sm:p-2.5 rounded-xl bg-primary/10 text-primary shrink-0">
            <ClipboardCheck className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-foreground">
              {t("title")}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              {t("subtitle")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={() => setReportDialogOpen(true)}
          className="h-10 sm:h-9 w-full sm:w-auto px-4 text-xs font-semibold gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs shrink-0 cursor-pointer rounded-xl"
        >
          <Download className="h-4 w-4" />
          {t("report.generateButton", { defaultValue: "Buat Laporan PDF" })}
        </Button>
      </div>

      {/* Tabs: Presensi Sesi vs Riwayat & Statistik Badal */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(String(val))}
        className="space-y-5 sm:space-y-6"
      >
        <TabsList className="bg-muted/60 p-1 rounded-xl h-auto flex flex-wrap gap-1 max-w-fit border border-border/50">
          <TabsTrigger
            value="presensi-sesi"
            className="group gap-2 text-xs sm:text-sm font-semibold rounded-lg px-3.5 py-1.5 transition-all cursor-pointer data-active:[&_svg]:text-primary-foreground [&[data-active]_svg]:text-primary-foreground"
          >
            <ClipboardCheck className="w-4 h-4 text-primary transition-colors group-data-active:text-primary-foreground group-data-[active]:text-primary-foreground" />
            <span>Presensi Sesi</span>
          </TabsTrigger>
          <TabsTrigger
            value="riwayat-badal"
            className="group gap-2 text-xs sm:text-sm font-semibold rounded-lg px-3.5 py-1.5 transition-all cursor-pointer data-active:[&_svg]:text-primary-foreground [&[data-active]_svg]:text-primary-foreground"
          >
            <UserCheck className="w-4 h-4 text-primary transition-colors group-data-active:text-primary-foreground group-data-[active]:text-primary-foreground" />
            <span>Riwayat & Rekap Badal</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Live Presensi Sesi (Reguler & Takhassus Side-by-Side) */}
        <TabsContent value="presensi-sesi" className="space-y-5 sm:space-y-6 mt-0 outline-none">
          <div className="grid gap-5 sm:gap-6 lg:grid-cols-2 items-start">
            {/* Program Reguler Section */}
            <ProgramKehadiranSection
              programType="R"
              titleKey="charts.regulerTitle"
            />

            {/* Program Takhassus Section */}
            <ProgramKehadiranSection
              programType="T"
              titleKey="charts.takhassusTitle"
            />
          </div>
        </TabsContent>

        {/* Tab 2: Riwayat & Statistik Badal — mounted lazily only when selected */}
        <TabsContent value="riwayat-badal" className="space-y-5 sm:space-y-6 mt-0 outline-none">
          {activeTab === "riwayat-badal" && <BadalHistorySection />}
        </TabsContent>
      </Tabs>

      {/* Report Generation Dialog — conditionally mounted when open */}
      {reportDialogOpen && (
        <KehadiranGuruReportDialog
          open={reportDialogOpen}
          onOpenChange={setReportDialogOpen}
        />
      )}
    </div>
  );
}
