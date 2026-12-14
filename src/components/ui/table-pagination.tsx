"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const DEFAULT_TABLE_PAGE_SIZE = 25;

export interface TablePaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  className?: string;
}

/**
 * Generates a compact page list with ellipsis markers (e.g. [1, "...", 4, 5, 6, "...", 19]).
 */
export function getPaginationRange(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];

  const leftSibling = Math.max(2, currentPage - 1);
  const rightSibling = Math.min(totalPages - 1, currentPage + 1);

  if (leftSibling > 2) {
    pages.push("ellipsis");
  }

  for (let p = leftSibling; p <= rightSibling; p++) {
    pages.push(p);
  }

  if (rightSibling < totalPages - 1) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

export function TablePagination({
  currentPage,
  totalItems,
  pageSize = DEFAULT_TABLE_PAGE_SIZE,
  onPageChange,
  itemLabel = "data",
  className,
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0 || totalPages <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);
  const pages = getPaginationRange(safePage, totalPages);

  return (
    <div
      data-slot="table-pagination"
      className={cn(
        "mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-border/50 bg-surface px-4 py-3 text-xs sm:text-sm",
        className
      )}
    >
      <p className="text-xs text-muted-foreground font-medium text-center sm:text-left">
        Menampilkan{" "}
        <span className="font-semibold text-foreground font-mono">
          {startItem}–{endItem}
        </span>{" "}
        dari{" "}
        <span className="font-semibold text-foreground font-mono">
          {totalItems}
        </span>{" "}
        {itemLabel}
      </p>

      <nav
        aria-label="Navigasi halaman tabel"
        className="flex items-center gap-1"
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Halaman sebelumnya"
          className="h-8 px-2.5 text-xs gap-1 cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden xs:inline">Sebelumnya</span>
        </Button>

        {/* Desktop page numbers */}
        <div className="hidden sm:flex items-center gap-1 mx-0.5">
          {pages.map((entry, idx) =>
            entry === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1.5 text-xs text-muted-foreground select-none"
              >
                ...
              </span>
            ) : (
              <Button
                key={entry}
                type="button"
                variant={entry === safePage ? "default" : "ghost"}
                size="sm"
                onClick={() => onPageChange(entry)}
                aria-label={`Halaman ${entry}`}
                aria-current={entry === safePage ? "page" : undefined}
                className={cn(
                  "h-8 min-w-8 px-2 text-xs font-mono cursor-pointer",
                  entry === safePage && "font-bold pointer-events-none"
                )}
              >
                {entry}
              </Button>
            )
          )}
        </div>

        {/* Mobile compact page indicator */}
        <span className="sm:hidden px-2.5 text-xs font-medium text-muted-foreground font-mono">
          {safePage} / {totalPages}
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Halaman berikutnya"
          className="h-8 px-2.5 text-xs gap-1 cursor-pointer"
        >
          <span className="hidden xs:inline">Berikutnya</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </nav>
    </div>
  );
}
