"use client";

import { FirebaseError } from "firebase/app";
import { signInWithIdentifier, signOutUser, mapFirebaseAuthError } from "@/lib/firebase/auth";
import { getUserDoc } from "@/lib/firestore/queries/user.queries";
import { useAuthStore } from "@/stores/auth.store";
import { clearAppQueryCache } from "@/components/providers/query-provider";
import { clearAllSharedListeners } from "@/lib/firestore/shared-listeners";

export async function login(
  identifier: string,
  password: string,
  rememberMe = false
): Promise<void> {
  const store = useAuthStore.getState();
  store.setLoading();

  try {
    const firebaseUser = await signInWithIdentifier(
      identifier,
      password,
      rememberMe
    );
    const userDoc = await getUserDoc(firebaseUser.uid);

    if (!userDoc) {
      await signOutUser();
      store.setError("Data pengguna tidak ditemukan. Hubungi administrator.");
      return;
    }

    if (userDoc.role !== "admin" && userDoc.role !== "super_admin") {
      await signOutUser();
      store.setError("Akun ini tidak memiliki akses ke Web Admin.");
      return;
    }

    store.setAuthenticated(userDoc);
  } catch (error) {
    const message =
      error instanceof FirebaseError
        ? mapFirebaseAuthError(error.code)
        : "Terjadi kesalahan saat login";
    store.setError(message);
  }
}

export async function logout(): Promise<void> {
  clearAllSharedListeners();
  clearAppQueryCache();
  try {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("myhalaqoh_dashboard_hafalan_cache_v1");
    }
  } catch {
    // Ignore storage access errors
  }
  await signOutUser();
  useAuthStore.getState().setUnauthenticated();
}