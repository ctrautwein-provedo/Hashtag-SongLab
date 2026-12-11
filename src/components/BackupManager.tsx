"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Archive,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  X,
  HardDrive,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { createBackupZip, inspectBackupZip } from "@/lib/backup/archive";
import {
  deleteStoredBackup,
  getStoredBackupBlob,
  listStoredBackups,
  saveBackupWithRotation,
  triggerZipDownload,
} from "@/lib/backup/storage";
import {
  CURRENT_SCHEMA_VERSION,
  MAX_STORED_BACKUPS,
  type RestorePreview,
  type StoredBackupRecord,
} from "@/lib/backup/types";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BackupManager() {
  const { state, currentUser, isDemoMode, pushToast, restoreFromBackup } =
    useSongLab();

  const [backups, setBackups] = useState<StoredBackupRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [creating, setCreating] = useState(false);
  const [backupLabel, setBackupLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Restore-Vorschau (Dry-Run)
  const [preview, setPreview] = useState<RestorePreview | null>(null);
  const [createSafetyBackup, setCreateSafetyBackup] = useState(true);
  const [restoring, setRestoring] = useState(false);

  const refreshBackups = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = await listStoredBackups();
      setBackups(list);
    } catch (err) {
      console.error("Failed to list backups:", err);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.role === "admin") {
      void refreshBackups();
    }
  }, [currentUser?.role, refreshBackups]);

  if (!currentUser || currentUser.role !== "admin") {
    return null;
  }

  const handleCreateBackup = async (downloadImmediately = false) => {
    setError(null);
    setCreating(true);
    try {
      const label = backupLabel.trim() || "Manuelles Backup";
      const { blob, filename, manifest } = await createBackupZip(
        state,
        currentUser,
        isDemoMode ? "demo" : "supabase",
        label
      );
      await saveBackupWithRotation(blob, filename, manifest, currentUser.id);
      if (downloadImmediately) {
        triggerZipDownload(blob, filename);
      }
      setBackupLabel("");
      await refreshBackups();
      pushToast(
        "Backup erfolgreich erstellt! 📦",
        `${manifest.stats.songs} Songs & ${manifest.stats.mediaFiles} Dateien gesichert (${formatBytes(blob.size)}).`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Backup konnte nicht erstellt werden."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadStored = async (record: StoredBackupRecord) => {
    setError(null);
    try {
      const blob = await getStoredBackupBlob(record);
      triggerZipDownload(blob, record.filename);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Download fehlgeschlagen."
      );
    }
  };

  const handleInspectStored = async (record: StoredBackupRecord) => {
    setError(null);
    try {
      const blob = await getStoredBackupBlob(record);
      const inspected = await inspectBackupZip(
        blob,
        record.filename,
        currentUser.id
      );
      setPreview(inspected);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Backup konnte nicht analysiert werden."
      );
    }
  };

  const handleUploadZipForRestore = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const inspected = await inspectBackupZip(file, file.name, currentUser.id);
      setPreview(inspected);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ungültige Backup-ZIP-Datei."
      );
    }
  };

  const handleConfirmRestore = async () => {
    if (!preview) return;
    setRestoring(true);
    setError(null);
    try {
      await restoreFromBackup(preview, createSafetyBackup);
      setPreview(null);
      await refreshBackups();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Wiederherstellung fehlgeschlagen."
      );
    } finally {
      setRestoring(false);
    }
  };

  const handleDeleteStored = async (record: StoredBackupRecord) => {
    if (!confirm(`Backup „${record.filename}“ wirklich löschen?`)) return;
    await deleteStoredBackup(record.id, record.storagePath);
    await refreshBackups();
    pushToast("Backup gelöscht");
  };

  return (
    <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <Archive className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              Admin: Backup & Wiederherstellung
              <span className="px-2 py-0.5 rounded-full bg-stone-100 dark:bg-zinc-800 text-[11px] font-semibold text-stone-600 dark:text-zinc-300">
                Schema v{CURRENT_SCHEMA_VERSION}
              </span>
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
              Sichert Datenbank & alle Musik-Dateien als entpackbares .zip inkl.
              SHA-256-Prüfsummen. In der Web-App werden maximal{" "}
              <strong>{MAX_STORED_BACKUPS} Backups</strong> gespeichert (ältere
              werden automatisch rotiert).
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-stone-100 dark:bg-zinc-800 text-xs font-semibold">
          <HardDrive className="w-3.5 h-3.5 text-amber-500" />
          {backups.length} / {MAX_STORED_BACKUPS} belegt
        </div>
      </div>

      {/* Neues Backup erstellen */}
      <div className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/60 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={backupLabel}
            onChange={(e) => setBackupLabel(e.target.value)}
            placeholder="Notiz / Bezeichnung (z. B. 'Vor Sommerkonzert-Probe')"
            className="flex-1 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreateBackup(false)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold disabled:opacity-50 transition cursor-pointer"
          >
            <Archive className="w-4 h-4" />
            {creating ? "Erstelle Backup..." : "Backup erstellen"}
          </button>
          <button
            type="button"
            disabled={creating}
            onClick={() => void handleCreateBackup(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold disabled:opacity-50 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Erstellen & Download
          </button>
        </div>

        {/* Externe Backup-ZIP hochladen für Restore */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200/70 dark:border-zinc-800">
          <span className="text-xs text-stone-500 dark:text-zinc-400">
            Heruntergeladenes Backup wieder einspielen (auch aus älteren
            Schema-Versionen):
          </span>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 dark:border-zinc-700 hover:border-amber-500 bg-white dark:bg-zinc-900 text-xs font-semibold cursor-pointer transition">
            <Upload className="w-3.5 h-3.5 text-amber-500" />
            .zip-Backup hochladen & prüfen
            <input
              type="file"
              accept=".zip,application/zip"
              onChange={(e) => void handleUploadZipForRestore(e)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs p-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Liste der bis zu 5 gespeicherten Backups */}
      <div className="space-y-2.5">
        {loadingList ? (
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            Gespeicherte Backups werden geladen…
          </p>
        ) : backups.length === 0 ? (
          <p className="text-xs text-stone-500 dark:text-zinc-400 py-3">
            Noch keine Backups in der Web-App gespeichert. Erstelle oben dein
            erstes Backup!
          </p>
        ) : (
          backups.map((b) => (
            <div
              key={b.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-stone-200/80 dark:border-zinc-800 p-3.5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold truncate">{b.label}</span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                    Schema v{b.schemaVersion}
                  </span>
                  <span className="text-[11px] text-stone-400">
                    {formatBytes(b.sizeBytes)}
                  </span>
                </div>
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                  <span>{new Date(b.createdAt).toLocaleString("de-DE")}</span>
                  <span>·</span>
                  <span>
                    {b.stats?.songs ?? 0} Songs, {b.stats?.sections ?? 0}{" "}
                    Bausteine, {b.stats?.mediaFiles ?? 0} Dateien
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDownloadStored(b)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-zinc-700 hover:border-amber-500 text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => void handleInspectStored(b)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Wiederherstellen
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteStored(b)}
                  title="Backup löschen"
                  className="p-1.5 rounded-xl text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Restore Dry-Run Vorschau Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <RotateCcw className="w-5 h-5 text-amber-500" />
                  Restore-Vorschau (Dry-Run)
                </h3>
                <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                  {preview.filename} · erstellt am{" "}
                  {new Date(preview.manifest.createdAt).toLocaleString("de-DE")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Integrität & Schema-Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div
                className={`rounded-xl border p-3 flex items-center gap-2 ${
                  preview.integrityVerified
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                }`}
              >
                {preview.integrityVerified ? (
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {preview.integrityVerified
                    ? "SHA-256 Integrität bestätigt"
                    : "Integritäts-Warnung (siehe unten)"}
                </span>
              </div>

              <div className="rounded-xl border border-stone-200 dark:border-zinc-800 bg-stone-50 dark:bg-zinc-950 p-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-500 shrink-0" />
                <span>
                  Schema v{preview.manifest.schemaVersion} → Ziel v
                  {preview.targetSchemaVersion}
                </span>
              </div>
            </div>

            {/* Enthaltene Daten */}
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/60 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-2">
                Wird wiederhergestellt (Full Replace)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-white dark:bg-zinc-900 p-2.5 border border-stone-200/70 dark:border-zinc-800">
                  <div className="text-lg font-bold text-amber-500">
                    {preview.manifest.stats.songs}
                  </div>
                  <div className="text-[11px] text-stone-500">Songs</div>
                </div>
                <div className="rounded-xl bg-white dark:bg-zinc-900 p-2.5 border border-stone-200/70 dark:border-zinc-800">
                  <div className="text-lg font-bold text-sky-500">
                    {preview.manifest.stats.sections}
                  </div>
                  <div className="text-[11px] text-stone-500">Bausteine</div>
                </div>
                <div className="rounded-xl bg-white dark:bg-zinc-900 p-2.5 border border-stone-200/70 dark:border-zinc-800">
                  <div className="text-lg font-bold text-emerald-500">
                    {Object.keys(preview.resolvedFiles).length} /{" "}
                    {preview.manifest.stats.mediaFiles}
                  </div>
                  <div className="text-[11px] text-stone-500">Dateien</div>
                </div>
                <div className="rounded-xl bg-white dark:bg-zinc-900 p-2.5 border border-stone-200/70 dark:border-zinc-800">
                  <div className="text-lg font-bold text-violet-500">
                    {preview.manifest.stats.versions}
                  </div>
                  <div className="text-[11px] text-stone-500">Versionen</div>
                </div>
              </div>
            </div>

            {preview.migrationsApplied.length > 0 && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs space-y-1">
                <div className="font-bold text-sky-700 dark:text-sky-300">
                  Angewendete Schema-Migrationen:
                </div>
                {preview.migrationsApplied.map((m, i) => (
                  <div key={i}>• {m}</div>
                ))}
              </div>
            )}

            {preview.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-1 text-amber-800 dark:text-amber-300">
                <div className="font-bold">Hinweise:</div>
                {preview.warnings.map((w, i) => (
                  <div key={i}>• {w}</div>
                ))}
              </div>
            )}

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-stone-200 dark:border-zinc-800 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={createSafetyBackup}
                onChange={(e) => setCreateSafetyBackup(e.target.checked)}
                className="mt-0.5 accent-amber-500"
              />
              <span>
                <strong>Sicherheits-Backup vor dem Restore erstellen</strong>{" "}
                (empfohlen – sichert den aktuellen Zustand automatisch, bevor
                überschrieben wird)
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={restoring}
                onClick={() => setPreview(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="button"
                disabled={restoring}
                onClick={() => void handleConfirmRestore()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {restoring
                  ? "Wird wiederhergestellt..."
                  : "Full Replace jetzt durchführen"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
