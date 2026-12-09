import { describe, it, expect, vi, beforeEach } from "vitest";
import * as firestore from "firebase/firestore";
import { deleteSantri, bulkDeleteSantri } from "../santri.queries";

const mockBatchDelete = vi.fn();
const mockBatchCommit = vi.fn();

vi.mock("@/lib/firebase/config", () => ({
  db: { name: "mock-db" },
  functions: { name: "mock-functions" },
}));

vi.mock("firebase/functions", () => ({
  httpsCallable: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  doc: vi.fn((_db, col, id) => ({ path: `${col}/${id}`, id })),
  getDocs: vi.fn(),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: vi.fn(() => ({ type: "serverTimestamp" })),
  writeBatch: vi.fn(() => ({
    delete: mockBatchDelete,
    commit: mockBatchCommit,
  })),
  query: vi.fn(),
  where: vi.fn(),
  limit: vi.fn(),
}));

describe("Santri Firestore Queries (halaqoh reference cleanup on delete)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBatchCommit.mockResolvedValue(undefined);
    vi.mocked(firestore.deleteDoc).mockResolvedValue(undefined);
    vi.mocked(firestore.updateDoc).mockResolvedValue(undefined);
  });

  it("deleteSantri deletes the santri and removes its ID from the parent halaqoh", async () => {
    vi.mocked(firestore.getDoc).mockImplementation(async (ref: any) => {
      if (ref.path === "santri/s-1") {
        return {
          exists: () => true,
          id: "s-1",
          data: () => ({ halaqohId: "h-1" }),
        } as any;
      }
      if (ref.path === "halaqoh/h-1") {
        return {
          exists: () => true,
          id: "h-1",
          data: () => ({
            santriIds: ["s-1", "s-2", "s-3"],
            jumlahSantri: 3,
          }),
        } as any;
      }
      return { exists: () => false } as any;
    });

    await deleteSantri("s-1");

    expect(firestore.deleteDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: "santri/s-1" })
    );
    expect(firestore.updateDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: "halaqoh/h-1" }),
      expect.objectContaining({
        santriIds: ["s-2", "s-3"],
        jumlahSantri: 2,
      })
    );
  });

  it("bulkDeleteSantri deletes multiple santri and cleans up all their IDs from each affected halaqoh", async () => {
    vi.mocked(firestore.getDoc).mockImplementation(async (ref: any) => {
      if (ref.path === "santri/s-1" || ref.path === "santri/s-2") {
        return {
          exists: () => true,
          id: ref.id,
          data: () => ({ halaqohId: "h-1" }),
        } as any;
      }
      if (ref.path === "santri/s-3") {
        return {
          exists: () => true,
          id: "s-3",
          data: () => ({ halaqohId: null }),
        } as any;
      }
      if (ref.path === "halaqoh/h-1") {
        return {
          exists: () => true,
          id: "h-1",
          data: () => ({
            santriIds: ["s-1", "s-2", "s-stay"],
            jumlahSantri: 3,
          }),
        } as any;
      }
      return { exists: () => false } as any;
    });

    await bulkDeleteSantri(["s-1", "s-2", "s-3"]);

    expect(mockBatchDelete).toHaveBeenCalledTimes(3);
    expect(mockBatchCommit).toHaveBeenCalledTimes(1);
    expect(firestore.updateDoc).toHaveBeenCalledTimes(1);
    expect(firestore.updateDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: "halaqoh/h-1" }),
      expect.objectContaining({
        santriIds: ["s-stay"],
        jumlahSantri: 1,
      })
    );
  });
});
