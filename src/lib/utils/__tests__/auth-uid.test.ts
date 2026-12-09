import { describe, it, expect } from "vitest";
import {
  isValidAuthUid,
  getFirebaseCallableErrorMessage,
} from "../auth-uid";

describe("isValidAuthUid", () => {
  it("returns true for valid Firebase Auth UIDs", () => {
    expect(isValidAuthUid("HTy80LwkD436oLnAkVeagPrrnCfy")).toBe(true);
    expect(isValidAuthUid("Bzm8EMCf59bML2yz507YYerPRlm2")).toBe(true);
  });

  it("returns false for null, undefined, or blank strings", () => {
    expect(isValidAuthUid(null)).toBe(false);
    expect(isValidAuthUid(undefined)).toBe(false);
    expect(isValidAuthUid("")).toBe(false);
    expect(isValidAuthUid("   ")).toBe(false);
  });

  it("returns false for seeded mock_uid placeholders", () => {
    expect(isValidAuthUid("mock_uid_guru_554202601042")).toBe(false);
    expect(isValidAuthUid("mock_uid_santri_0129990001")).toBe(false);
    expect(isValidAuthUid("MOCK_UID_TEST")).toBe(false);
  });
});

describe("getFirebaseCallableErrorMessage", () => {
  it("combines fallback with specific Cloud Function error message", () => {
    const err = {
      code: "functions/not-found",
      message: "Akun tidak ditemukan di sistem Autentikasi.",
    };
    expect(
      getFirebaseCallableErrorMessage(err, "Gagal mereset password guru")
    ).toBe(
      "Gagal mereset password guru: Akun tidak ditemukan di sistem Autentikasi."
    );
  });

  it("strips FirebaseError prefix when present", () => {
    const err = new Error("FirebaseError: Hanya administrator yang bisa melakukan reset password.");
    expect(
      getFirebaseCallableErrorMessage(err, "Gagal mereset password santri")
    ).toBe(
      "Gagal mereset password santri: Hanya administrator yang bisa melakukan reset password."
    );
  });

  it("falls back cleanly when error message is missing or generic 'internal'", () => {
    expect(getFirebaseCallableErrorMessage(null, "Gagal")).toBe("Gagal");
    expect(getFirebaseCallableErrorMessage({ message: "" }, "Gagal")).toBe("Gagal");
    expect(getFirebaseCallableErrorMessage({ message: "internal" }, "Gagal")).toBe("Gagal");
  });
});
