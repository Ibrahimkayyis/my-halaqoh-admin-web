import {
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import type { BadalSessionRecord, SesiHalaqoh, AbsensiRecordEntry } from "@/features/kehadiran-guru/types/kehadiran-guru.types";

const collectionName = "absensi";

function mapDocToBadalRecord(docSnap: any): BadalSessionRecord {
  const data = docSnap.data();
  const rawRecords = (data.records || []) as any[];

  let hadirCount = 0;
  let sakitCount = 0;
  let izinCount = 0;
  let alpaCount = 0;

  const records: AbsensiRecordEntry[] = rawRecords.map((r) => {
    const rawStatus = (r.status || "").toLowerCase();
    let status: AbsensiRecordEntry["status"] = "Hadir";
    if (rawStatus === "sakit") {
      status = "Sakit";
      sakitCount++;
    } else if (rawStatus === "izin") {
      status = "Izin";
      izinCount++;
    } else if (rawStatus === "alpa") {
      status = "Alpa";
      alpaCount++;
    } else {
      status = "Hadir";
      hadirCount++;
    }

    return {
      santriId: r.santriId,
      santriNama: r.santriNama || r.nama || r.santriId,
      status,
      keterangan: r.keterangan,
    };
  });

  const totalSantri = records.length;

  return {
    id: docSnap.id,
    halaqohId: data.halaqohId as string,
    guruId: data.guruId as string,
    badalGuruId: (data.badalGuruId || "") as string,
    badalGuruNama: (data.badalGuruNama || "Guru Badal") as string,
    tanggal: (data.tanggal as Timestamp)?.toDate() ?? new Date(),
    sesi: data.sesi as SesiHalaqoh,
    createdAt: (data.createdAt as Timestamp)?.toDate() ?? new Date(),
    totalSantri,
    hadirCount,
    sakitCount,
    izinCount,
    alpaCount,
    records,
  };
}

/**
 * Fetch all badal sessions from Firestore.
 */
export async function getBadalSessions(): Promise<BadalSessionRecord[]> {
  const absensiRef = collection(db, collectionName);
  const q = query(
    absensiRef,
    where("isBadal", "==", true)
  );

  const snapshot = await getDocs(q);
  const list = snapshot.docs.map(mapDocToBadalRecord);
  
  // Sort descending by tanggal / createdAt
  return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * Fetch badal sessions for a specific Guru Badal ID (server-side filtered).
 */
export async function getBadalSessionsByGuruId(
  badalGuruId: string
): Promise<BadalSessionRecord[]> {
  if (!badalGuruId) return [];
  const absensiRef = collection(db, collectionName);
  const q = query(
    absensiRef,
    where("isBadal", "==", true),
    where("badalGuruId", "==", badalGuruId)
  );

  const snapshot = await getDocs(q);
  const list = snapshot.docs.map(mapDocToBadalRecord);
  return list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * Realtime subscription to all badal sessions.
 */
export function subscribeBadalSessions(
  onData: (sessions: BadalSessionRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const absensiRef = collection(db, collectionName);
  const q = query(
    absensiRef,
    where("isBadal", "==", true)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map(mapDocToBadalRecord);
      list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      onData(list);
    },
    (err) => {
      console.error("Realtime badal sessions error:", err);
      onError?.(err);
    }
  );
}

/**
 * Realtime subscription to badal sessions for a specific Guru Badal ID.
 */
export function subscribeBadalSessionsByGuruId(
  badalGuruId: string,
  onData: (sessions: BadalSessionRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const absensiRef = collection(db, collectionName);
  const q = query(
    absensiRef,
    where("isBadal", "==", true),
    where("badalGuruId", "==", badalGuruId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map(mapDocToBadalRecord);
      list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      onData(list);
    },
    (err) => {
      console.error(`Realtime badal sessions error for guru ${badalGuruId}:`, err);
      onError?.(err);
    }
  );
}
