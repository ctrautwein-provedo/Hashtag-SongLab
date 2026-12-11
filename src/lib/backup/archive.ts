import JSZip from "jszip";
import type { BandProfile, MediaAsset, SongLabState } from "@/types/songlab";
import { migrateAndNormalizeBackupData } from "@/lib/backup/migrations";
import {
  BACKUP_FORMAT_VERSION,
  CURRENT_SCHEMA_VERSION,
  type BackupFileEntry,
  type BackupManifest,
  type BackupStats,
  type ResolvedMediaBinary,
  type RestorePreview,
} from "@/lib/backup/types";

function sanitizeFilename(name: string): string {
  return (
    name
      .replace(/[^a-zA-Z0-9äöüÄÖÜß._-]/g, "_")
      .replace(/_+/g, "_")
      .slice(0, 80) || "file"
  );
}

function guessExtension(asset: MediaAsset): string {
  if (asset.fileType === "musicxml") return "musicxml";
  if (asset.fileType === "pdf") return "pdf";
  if (asset.fileType === "text") return "txt";
  const mime = asset.mimeType.toLowerCase();
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("wav")) return "wav";
  if (mime.includes("mp4") || mime.includes("m4a")) return "m4a";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("webm")) return "webm";
  return "bin";
}

export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest("SHA-256", copy);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return "unavailable";
}

async function fetchMediaBytes(asset: MediaAsset): Promise<Uint8Array | null> {
  // 1. Eingebetteter Text / MusicXML
  if (
    (asset.fileType === "text" || asset.fileType === "musicxml") &&
    asset.textContent !== undefined
  ) {
    return new TextEncoder().encode(asset.textContent);
  }

  // 2. URL (Data-URL im Demo-Modus oder öffentliche/signierte URL in Supabase)
  if (asset.url) {
    try {
      const res = await fetch(asset.url);
      if (res.ok) {
        const buf = await res.arrayBuffer();
        return new Uint8Array(buf);
      }
    } catch {
      // Fallback unten
    }
  }

  // 3. Fallback: Falls textContent trotz anderem Typ vorhanden ist
  if (asset.textContent) {
    return new TextEncoder().encode(asset.textContent);
  }

  return null;
}

export function computeStats(state: SongLabState): BackupStats {
  return {
    profiles: state.profiles.length,
    songs: state.songs.length,
    sections: state.sections.length,
    versions: state.versions.length,
    comments: state.comments.length,
    mediaFiles: state.media.length,
    audioMarkers: state.audioMarkers.length,
    quests: state.quests.length,
    kudos: state.kudos.length,
    activities: state.activities.length,
  };
}

export function buildBackupFilename(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
  return `hashtag-songlab-backup-${stamp}.zip`;
}

/**
 * Erstellt ein vollständiges, portables .zip-Backup (DB + alle Dateien + SHA-256-Manifest).
 */
export async function createBackupZip(
  state: SongLabState,
  actor: BandProfile,
  mode: "demo" | "supabase",
  label = "Manuelles Backup"
): Promise<{ blob: Blob; filename: string; manifest: BackupManifest }> {
  const zip = new JSZip();
  const fileIndex: Record<string, BackupFileEntry> = {};

  // Alle Medien-Dateien als echte Dateien unter files/<mediaId>/<name> ablegen
  for (const asset of state.media) {
    const bytes = await fetchMediaBytes(asset);
    if (!bytes) continue;
    const ext = guessExtension(asset);
    const safeBase = sanitizeFilename(asset.title);
    const originalName = safeBase.toLowerCase().endsWith(`.${ext}`)
      ? safeBase
      : `${safeBase}.${ext}`;
    const zipPath = `files/${asset.id}/${originalName}`;
    zip.file(zipPath, bytes);
    fileIndex[asset.id] = {
      mediaId: asset.id,
      zipPath,
      originalName,
      mimeType: asset.mimeType || "application/octet-stream",
      sizeBytes: bytes.byteLength,
      sha256: await sha256Hex(bytes),
    };
  }

  // database.json ohne aufgeblähte data:-URLs (da Binärdaten bereits als echte Dateien in files/ liegen)
  const portableState: SongLabState = {
    ...state,
    media: state.media.map((m) => ({
      ...m,
      url: fileIndex[m.id] && m.url.startsWith("data:") ? "" : m.url,
    })),
  };

  const dbJsonString = JSON.stringify(portableState, null, 2);
  const dbBytes = new TextEncoder().encode(dbJsonString);
  zip.file("database.json", dbBytes);

  const manifest: BackupManifest = {
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion: "0.1.0",
    mode,
    label,
    createdAt: new Date().toISOString(),
    createdBy: {
      id: actor.id,
      displayName: actor.displayName,
    },
    databaseSha256: await sha256Hex(dbBytes),
    stats: computeStats(state),
    fileIndex,
  };

  zip.file("manifest.json", JSON.stringify(manifest, null, 2));

  const blob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  return {
    blob,
    filename: buildBackupFilename(),
    manifest,
  };
}

