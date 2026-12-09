/* eslint-disable jsx-a11y/alt-text */
"use client";

import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";
import type {
  GuruSessionCellDetail,
  KehadiranGuruReportData,
  SesiHalaqoh,
} from "../types/kehadiran-guru.types";

const SESI_LABELS: Record<SesiHalaqoh, string> = {
  shubuh: "Shubuh",
  dhuha: "Dhuha",
  siang: "Siang",
  ashar: "Ashar",
  maghrib: "Maghrib",
};

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 32,
    paddingTop: 28,
    paddingBottom: 38,
    fontSize: 8,
    fontFamily: "Helvetica",
    color: "#0F172A",
    backgroundColor: "#FFFFFF",
  },

  // ── Letterhead Header ──────────────────────────────────────────
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1.2,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 10,
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logo: {
    width: 36,
    height: 36,
    objectFit: "contain",
  },
  headerTitles: {
    flexDirection: "column",
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#115D69",
    letterSpacing: 0.3,
  },
  reportSubtitle: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: "#0F172A",
    marginTop: 2,
  },
  headerRight: {
    alignItems: "flex-end",
  },
  periodPill: {
    backgroundColor: "#E8F4F6",
    color: "#0C424B",
    fontSize: 8,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginBottom: 3,
  },
  printedDate: {
    fontSize: 7,
    color: "#64748B",
  },

  // ── Identity / Metadata Strip (4 Columns) ──────────────────────
  identityStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 0.8,
    borderColor: "#E2E8F0",
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: 10,
  },
  identityCol: {
    flex: 1,
    flexDirection: "column",
  },
  identityDivider: {
    width: 1,
    height: 20,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 8,
  },
  identityLabel: {
    fontSize: 6.5,
    color: "#94A3B8",
    fontWeight: "bold",
    letterSpacing: 0.3,
    marginBottom: 1.5,
  },
  identityValue: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: "#0F172A",
  },

  // ── Overall Summary Card ───────────────────────────────────────
  summaryContainer: {
    backgroundColor: "#F8FAFC",
    borderWidth: 0.8,
    borderColor: "#E2E8F0",
    borderRadius: 6,
    padding: 9,
    marginBottom: 10,
  },
  summaryCardsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 7,
  },
  metricCard: {
    flex: 1,
    borderRadius: 4,
    borderWidth: 0.6,
    paddingVertical: 5,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "bold",
  },
  metricLabel: {
    fontSize: 6.5,
    color: "#64748B",
    marginTop: 1,
  },
  rateBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 4,
    borderWidth: 0.6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  // ── Legend Box ─────────────────────────────────────────────────
  legendBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F8FAFC",
    borderWidth: 0.5,
    borderColor: "#E2E8F0",
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 12,
  },
  legendItemsGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 3,
    borderWidth: 0.5,
    fontSize: 6.5,
    fontWeight: "bold",
  },
  legendText: {
    fontSize: 6.5,
    color: "#64748B",
  },

  // ── Program Section Banner ─────────────────────────────────────
  programBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#115D69",
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 10,
  },
  programBannerTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  programBannerSub: {
    fontSize: 7.5,
    color: "#E8F4F6",
    fontWeight: "bold",
  },

  // ── Sub-section Title ──────────────────────────────────────────
  subSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
    marginTop: 4,
  },
  subSectionAccent: {
    width: 3,
    height: 11,
    backgroundColor: "#115D69",
    borderRadius: 1.5,
  },
  subSectionTitle: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: "#0F172A",
  },

  // ── Recap Table (Summary per Teacher) ──────────────────────────
  table: {
    width: "100%",
    borderWidth: 0.5,
    borderColor: "#CBD5E1",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 12,
  },
  thRowRecap: {
    flexDirection: "row",
    backgroundColor: "#0C424B",
    paddingVertical: 5,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  thCell: {
    color: "#FFFFFF",
    fontSize: 6.8,
    fontWeight: "bold",
    textAlign: "center",
  },
  tr: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: "#E2E8F0",
    minHeight: 19,
    alignItems: "center",
    paddingVertical: 3.5,
    paddingHorizontal: 4,
  },
  trEven: { backgroundColor: "#FFFFFF" },
  trOdd: { backgroundColor: "#F8FAFC" },
  tdText: {
    fontSize: 7,
    color: "#0F172A",
  },

  // Recap column widths
  rColNo: { width: "4%", textAlign: "center", color: "#64748B" },
  rColNip: { width: "13%", textAlign: "left", paddingHorizontal: 4, color: "#475569" },
  rColNama: { width: "26%", textAlign: "left", paddingHorizontal: 4, fontWeight: "bold" },
  rColHalaqoh: { width: "21%", textAlign: "left", paddingHorizontal: 4, color: "#334155" },
  rColNum: { width: "7.2%", textAlign: "center" },

  // ── Daily Breakdown Section ────────────────────────────────────
  dayBlock: {
    marginBottom: 10,
  },
  dayHeaderBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#E8F4F6",
    borderWidth: 0.6,
    borderColor: "#B7DCE2",
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    marginBottom: 4,
  },
  dayHeaderDate: {
    fontSize: 8.2,
    fontWeight: "bold",
    color: "#0C424B",
  },
  dayHeaderStats: {
    fontSize: 7,
    fontWeight: "bold",
    color: "#115D69",
  },

  thRowDaily: {
    flexDirection: "row",
    backgroundColor: "#115D69",
    paddingVertical: 5,
    paddingHorizontal: 4,
    alignItems: "center",
  },

  // Fixed left columns for daily table (total 62%)
  dColNo: { width: "4%", textAlign: "center" },
  dColDate: { width: "11%", textAlign: "center", paddingHorizontal: 2 },
  dColNip: { width: "12%", textAlign: "left", paddingHorizontal: 4 },
  dColNama: { width: "20%", textAlign: "left", paddingHorizontal: 4 },
  dColHalaqoh: { width: "15%", textAlign: "left", paddingHorizontal: 4 },
  // Remaining 38% split equally across scheduled sessions on that day

  statusPill: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 3,
    borderWidth: 0.5,
    alignItems: "center",
    justifyContent: "center",
  },
  statusPillText: {
    fontSize: 6.3,
    fontWeight: "bold",
    textAlign: "center",
  },
  badalSubText: {
    fontSize: 5.2,
    color: "#0C424B",
    marginTop: 1,
    textAlign: "center",
  },

  // ── Empty Notice ───────────────────────────────────────────────
  emptyBox: {
    backgroundColor: "#F8FAFC",
    borderWidth: 0.8,
    borderColor: "#E2E8F0",
    borderRadius: 6,
    padding: 18,
    alignItems: "center",
    marginTop: 8,
  },
  emptyText: {
    fontSize: 8.5,
    color: "#64748B",
  },

  // ── Footer ─────────────────────────────────────────────────────
  footer: {
    position: "absolute",
    bottom: 14,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 0.5,
    borderTopColor: "#E2E8F0",
    paddingTop: 5,
  },
  footerText: {
    fontSize: 6.5,
    color: "#94A3B8",
  },
});

