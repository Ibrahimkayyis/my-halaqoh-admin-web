"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, MoveHorizontal } from "lucide-react"

import { cn } from "@/lib/utils"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const [scrollState, setScrollState] = React.useState({
    canScrollLeft: false,
    canScrollRight: false,
  })

  const updateScrollState = React.useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const nextLeft = el.scrollLeft > 2
    const nextRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
    setScrollState((prev) =>
      prev.canScrollLeft === nextLeft && prev.canScrollRight === nextRight
        ? prev
        : { canScrollLeft: nextLeft, canScrollRight: nextRight }
    )
  }, [])

  React.useEffect(() => {
    const el = scrollRef.current
    if (!el) return

    updateScrollState()

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateScrollState)
      return () => window.removeEventListener("resize", updateScrollState)
    }

    const observer = new ResizeObserver(updateScrollState)
    observer.observe(el)
    const tableEl = el.querySelector("table")
    if (tableEl) {
      observer.observe(tableEl)
    }

    return () => observer.disconnect()
  }, [updateScrollState])

  const scrollByAmount = (delta: number) => {
    const el = scrollRef.current
    if (!el) return
    if (typeof el.scrollBy === "function") {
      el.scrollBy({ left: delta, behavior: "smooth" })
    } else {
      el.scrollLeft += delta
    }
  }

  const isScrollable = scrollState.canScrollLeft || scrollState.canScrollRight

  return (
    <div className="relative w-full">
      {isScrollable && (
        <div
          data-slot="table-scroll-hint"
          className="hidden md:flex items-center justify-between gap-2 px-3 py-1.5 text-[11px] text-muted-foreground bg-muted/40 border-b border-border/40"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <MoveHorizontal className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>Geser tabel ke samping untuk melihat seluruh kolom</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollByAmount(-260)}
              disabled={!scrollState.canScrollLeft}
              aria-label="Geser tabel ke kiri"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border/60 bg-surface text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(260)}
              disabled={!scrollState.canScrollRight}
              aria-label="Geser tabel ke kanan"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-border/60 bg-surface text-foreground hover:bg-muted disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="relative w-full">
        {scrollState.canScrollLeft && (
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-surface via-surface/65 to-transparent"
          />
        )}
        {scrollState.canScrollRight && (
          <div
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-surface via-surface/70 to-transparent"
          />
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          data-slot="table-container"
          data-scrollable-left={scrollState.canScrollLeft || undefined}
          data-scrollable-right={scrollState.canScrollRight || undefined}
          className="relative w-full overflow-x-auto"
        >
          <table
            data-slot="table"
            className={cn("w-full caption-bottom text-sm", className)}
            {...props}
          />
        </div>
      </div>
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
