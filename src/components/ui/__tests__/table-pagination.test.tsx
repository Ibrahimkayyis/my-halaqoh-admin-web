import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TablePagination, getPaginationRange } from "../table-pagination";

describe("TablePagination Component", () => {
  it("returns null when all items fit on a single page (<= 25)", () => {
    const { container } = render(
      <TablePagination
        currentPage={1}
        totalItems={25}
        pageSize={25}
        onPageChange={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders range summary, page buttons, and invokes onPageChange", () => {
    const onPageChange = vi.fn();
    render(
      <TablePagination
        currentPage={1}
        totalItems={60}
        pageSize={25}
        onPageChange={onPageChange}
        itemLabel="pengajuan"
      />
    );

    expect(screen.getByText("1–25")).toBeInTheDocument();
    expect(screen.getByText("60")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Halaman sebelumnya" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Halaman berikutnya" }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole("button", { name: "Halaman 3" }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("generates compact ellipsis ranges for large page counts", () => {
    expect(getPaginationRange(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPaginationRange(1, 19)).toEqual([1, 2, "ellipsis", 19]);
    expect(getPaginationRange(10, 19)).toEqual([
      1,
      "ellipsis",
      9,
      10,
      11,
      "ellipsis",
      19,
    ]);
    expect(getPaginationRange(19, 19)).toEqual([1, "ellipsis", 18, 19]);
  });
});
