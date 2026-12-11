import type { SongLabState } from "@/types/songlab";

export const BACKUP_FORMAT_VERSION = "1.0.0";
export const CURRENT_SCHEMA_VERSION = 1;
export const MAX_STORED_BACKUPS = 5;

export interface BackupStats {
  profiles: number;
  songs: number;
  sections: number;
  versions: number;
  comments: number;
  mediaFiles: number;
  audioMarkers: number;
  quests: number;
  kudos: number;
  activities: number;
}

export interface BackupFileEntry {
  mediaId: string;
  zipPath: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
}

export interface BackupManifest {
  formatVersion: string;
  schemaVersion: number;
  appVersion: string;
  mode: "demo" | "supabase";
  label: string;
  createdAt: string;
  createdBy: {
    id: string;
    displayName: string;
  };
  databaseSha256: string;
  stats: BackupStats;
  fileIndex: Record<string, BackupFileEntry>;
}

export interface StoredBackupRecord {
  id: string;
  filename: string;
  label: string;
  formatVersion: string;
  schemaVersion: number;
  sizeBytes: number;
  stats: BackupStats;
  createdByName: string;
  createdAt: string;
  storagePath?: string; // Supabase-Modus
}

export interface ResolvedMediaBinary {
  mediaId: string;
  blob: Blob;
  filename: string;
  mimeType: string;
}

export interface RestorePreview {
  filename: string;
  manifest: BackupManifest;
  targetSchemaVersion: number;
  migrationsApplied: string[];
  warnings: string[];
  integrityVerified: boolean;
  migratedState: SongLabState;
  resolvedFiles: Record<string, ResolvedMediaBinary>;
}
