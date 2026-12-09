/**
 * Validates whether a Firestore `authUid` field represents a real Firebase Auth UID
 * rather than an empty value or a seeded placeholder (e.g. `mock_uid_*`).
 */
export function isValidAuthUid(authUid?: string | null): authUid is string {
  if (typeof authUid !== "string") return false;
  const trimmed = authUid.trim();
  if (!trimmed) return false;
  if (trimmed.toLowerCase().startsWith("mock_")) return false;
  return true;
}

/**
 * Extracts a user-friendly error message from a Firebase Callable Function error,
 * falling back to the provided generic message when unavailable.
 */
export function getFirebaseCallableErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (!error || typeof error !== "object") return fallback;

  const rawMessage =
    "message" in error && typeof (error as { message?: unknown }).message === "string"
      ? (error as { message: string }).message.trim()
      : "";

  if (!rawMessage) return fallback;

  // Strip generic Firebase error prefix if present
  const cleaned = rawMessage.replace(/^FirebaseError:\s*/i, "").trim();
  if (!cleaned || cleaned.toLowerCase() === "internal") return fallback;

  return `${fallback}: ${cleaned}`;
}
