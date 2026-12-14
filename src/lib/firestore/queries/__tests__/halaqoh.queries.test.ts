import { describe, it, expect, vi, beforeEach } from "vitest";
import * as firestore from "firebase/firestore";
import { deleteHalaqoh, updateHalaqoh } from "../halaqoh.queries";

const mockBatchUpdate = vi.fn();
const mockBatchCommit = vi.fn();

vi.mock("@/lib/firebase/config", () => ({
  db: { name: "mock-db" },
}));

vi.mock("firebase/firestore", () => ({
  collection: vi.fn((_db, col) => ({ col })),
  doc: vi.fn((_db, col, id) => ({ path: `${col}/${id}`, id })),
  documentId: vi.fn(() => "__name__"),
  getDocs: vi.fn(),
  getDoc: vi.fn(),
  addDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: vi.fn(() => ({ type: "serverTimestamp" })),
  writeBatch: vi.fn(() => ({
    update: mockBatchUpdate,
    commit: mockBatchCommit,
  })),
  query: vi.fn((colRef, ...constraints) => ({ colRef, constraints })),
  where: vi.fn((field, op, value) => ({ field, op, value })),
  orderBy: vi.fn(),
}));

function mockExistingSantriQuery(existingIds: Set<string>) {
  vi.mocked(firestore.getDocs).mockImplementation(async (q: any) => {
    const inConstraint = q?.constraints?.find((c: any) => c.op === "in");
    const requestedIds: string[] = inConstraint?.value ?? [];
    const docs = requestedIds
      .filter((id) => existingIds.has(id))
      .map((id) => ({
        id,
        ref: { path: `santri/${id}`, id },
      }));
    return { docs } as any;
  });
}

describe("Halaqoh Firestore Queries (defensive batch updates)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBatchCommit.mockResolvedValue(undefined);
    vi.mocked(firestore.deleteDoc).mockResolvedValue(undefined);
    vi.mocked(firestore.updateDoc).mockResolvedValue(undefined);
  });

  it("deleteHalaqoh skips dangling santriIds and only batch-updates existing santri docs before deleting halaqoh", async () => {
    vi.mocked(firestore.getDoc).mockImplementation(async (ref: any) => {
      if (ref.path === "halaqoh/h-1") {
        return {
          exists: () => true,
          id: "h-1",
          data: () => ({ santriIds: ["s-deleted", "s-alive"] }),
        } as any;
      }
      return { exists: () => false, ref } as any;
    });
    mockExistingSantriQuery(new Set(["s-alive"]));

    await deleteHalaqoh("h-1");

    expect(firestore.getDocs).toHaveBeenCalledTimes(1);
    expect(mockBatchUpdate).toHaveBeenCalledTimes(1);
    expect(mockBatchUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: "santri/s-alive" }),
      expect.objectContaining({ halaqohId: null })
    );
    expect(mockBatchCommit).toHaveBeenCalledTimes(1);
    expect(firestore.deleteDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: "halaqoh/h-1" })
    );
  });

  it("deleteHalaqoh deletes halaqoh without committing empty batch when all santriIds are missing", async () => {
    vi.mocked(firestore.getDoc).mockImplementation(async (ref: any) => {
      if (ref.path === "halaqoh/h-orphan") {
        return {
          exists: () => true,
          id: "h-orphan",
          data: () => ({ santriIds: ["svzOZMBzyqPW75R5mDNe", "VsySC2Efp5ALpTwVl5fi"] }),
        } as any;
      }
      return { exists: () => false, ref } as any;
    });
    mockExistingSantriQuery(new Set());

    await deleteHalaqoh("h-orphan");

    expect(mockBatchUpdate).not.toHaveBeenCalled();
    expect(mockBatchCommit).not.toHaveBeenCalled();
    expect(firestore.deleteDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: "halaqoh/h-orphan" })
    );
  });

  it("updateHalaqoh skips missing santri docs when syncing removedSantri and addedSantri", async () => {
    vi.mocked(firestore.getDoc).mockImplementation(async (ref: any) => {
      if (ref.path === "halaqoh/h-2") {
        return {
          exists: () => true,
          id: "h-2",
          data: () => ({ santriIds: ["s-missing", "s-stay"] }),
        } as any;
      }
      return { exists: () => false, ref } as any;
    });
    mockExistingSantriQuery(new Set(["s-new"]));

    await updateHalaqoh("h-2", {
      nama: "Halaqoh Updated",
      kelas: "7",
      program: "R",
      guruId: "g-1",
      guruNama: "Ustadz",
      santriIds: ["s-stay", "s-new"],
    });

    expect(firestore.updateDoc).toHaveBeenCalledTimes(1);
    expect(mockBatchUpdate).toHaveBeenCalledTimes(1);
    expect(mockBatchUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: "santri/s-new" }),
      expect.objectContaining({ halaqohId: "h-2" })
    );
    expect(mockBatchCommit).toHaveBeenCalledTimes(1);
  });
});