/**
 * Flexible Datei-Auflösung im ZIP: Funktioniert auch dann, wenn sich
 * Ordnerstrukturen oder Dateipfade seit dem Backup geändert haben.
 */
function findZipFileForMedia(
  zip: JSZip,
  mediaId: string,
  manifestEntry?: BackupFileEntry
): JSZip.JSZipObject | null {
  // 1. Exakter Pfad aus manifest.json
  if (manifestEntry?.zipPath) {
    const exact = zip.file(manifestEntry.zipPath);
    if (exact) return exact;
  }

  // 2. Fallback: Suche irgendwo im ZIP nach einem Pfad, der die mediaId enthält
  const allPaths = Object.keys(zip.files);
  for (const path of allPaths) {
    const entry = zip.files[path];
    if (entry.dir) continue;
    if (
      path !== "manifest.json" &&
      path !== "database.json" &&
      path.includes(mediaId)
    ) {
      return entry;
    }
  }

  return null;
}

/**
 * Analysiert, verifiziert (SHA-256) und migriert ein Backup-ZIP als Dry-Run-Vorschau,
 * bevor die Live-Daten überschrieben werden.
 */
export async function inspectBackupZip(
  blob: Blob,
  filename: string,
  fallbackAdminId: string
): Promise<RestorePreview> {
  const zip = await JSZip.loadAsync(blob);
  const warnings: string[] = [];
  let integrityVerified = true;

  const dbEntry = zip.file("database.json");
  if (!dbEntry) {
    throw new Error(
      "Ungültiges Backup-Archiv: Die Datei 'database.json' fehlt im ZIP."
    );
  }

  const dbBytes = await dbEntry.async("uint8array");
  const dbText = new TextDecoder().decode(dbBytes);
  let rawDb: unknown;
  try {
    rawDb = JSON.parse(dbText);
  } catch {
    throw new Error("Die Datei 'database.json' enthält kein gültiges JSON.");
  }

  // Manifest lesen (falls es aus einem sehr alten/manuellen Export fehlt, defensiv rekonstruieren)
  let manifest: BackupManifest;
  const manifestEntry = zip.file("manifest.json");
  if (manifestEntry) {
    const manifestRaw = JSON.parse(
      await manifestEntry.async("string")
    ) as Partial<BackupManifest>;
    manifest = {
      formatVersion: manifestRaw.formatVersion ?? "1.0.0",
      schemaVersion:
        typeof manifestRaw.schemaVersion === "number"
          ? manifestRaw.schemaVersion
          : 1,
      appVersion: manifestRaw.appVersion ?? "unbekannt",
      mode: manifestRaw.mode === "supabase" ? "supabase" : "demo",
      label: manifestRaw.label ?? "Importiertes Backup",
      createdAt: manifestRaw.createdAt ?? new Date().toISOString(),
      createdBy: manifestRaw.createdBy ?? {
        id: fallbackAdminId,
        displayName: "Unbekannt",
      },
      databaseSha256: manifestRaw.databaseSha256 ?? "",
      stats: manifestRaw.stats ?? {
        profiles: 0,
        songs: 0,
        sections: 0,
        versions: 0,
        comments: 0,
        mediaFiles: 0,
        audioMarkers: 0,
        quests: 0,
        kudos: 0,
        activities: 0,
      },
      fileIndex: manifestRaw.fileIndex ?? {},
    };

    if (manifest.databaseSha256 && manifest.databaseSha256 !== "unavailable") {
      const actualHash = await sha256Hex(dbBytes);
      if (actualHash !== manifest.databaseSha256) {
        integrityVerified = false;
        warnings.push(
          "SHA-256-Prüfsumme von database.json weicht vom Manifest ab (Archiv wurde ggf. manuell bearbeitet)."
        );
      }
    }
  } else {
    warnings.push(
      "manifest.json fehlt – Fallback-Modus aktiv (Schema v1 angenommen)."
    );
    manifest = {
      formatVersion: "legacy",
      schemaVersion: 1,
      appVersion: "legacy",
      mode: "demo",
      label: "Importiertes Backup (ohne Manifest)",
      createdAt: new Date().toISOString(),
      createdBy: { id: fallbackAdminId, displayName: "Unbekannt" },
      databaseSha256: "",
      stats: {
        profiles: 0,
        songs: 0,
        sections: 0,
        versions: 0,
        comments: 0,
        mediaFiles: 0,
        audioMarkers: 0,
        quests: 0,
        kudos: 0,
        activities: 0,
      },
      fileIndex: {},
    };
  }

  // Schema-Migration + defensive Normalisierung
  const migrated = migrateAndNormalizeBackupData(
    rawDb,
    manifest.schemaVersion,
    fallbackAdminId
  );
  warnings.push(...migrated.warnings);

  // Alle Medien-Dateien flexibel aus dem ZIP auflösen und prüfen
  const resolvedFiles: Record<string, ResolvedMediaBinary> = {};
  for (const asset of migrated.state.media) {
    const fileMeta = manifest.fileIndex[asset.id];
    const zipObj = findZipFileForMedia(zip, asset.id, fileMeta);
    if (zipObj) {
      const bytes = await zipObj.async("uint8array");
      if (fileMeta?.sha256 && fileMeta.sha256 !== "unavailable") {
        const actualFileHash = await sha256Hex(bytes);
        if (actualFileHash !== fileMeta.sha256) {
          integrityVerified = false;
          warnings.push(
            `Prüfsumme der Datei „${asset.title}“ stimmt nicht überein.`
          );
        }
      }
      const mimeType = fileMeta?.mimeType || asset.mimeType || "application/octet-stream";
      const fileCopy = new Uint8Array(bytes.byteLength);
      fileCopy.set(bytes);
      resolvedFiles[asset.id] = {
        mediaId: asset.id,
        blob: new Blob([fileCopy], { type: mimeType }),
        filename:
          fileMeta?.originalName ||
          zipObj.name.split("/").pop() ||
          `${asset.id}.bin`,
        mimeType,
      };
      // Falls text/musicxml nur als Datei im ZIP lag, textContent wieder auffüllen
      if (
        (asset.fileType === "text" || asset.fileType === "musicxml") &&
        !asset.textContent
      ) {
        asset.textContent = new TextDecoder().decode(bytes);
      }
    } else if (
      (asset.fileType === "audio" || asset.fileType === "pdf") &&
      !asset.url
    ) {
      warnings.push(
        `Binärdatei für „${asset.title}“ wurde im Archiv nicht gefunden (Metadaten bleiben erhalten).`
      );
    }
  }

  manifest.stats = computeStats(migrated.state);

  return {
    filename,
    manifest,
    targetSchemaVersion: CURRENT_SCHEMA_VERSION,
    migrationsApplied: migrated.migrationsApplied,
    warnings,
    integrityVerified,
    migratedState: migrated.state,
    resolvedFiles,
  };
}
