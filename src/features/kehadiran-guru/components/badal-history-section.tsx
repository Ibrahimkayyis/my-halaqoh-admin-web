"use client";

import { useBadalHistory } from "../hooks/use-badal-history";
import { BadalSummaryCards } from "./badal-summary-cards";
import { BadalHistoryTable } from "./badal-history-table";

export function BadalHistorySection() {
  const { sessions, badalTeacherStats, isLoading } = useBadalHistory();

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Global KPI Metrics & Teacher Leaderboard */}
      <BadalSummaryCards stats={badalTeacherStats} sessions={sessions} />

      {/* 2. Detailed Filterable Sessions Table */}
      <BadalHistoryTable
        sessions={sessions}
        badalTeachers={badalTeacherStats}
        isLoading={isLoading}
      />
    </div>
  );
}