function renderSessionStatusCell(
  cell: GuruSessionCellDetail | undefined,
  colWidth: string
) {
  if (!cell) {
    return (
      <View style={{ width: colWidth, alignItems: "center", paddingHorizontal: 2 }}>
        <Text style={{ fontSize: 7, color: "#94A3B8" }}>—</Text>
      </View>
    );
  }

  if (cell.status === "active") {
    return (
      <View style={{ width: colWidth, alignItems: "center", paddingHorizontal: 2 }}>
        <View
          style={[
            styles.statusPill,
            { backgroundColor: "#ECFDF5", borderColor: "#10B981" },
          ]}
        >
          <Text style={[styles.statusPillText, { color: "#047857" }]}>Aktif</Text>
        </View>
      </View>
    );
  }

  if (cell.status === "badal") {
    return (
      <View style={{ width: colWidth, alignItems: "center", paddingHorizontal: 2 }}>
        <View
          style={[
            styles.statusPill,
            { backgroundColor: "#E8F4F6", borderColor: "#115D69" },
          ]}
        >
          <Text style={[styles.statusPillText, { color: "#0C424B" }]}>Badal</Text>
          {cell.badalGuruNama ? (
            <Text style={styles.badalSubText}>{cell.badalGuruNama}</Text>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={{ width: colWidth, alignItems: "center", paddingHorizontal: 2 }}>
      <View
        style={[
          styles.statusPill,
          { backgroundColor: "#FEF2F2", borderColor: "#EF4444" },
        ]}
      >
        <Text style={[styles.statusPillText, { color: "#DC2626" }]}>
          Tdk Aktif
        </Text>
      </View>
    </View>
  );
}

interface KehadiranGuruReportPDFProps {
  reportData: KehadiranGuruReportData;
  logoUrl?: string;
}

export function KehadiranGuruReportPDF({
  reportData,
  logoUrl = "/images/my_halaqoh_logo_new.png",
}: KehadiranGuruReportPDFProps) {
  const {
    programFilter,
    periodLabel,
    startDate,
    effectiveEndDate,
    isClampedToToday,
    totalDays,
    totalTeachers,
    sections,
    overallSummary,
    generatedAt,
  } = reportData;

  const printDateFmt = generatedAt.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const startFmt = startDate.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const endFmt = effectiveEndDate.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const programLabel =
    programFilter === "R"
      ? "Program Reguler (R)"
      : programFilter === "T"
        ? "Program Takhassus (T)"
        : "Semua Program (R & T)";

  const rate = overallSummary.activePercentage;
  const rateColor = rate >= 85 ? "#047857" : rate >= 70 ? "#D97706" : "#DC2626";
  const rateBg = rate >= 85 ? "#ECFDF5" : rate >= 70 ? "#FFFBEB" : "#FEF2F2";
  const rateBorder = rate >= 85 ? "#10B981" : rate >= 70 ? "#D97706" : "#EF4444";

  return (
    <Document title={`Laporan_Kehadiran_Guru_${startFmt}_${endFmt}`}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* 1. Letterhead Header */}
        <View style={styles.headerContainer}>
          <View style={styles.headerLeft}>
            {logoUrl ? <Image src={logoUrl} style={styles.logo} /> : null}
            <View style={styles.headerTitles}>
              <Text style={styles.brandTitle}>MyHalaqoh</Text>
              <Text style={styles.reportSubtitle}>
                Laporan Rekapitulasi Kehadiran Guru Halaqoh
              </Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.periodPill}>{periodLabel.toUpperCase()}</Text>
            <Text style={styles.printedDate}>
              Dicetak pada: {printDateFmt}
              {isClampedToToday ? " • Dibatasi s/d hari ini" : ""}
            </Text>
          </View>
        </View>

        {/* 2. Identity / Metadata Strip */}
        <View style={styles.identityStrip}>
          <View style={styles.identityCol}>
            <Text style={styles.identityLabel}>RENTANG EFEKTIF</Text>
            <Text style={styles.identityValue}>
              {startFmt} – {endFmt}
            </Text>
          </View>
          <View style={styles.identityDivider} />
          <View style={styles.identityCol}>
            <Text style={styles.identityLabel}>PROGRAM</Text>
            <Text style={styles.identityValue}>{programLabel}</Text>
          </View>
          <View style={styles.identityDivider} />
          <View style={styles.identityCol}>
            <Text style={styles.identityLabel}>HARI EFEKTIF</Text>
            <Text style={styles.identityValue}>{totalDays} Hari</Text>
          </View>
          <View style={styles.identityDivider} />
          <View style={styles.identityCol}>
            <Text style={styles.identityLabel}>PENGAMPU HALAQOH</Text>
            <Text style={styles.identityValue}>{totalTeachers} Ustadz</Text>
          </View>
        </View>

        {/* 3. Overall Summary Card */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCardsRow}>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: "#FFFFFF", borderColor: "#CBD5E1" },
              ]}
            >
              <Text style={[styles.metricValue, { color: "#0F172A" }]}>
                {overallSummary.totalScheduledSlots}
              </Text>
              <Text style={styles.metricLabel}>Total Sesi Terjadwal</Text>
            </View>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: "#ECFDF5", borderColor: "#10B981" },
              ]}
            >
              <Text style={[styles.metricValue, { color: "#047857" }]}>
                {overallSummary.activeCount}
              </Text>
              <Text style={styles.metricLabel}>Aktif (Mengajar Sendiri)</Text>
            </View>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: "#E8F4F6", borderColor: "#115D69" },
              ]}
            >
              <Text style={[styles.metricValue, { color: "#0C424B" }]}>
                {overallSummary.badalCount}
              </Text>
              <Text style={styles.metricLabel}>Dibadalkan (Guru Badal)</Text>
            </View>
            <View
              style={[
                styles.metricCard,
                { backgroundColor: "#FEF2F2", borderColor: "#EF4444" },
              ]}
            >
              <Text style={[styles.metricValue, { color: "#DC2626" }]}>
                {overallSummary.inactiveCount}
              </Text>
              <Text style={styles.metricLabel}>Tidak Aktif</Text>
            </View>
          </View>

          <View
            style={[
              styles.rateBanner,
              { backgroundColor: rateBg, borderColor: rateBorder },
            ]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={{ fontSize: 8, color: "#0F172A" }}>
                Persentase Keaktifan Guru (Mengajar Sendiri):
              </Text>
              <Text style={{ fontSize: 10, fontWeight: "bold", color: rateColor }}>
                {rate}%
              </Text>
            </View>
            <Text style={{ fontSize: 7.5, color: "#64748B" }}>
              {overallSummary.activeCount} aktif dari{" "}
              {overallSummary.totalScheduledSlots} sesi terjadwal
            </Text>
          </View>
        </View>

        {/* 4. Legend Box */}
        <View style={styles.legendBox}>
          <View style={styles.legendItemsGroup}>
            <View style={styles.legendItem}>
              <Text
                style={[
                  styles.legendBadge,
                  {
                    backgroundColor: "#ECFDF5",
                    borderColor: "#10B981",
                    color: "#047857",
                  },
                ]}
              >
                Aktif
              </Text>
              <Text style={styles.legendText}>Guru mengabsen & mengajar</Text>
            </View>
            <View style={styles.legendItem}>
              <Text
                style={[
                  styles.legendBadge,
                  {
                    backgroundColor: "#E8F4F6",
                    borderColor: "#115D69",
                    color: "#0C424B",
                  },
                ]}
              >
                Badal
              </Text>
              <Text style={styles.legendText}>
                Dibadalkan (guru asli tidak dihitung hadir)
              </Text>
            </View>
            <View style={styles.legendItem}>
              <Text
                style={[
                  styles.legendBadge,
                  {
                    backgroundColor: "#FEF2F2",
                    borderColor: "#EF4444",
                    color: "#DC2626",
                  },
                ]}
              >
                Tdk Aktif
              </Text>
              <Text style={styles.legendText}>Tidak ada catatan absensi</Text>
            </View>
          </View>
          <Text style={styles.legendText}>
            Guru tanpa halaqoh & akun badal dikecualikan
          </Text>
        </View>

        {/* 5. Program Sections (Reguler & Takhassus separated) */}
        {sections.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Tidak ada data kehadiran guru halaqoh pada rentang tanggal ini.
            </Text>
          </View>
        ) : (
          sections.map((section, secIdx) => (
            <View key={section.program} break={secIdx > 0}>
              {/* Program Banner */}
              <View style={styles.programBanner} wrap={false}>
                <Text style={styles.programBannerTitle}>
                  {section.programLabel.toUpperCase()} ({section.program})
                </Text>
                <Text style={styles.programBannerSub}>
                  {section.totalTeachers} Ustadz • {section.activeCount} Aktif •{" "}
                  {section.badalCount} Badal • {section.inactiveCount} Tdk Aktif
                  ({section.activePercentage}%)
                </Text>
              </View>

              {/* Sub-section A: Summary Recap per Teacher */}
              <View style={styles.subSectionHeader} wrap={false}>
                <View style={styles.subSectionAccent} />
                <Text style={styles.subSectionTitle}>
                  Ringkasan Kehadiran Per Ustadz — {section.programLabel}
                </Text>
              </View>

              <View style={styles.table}>
                <View style={styles.thRowRecap} wrap={false}>
                  <Text style={[styles.thCell, { width: "4%" }]}>No</Text>
                  <Text style={[styles.thCell, { width: "13%", textAlign: "left", paddingHorizontal: 4 }]}>
                    NIP
                  </Text>
                  <Text style={[styles.thCell, { width: "26%", textAlign: "left", paddingHorizontal: 4 }]}>
                    Nama Guru
                  </Text>
                  <Text style={[styles.thCell, { width: "21%", textAlign: "left", paddingHorizontal: 4 }]}>
                    Halaqoh yang Diampu
                  </Text>
                  <Text style={[styles.thCell, { width: "7.2%" }]}>Max</Text>
                  <Text style={[styles.thCell, { width: "7.2%" }]}>Aktif</Text>
                  <Text style={[styles.thCell, { width: "7.2%" }]}>Badal</Text>
                  <Text style={[styles.thCell, { width: "7.2%" }]}>Tdk Aktif</Text>
                  <Text style={[styles.thCell, { width: "7.2%" }]}>Keaktifan</Text>
                </View>

                {section.recapRows.map((rec, rIdx) => {
                  const pctColor =
                    rec.activePercentage >= 85
                      ? "#047857"
                      : rec.activePercentage >= 70
                        ? "#D97706"
                        : "#DC2626";
                  return (
                    <View
                      key={`${rec.guruId}_${rec.halaqohId}`}
                      style={[
                        styles.tr,
                        rIdx % 2 === 0 ? styles.trEven : styles.trOdd,
                      ]}
                      wrap={false}
                    >
                      <Text style={[styles.tdText, styles.rColNo]}>
                        {rIdx + 1}
                      </Text>
                      <Text style={[styles.tdText, styles.rColNip]}>
                        {rec.guruNip}
                      </Text>
                      <Text style={[styles.tdText, styles.rColNama]}>
                        {rec.guruNama}
                      </Text>
                      <Text style={[styles.tdText, styles.rColHalaqoh]}>
                        {rec.halaqohNama} (Kls {rec.kelas})
                      </Text>
                      <Text style={[styles.tdText, styles.rColNum, { color: "#475569" }]}>
                        {rec.maxSessions}
                      </Text>
                      <Text
                        style={[
                          styles.tdText,
                          styles.rColNum,
                          { fontWeight: "bold", color: "#047857" },
                        ]}
                      >
                        {rec.activeCount}
                      </Text>
                      <Text
                        style={[
                          styles.tdText,
                          styles.rColNum,
                          {
                            fontWeight: rec.badalCount > 0 ? "bold" : "normal",
                            color: rec.badalCount > 0 ? "#0C424B" : "#94A3B8",
                          },
                        ]}
                      >
                        {rec.badalCount > 0 ? rec.badalCount : "-"}
                      </Text>
                      <Text
                        style={[
                          styles.tdText,
                          styles.rColNum,
                          {
                            fontWeight: rec.inactiveCount > 0 ? "bold" : "normal",
                            color: rec.inactiveCount > 0 ? "#DC2626" : "#94A3B8",
                          },
                        ]}
                      >
                        {rec.inactiveCount > 0 ? rec.inactiveCount : "-"}
                      </Text>
                      <Text
                        style={[
                          styles.tdText,
                          styles.rColNum,
                          { fontWeight: "bold", color: pctColor },
                        ]}
                      >
                        {rec.activePercentage}%
                      </Text>
                    </View>
                  );
                })}
              </View>

              {/* Sub-section B: Daily Per-Halaqoh & Per-Session Breakdown */}
              <View style={styles.subSectionHeader} wrap={false}>
                <View style={styles.subSectionAccent} />
                <Text style={styles.subSectionTitle}>
                  Rincian Kehadiran Harian Per Halaqoh & Sesi —{" "}
                  {section.programLabel}
                </Text>
              </View>

              {section.dailyBlocks.map((dayBlock) => {
                const sessionColWidth = `${(38 / Math.max(1, dayBlock.scheduledSessions.length)).toFixed(2)}%`;

                return (
                  <View key={`${section.program}_${dayBlock.dateKey}`} style={styles.dayBlock}>
                    {/* Day Header Bar */}
                    <View style={styles.dayHeaderBar} wrap={false}>
                      <Text style={styles.dayHeaderDate}>
                        {dayBlock.dateFormatted}
                      </Text>
                      <Text style={styles.dayHeaderStats}>
                        {dayBlock.scheduledSessions.length} Sesi Terjadwal •{" "}
                        {dayBlock.summary.activeCount} Aktif •{" "}
                        {dayBlock.summary.badalCount} Badal •{" "}
                        {dayBlock.summary.inactiveCount} Tdk Aktif
                      </Text>
                    </View>

                    {/* Daily Table */}
                    <View style={styles.table}>
                      <View style={styles.thRowDaily} wrap={false}>
                        <Text style={[styles.thCell, styles.dColNo]}>No</Text>
                        <Text style={[styles.thCell, styles.dColDate]}>
                          Tgl & Hari
                        </Text>
                        <Text
                          style={[
                            styles.thCell,
                            styles.dColNip,
                            { textAlign: "left" },
                          ]}
                        >
                          NIP
                        </Text>
                        <Text
                          style={[
                            styles.thCell,
                            styles.dColNama,
                            { textAlign: "left" },
                          ]}
                        >
                          Nama Guru
                        </Text>
                        <Text
                          style={[
                            styles.thCell,
                            styles.dColHalaqoh,
                            { textAlign: "left" },
                          ]}
                        >
                          Halaqoh
                        </Text>
                        {dayBlock.scheduledSessions.map((sesi) => (
                          <Text
                            key={sesi}
                            style={[styles.thCell, { width: sessionColWidth }]}
                          >
                            {SESI_LABELS[sesi]}
                          </Text>
                        ))}
                      </View>

                      {dayBlock.rows.map((row, rowIdx) => (
                        <View
                          key={`${dayBlock.dateKey}_${row.guruId}_${row.halaqohId}`}
                          style={[
                            styles.tr,
                            rowIdx % 2 === 0 ? styles.trEven : styles.trOdd,
                          ]}
                          wrap={false}
                        >
                          <Text
                            style={[
                              styles.tdText,
                              styles.dColNo,
                              { color: "#64748B" },
                            ]}
                          >
                            {rowIdx + 1}
                          </Text>
                          <Text
                            style={[
                              styles.tdText,
                              styles.dColDate,
                              { color: "#475569" },
                            ]}
                          >
                            {dayBlock.dateShort}
                          </Text>
                          <Text
                            style={[
                              styles.tdText,
                              styles.dColNip,
                              { color: "#475569" },
                            ]}
                          >
                            {row.guruNip}
                          </Text>
                          <Text
                            style={[
                              styles.tdText,
                              styles.dColNama,
                              { fontWeight: "bold" },
                            ]}
                          >
                            {row.guruNama}
                          </Text>
                          <Text
                            style={[
                              styles.tdText,
                              styles.dColHalaqoh,
                              { color: "#334155" },
                            ]}
                          >
                            {row.halaqohNama}
                          </Text>
                          {dayBlock.scheduledSessions.map((sesi) => (
                            <React.Fragment key={sesi}>
                              {renderSessionStatusCell(
                                row.sessions[sesi],
                                sessionColWidth
                              )}
                            </React.Fragment>
                          ))}
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        )}

        {/* 6. Fixed Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            MyHalaqoh Admin System • Laporan Kehadiran Guru Halaqoh
          </Text>
          <Text
            style={styles.footerText}
            render={({ pageNumber, totalPages }) =>
              `Halaman ${pageNumber} dari ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
