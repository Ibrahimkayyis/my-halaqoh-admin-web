import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  setPersistence,
  signInWithEmailAndPassword,
  browserLocalPersistence,
  browserSessionPersistence,
} from "firebase/auth";
import { signInWithIdentifier } from "../auth";
import { auth } from "../config";

vi.mock("../config", () => ({
  auth: { name: "mock-auth" },
}));

vi.mock("firebase/auth", () => ({
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: vi.fn(),
  setPersistence: vi.fn(),
  browserLocalPersistence: { type: "LOCAL" },
  browserSessionPersistence: { type: "SESSION" },
}));

describe("Firebase Auth Persistence in signInWithIdentifier", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(setPersistence).mockResolvedValue(undefined);
    vi.mocked(signInWithEmailAndPassword).mockResolvedValue({
      user: { uid: "u-1" },
    } as any);
  });

  it("uses browserSessionPersistence when rememberMe is false (default)", async () => {
    await signInWithIdentifier("admin", "secret");

    expect(setPersistence).toHaveBeenCalledWith(auth, browserSessionPersistence);
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      auth,
      "admin@myhalaqoh.app",
      "secret"
    );
    expect(
      vi.mocked(setPersistence).mock.invocationCallOrder[0]
    ).toBeLessThan(
      vi.mocked(signInWithEmailAndPassword).mock.invocationCallOrder[0]
    );
  });

  it("uses browserLocalPersistence when rememberMe is true", async () => {
    await signInWithIdentifier("admin", "secret", true);

    expect(setPersistence).toHaveBeenCalledWith(auth, browserLocalPersistence);
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
      auth,
      "admin@myhalaqoh.app",
      "secret"
    );
    expect(
      vi.mocked(setPersistence).mock.invocationCallOrder[0]
    ).toBeLessThan(
      vi.mocked(signInWithEmailAndPassword).mock.invocationCallOrder[0]
    );
  });
});
