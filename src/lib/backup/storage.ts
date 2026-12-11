import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  MAX_STORED_BACKUPS,
  type BackupManifest,
  type StoredBackupRecord,
} from "@/lib/backup/types";

const IDB_NAME = "hashtag-songlab-backups-db";
const IDB_STORE = "backups";

interface IndexedDbBackupEntry extends StoredBackupRecord {
  blob: Blob;
}

function openBackupDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll(): Promise<IndexedDbBackupEntry[]> {
  const db = await openBackupDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).getAll();
    req.onsuccess = () => {
      const items = (req.result as IndexedDbBackupEntry[]) || [];
      items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(entry: IndexedDbBackupEntry): Promise<void> {
  const db = await openBackupDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(id: string): Promise<void> {
  const db = await openBackupDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbGet(id: string): Promise<IndexedDbBackupEntry | undefined> {
  const db = await openBackupDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(id);
    req.onsuccess = () => resolve(req.result as IndexedDbBackupEntry | undefined);
    req.onerror = () => reject(req.error);
  });
}

function makeBackupId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `bkp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Listet die bis zu 5 in der Web-App gespeicherten Backups auf (neueste zuerst).
 */
export async function listStoredBackups(): Promise<StoredBackupRecord[]> {
  if (!isSupabaseConfigured()) {
    const all = await idbGetAll();
    return all.map(({ blob: _blob, ...meta }) => meta);
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("backups")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(MAX_STORED_BACKUPS + 5);

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    filename: row.filename,
    label: row.label ?? "Backup",
    formatVersion: row.format_version ?? "1.0.0",
    schemaVersion: row.schema_version ?? 1,
    sizeBytes: Number(row.size_bytes ?? 0),
    stats: row.stats ?? {},
    createdByName: row.created_by ?? "Admin",
    createdAt: row.created_at,
    storagePath: row.storage_path,
  }));
}

/**
 * Speichert ein Backup in der Web-App und entfernt automatisch alle älteren Backups
 * über dem Limit von MAX_STORED_BACKUPS (5).
 */
export async function saveBackupWithRotation(
  blob: Blob,
  filename: string,
  manifest: BackupManifest,
  createdById: string
): Promise<StoredBackupRecord> {
  if (!isSupabaseConfigured()) {
    const entry: IndexedDbBackupEntry = {
      id: makeBackupId(),
      filename,
      label: manifest.label,
      formatVersion: manifest.formatVersion,
      schemaVersion: manifest.schemaVersion,
      sizeBytes: blob.size,
      stats: manifest.stats,
      createdByName: manifest.createdBy.displayName,
      createdAt: manifest.createdAt,
      blob,
    };

    await idbPut(entry);

    // FIFO-Rotation: maximal 5 Backups behalten
    const all = await idbGetAll();
    if (all.length > MAX_STORED_BACKUPS) {
      const toRemove = all.slice(MAX_STORED_BACKUPS);
      for (const old of toRemove) {
        await idbDelete(old.id);
      }
    }

    const { blob: _blob, ...meta } = entry;
    return meta;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) throw new Error("Supabase ist nicht konfiguriert.");

  const id = makeBackupId();
  const storagePath = `${id}/${filename}`;

  const { error: uploadErr } = await supabase.storage
    .from("song-backups")
    .upload(storagePath, blob, { contentType: "application/zip" });

  if (uploadErr) {
    throw new Error(`Backup-Upload fehlgeschlagen: ${uploadErr.message}`);
  }

  const { error: insertErr } = await supabase.from("backups").insert({
    id,
    filename,
    label: manifest.label,
    format_version: manifest.formatVersion,
    schema_version: manifest.schemaVersion,
    size_bytes: blob.size,
    stats: manifest.stats,
    storage_path: storagePath,
    created_by: createdById,
    created_at: manifest.createdAt,
  });

  if (insertErr) {
    throw new Error(`Backup-Metadaten konnten nicht gespeichert werden: ${insertErr.message}`);
  }

  // FIFO-Rotation auf max. 5 Backups in Supabase
  const existing = await listStoredBackups();
  if (existing.length > MAX_STORED_BACKUPS) {
    const toRemove = existing.slice(MAX_STORED_BACKUPS);
    for (const old of toRemove) {
      await deleteStoredBackup(old.id, old.storagePath);
    }
  }

  return {
    id,
    filename,
    label: manifest.label,
    formatVersion: manifest.formatVersion,
    schemaVersion: manifest.schemaVersion,
    sizeBytes: blob.size,
    stats: manifest.stats,
    createdByName: manifest.createdBy.displayName,
    createdAt: manifest.createdAt,
    storagePath,
  };
}

/**
 * Lädt das .zip-Blob eines gespeicherten Backups (für Download oder Restore).
 */
export async function getStoredBackupBlob(
  record: StoredBackupRecord
): Promise<Blob> {
  if (!isSupabaseConfigured()) {
    const entry = await idbGet(record.id);
    if (!entry?.blob) {
      throw new Error("Backup-Datei wurde im lokalen Speicher nicht gefunden.");
    }
    return entry.blob;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase || !record.storagePath) {
    throw new Error("Backup-Speicherpfad fehlt.");
  }

  const { data, error } = await supabase.storage
    .from("song-backups")
    .download(record.storagePath);

  if (error || !data) {
    throw new Error(
      `Backup konnte nicht heruntergeladen werden: ${error?.message ?? "Unbekannter Fehler"}`
    );
  }
  return data;
}

/**
 * Löscht ein gespeichertes Backup (Metadaten + ZIP-Datei).
 */
export async function deleteStoredBackup(
  id: string,
  storagePath?: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    await idbDelete(id);
    return;
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  if (storagePath) {
    await supabase.storage.from("song-backups").remove([storagePath]);
  }
  await supabase.from("backups").delete().eq("id", id);
}

/**
 * Löst einen Browser-Download für ein Backup-.zip aus.
 */
export function triggerZipDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
