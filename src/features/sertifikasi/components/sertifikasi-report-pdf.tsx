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
import type { SertifikasiReportData } from "../types/sertifikasi.types";

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 34,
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
    paddingHorizontal: 12,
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
    fontSize: 6.2,
    color: "#94A3B8",
    fontWeight: "bold",
    letterSpacing: 0.3,
    marginBottom: 1.5,
  },
  identityValue: {
    fontSize: 8.2,
    fontWeight: "bold",
    color: "#0F172A",
  },

  // ── Overall Summary KPI Cards ──────────────────────────────────
  summaryCardsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  metricCard: {
    flex: 1,
    borderRadius: 5,
    borderWidth: 0.7,
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "bold",
  },
  metricLabel: {
    fontSize: 6.5,
    color: "#64748B",
    marginTop: 1.5,
    textAlign: "center",
  },

  // ── Program Section Banner ─────────────────────────────────────
  programBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#115D69",
    borderRadius: 5,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    marginBottom: 10,
  },
  programBannerTitle: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  programBannerSub: {
    fontSize: 7.2,
    color: "#E8F4F6",
    fontWeight: "bold",
  },

  // ── Jenjang Block ──────────────────────────────────────────────
  jenjangBlock: {
    marginBottom: 12,
  },
  jenjangHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#E8F4F6",
    borderWidth: 0.6,
    borderColor: "#B7DCE2",
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 4,
  },
  jenjangName: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: "#0C424B",
  },
  jenjangMetaPill: {
    backgroundColor: "#FFFFFF",
    borderWidth: 0.5,
    borderColor: "#B7DCE2",
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  jenjangMetaText: {
    fontSize: 6.8,
    fontWeight: "bold",
    color: "#115D69",
  },

  // ── Table ──────────────────────────────────────────────────────
  table: {
    width: "100%",
    borderWidth: 0.5,
    borderColor: "#CBD5E1",
    borderRadius: 4,
    overflow: "hidden",
  },
  thRow: {
    flexDirection: "row",
    backgroundColor: "#0C424B",
    paddingVertical: 5.5,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  thCell: {
    color: "#FFFFFF",
    fontSize: 7,
    fontWeight: "bold",
    textAlign: "center",
  },
  tr: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: "#E2E8F0",
    minHeight: 20,
    alignItems: "center",
    paddingVertical: 4.5,
    paddingHorizontal: 4,
  },
  trEven: { backgroundColor: "#FFFFFF" },
  trOdd: { backgroundColor: "#F8FAFC" },
  tdText: {
    fontSize: 7.5,
    color: "#0F172A",
  },

  // Column widths (total 100%)
  colNo: { width: "6%", textAlign: "center", color: "#64748B" },
  colNama: {
    width: "34%",
    textAlign: "left",
    paddingHorizontal: 5,
    fontWeight: "bold",
  },
  colKelas: { width: "10%", textAlign: "center", color: "#334155" },
  colJuzList: {
    width: "34%",
    textAlign: "left",
    paddingHorizontal: 5,
    color: "#0F172A",
  },
  colTotalJuz: { width: "16%", alignItems: "center", justifyContent: "center" },

  totalBadge: {
    backgroundColor: "#ECFDF5",
    borderColor: "#10B981",
    borderWidth: 0.5,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    alignSelf: "center",
  },
  totalBadgeText: {
    fontSize: 7.2,
    fontWeight: "bold",
    color: "#047857",
  },

  // ── Empty State ────────────────────────────────────────────────
  emptyBox: {
    backgroundColor: "#F8FAFC",
    borderWidth: 0.8,
    borderColor: "#E2E8F0",
    borderRadius: 6,
    padding: 20,
    alignItems: "center",
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 3,
  },
  emptyDesc: {
    fontSize: 7.5,
    color: "#64748B",
    textAlign: "center",
  },

  // ── Footer ─────────────────────────────────────────────────────
  footer: {
    position: "absolute",
    bottom: 14,
    left: 34,
    right: 34,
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

interface SertifikasiReportPDFProps {
  reportData: SertifikasiReportData;
  logoUrl?: string;
}

export function SertifikasiReportPDF({
  reportData,
  logoUrl = "/images/my_halaqoh_logo_new.png",
}: SertifikasiReportPDFProps) {
  const {
    programFilter,
    jenjangFilter,
    periodLabel,
    startDate,
    effectiveEndDate,
    isClampedToToday,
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

  const jenjangLabel =
    jenjangFilter === "SMP"
      ? "Jenjang SMP (Kelas 7–9)"
      : jenjangFilter === "SMA"
        ? "Jenjang SMA (Kelas 10–12)"
        : "Semua Jenjang (SMP & SMA)";

  return (
    <Document title={`Laporan_Sertifikasi_Tahfidz_${startFmt}_${endFmt}`}>
      <Page size="A4" orientation="portrait" style={styles.page}>
        {/* 1. Letterhead Header */}
        <View style={styles.headerContainer}>
          <View style={styles.headerLeft}>
            {logoUrl ? <Image src={logoUrl} style={styles.logo} /> : null}
            <View style={styles.headerTitles}>
              <Text style={styles.brandTitle}>MyHalaqoh</Text>
              <Text style={styles.reportSubtitle}>
                Laporan Rekapitulasi Sertifikasi Tahfidz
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

        {/* 2. Metadata Strip */}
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
            <Text style={styles.identityLabel}>JENJANG</Text>
            <Text style={styles.identityValue}>{jenjangLabel}</Text>
          </View>
          <View style={styles.identityDivider} />
          <View style={styles.identityCol}>
            <Text style={styles.identityLabel}>STATUS</Text>
            <Text style={styles.identityValue}>Lulus Sertifikasi</Text>
          </View>
        </View>

        {/* 3. Overall Summary KPI Cards */}
        <View style={styles.summaryCardsRow}>
          <View
            style={[
              styles.metricCard,
              { backgroundColor: "#F8FAFC", borderColor: "#CBD5E1" },
            ]}
          >
            <Text style={[styles.metricValue, { color: "#0F172A" }]}>
              {overallSummary.totalJenjang}
            </Text>
            <Text style={styles.metricLabel}>Kelompok Jenjang Aktif</Text>
          </View>
          <View
            style={[
              styles.metricCard,
              { backgroundColor: "#E8F4F6", borderColor: "#115D69" },
            ]}
          >
            <Text style={[styles.metricValue, { color: "#0C424B" }]}>
              {overallSummary.totalSantri}
            </Text>
            <Text style={styles.metricLabel}>Santri Lulus pada Periode</Text>
          </View>
          <View
            style={[
              styles.metricCard,
              { backgroundColor: "#ECFDF5", borderColor: "#10B981" },
            ]}
          >
            <Text style={[styles.metricValue, { color: "#047857" }]}>
              {overallSummary.totalJuz} Juz
            </Text>
            <Text style={styles.metricLabel}>Akumulasi Juz Tersertifikasi</Text>
          </View>
        </View>

        {/* 4. Program Sections (Reguler & Takhassus Separated) */}
        {sections.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>
              Belum Ada Data Sertifikasi Lulus pada Periode Ini
            </Text>
            <Text style={styles.emptyDesc}>
              Tidak ditemukan santri yang lulus ujian sertifikasi pada rentang{" "}
              {startFmt} – {endFmt}.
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
                  {section.totalSantri} Santri • {section.totalJuz} Juz
                </Text>
              </View>

              {/* Jenjang Groups (SMP / SMA) */}
              {section.jenjangGroups.map((group) => (
                <View
                  key={`${section.program}_${group.jenjang}`}
                  style={styles.jenjangBlock}
                >
                  {/* Jenjang Header */}
                  <View style={styles.jenjangHeader} wrap={false}>
                    <Text style={styles.jenjangName}>{group.jenjangLabel}</Text>
                    <View style={styles.jenjangMetaPill}>
                      <Text style={styles.jenjangMetaText}>
                        {group.totalSantri} Santri • {group.totalJuz} Juz
                      </Text>
                    </View>
                  </View>

                  {/* Santri Table: No | Nama | Kelas | Juz Tersertifikasi | Total Juz Tersertifikasi */}
                  <View style={styles.table}>
                    <View style={styles.thRow} wrap={false}>
                      <Text style={[styles.thCell, { width: "6%" }]}>No</Text>
                      <Text
                        style={[
                          styles.thCell,
                          { width: "34%", textAlign: "left", paddingHorizontal: 5 },
                        ]}
                      >
                        Nama
                      </Text>
                      <Text style={[styles.thCell, { width: "10%" }]}>
                        Kelas
                      </Text>
                      <Text
                        style={[
                          styles.thCell,
                          { width: "34%", textAlign: "left", paddingHorizontal: 5 },
                        ]}
                      >
                        Juz Tersertifikasi
                      </Text>
                      <Text style={[styles.thCell, { width: "16%" }]}>
                        Total Juz Tersertifikasi
                      </Text>
                    </View>

                    {group.santriRows.map((row, idx) => (
                      <View
                        key={row.santriId}
                        style={[
                          styles.tr,
                          idx % 2 === 0 ? styles.trEven : styles.trOdd,
                        ]}
                        wrap={false}
                      >
                        <Text style={[styles.tdText, styles.colNo]}>
                          {idx + 1}
                        </Text>
                        <Text style={[styles.tdText, styles.colNama]}>
                          {row.santriNama}
                        </Text>
                        <Text style={[styles.tdText, styles.colKelas]}>
                          Kelas {row.kelas}
                        </Text>
                        <Text style={[styles.tdText, styles.colJuzList]}>
                          {row.juzFormatted}
                        </Text>
                        <View style={styles.colTotalJuz}>
                          <View style={styles.totalBadge}>
                            <Text style={styles.totalBadgeText}>
                              {row.totalJuzCount} Juz
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          ))
        )}

        {/* 5. Fixed Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            MyHalaqoh Admin System • Laporan Rekapitulasi Sertifikasi Tahfidz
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
