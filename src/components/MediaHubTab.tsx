"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Upload,
  Mic,
  Square,
  FileAudio,
  FileText,
  Music,
  Trash2,
  Download,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { BAND_INSTRUMENTS, KUDO_META } from "@/lib/gamification";
import { WaveformPlayer } from "@/components/WaveformPlayer";
import { MusicXmlViewer } from "@/components/MusicXmlViewer";
import type { KudoKind, MediaFileType } from "@/types/songlab";

interface MediaHubTabProps {
  songId: string;
}

function detectFileType(file: File): MediaFileType {
  const name = file.name.toLowerCase();
  if (
    file.type.startsWith("audio/") ||
    name.endsWith(".mp3") ||
    name.endsWith(".wav") ||
    name.endsWith(".m4a") ||
    name.endsWith(".ogg") ||
    name.endsWith(".webm")
  ) {
    return "audio";
  }
  if (file.type === "application/pdf" || name.endsWith(".pdf")) {
    return "pdf";
  }
  if (name.endsWith(".musicxml") || name.endsWith(".xml")) {
    return "musicxml";
  }
  return "text";
}

export function MediaHubTab({ songId }: MediaHubTabProps) {
  const {
    state,
    currentUser,
    getProfileById,
    addMediaAsset,
    deleteMediaAsset,
    toggleKudo,
    pushToast,
  } = useSongLab();

  const [title, setTitle] = useState("");
  const [sectionId, setSectionId] = useState<string>("");
  const [instruments, setInstruments] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Mikrofon-Direktaufnahme
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const sections = useMemo(
    () =>
      state.sections
        .filter((s) => s.songId === songId)
        .sort((a, b) => a.position - b.position),
    [state.sections, songId]
  );

  const mediaList = useMemo(
    () => state.media.filter((m) => m.songId === songId),
    [state.media, songId]
  );

  const toggleInstrument = (inst: string) => {
    setInstruments((prev) =>
      prev.includes(inst) ? prev.filter((x) => x !== inst) : [...prev, inst]
    );
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    try {
      const fileType = detectFileType(selectedFile);
      await addMediaAsset({
        songId,
        sectionId: sectionId || null,
        title: title.trim() || selectedFile.name.replace(/\.[^.]+$/, ""),
        fileType,
        mimeType: selectedFile.type || "application/octet-stream",
        file: selectedFile,
        instruments,
      });
      setTitle("");
      setSelectedFile(null);
      setInstruments([]);
      setSectionId("");
    } finally {
      setUploading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        await addMediaAsset({
          songId,
          sectionId: sectionId || null,
          title:
            title.trim() ||
            `Sprachmemo (${new Date().toLocaleTimeString("de-DE", {
              hour: "2-digit",
              minute: "2-digit",
            })})`,
          fileType: "audio",
          mimeType: blob.type || "audio/webm",
          file: blob,
          instruments:
            instruments.length > 0
              ? instruments
              : currentUser?.instruments.slice(0, 1) || [],
        });
        setTitle("");
      };
      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      pushToast(
        "Mikrofon nicht verfügbar",
        "Bitte erlaube den Mikrofonzugriff im Browser oder lade eine MP3/M4A-Datei hoch."
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    recorderRef.current?.stop();
    setIsRecording(false);
  };

  return (
    <div className="space-y-6">
      {/* Upload & Direktaufnahme Karte */}
      <div className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base">Musik-Idee teilen</h3>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Lade MP3/M4A/WAV, PDF, Text oder MusicXML (.musicxml / .xml) hoch –
              oder nimm direkt eine Sprachmemo auf!
            </p>
          </div>

          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              isRecording
                ? "bg-rose-500 hover:bg-rose-400 text-white animate-pulse"
                : "bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-500/30"
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                Stopp & speichern ({recordSeconds}s)
              </>
            ) : (
              <>
                <Mic className="w-4 h-4" />
                Sprachmemo direkt aufnehmen
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleUploadSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titel der Idee (z. B. 'Gitarren-Riff Refrain')"
              className="px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm"
            />
            <select
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm"
            >
              <option value="">Gesamter Song (kein bestimmter Teil)</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  Zu Baustein: {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {BAND_INSTRUMENTS.map((inst) => {
              const active = instruments.includes(inst);
              return (
                <button
                  key={inst}
                  type="button"
                  onClick={() => toggleInstrument(inst)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    active
                      ? "bg-amber-500 text-zinc-950 border-amber-500"
                      : "bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300"
                  }`}
                >
                  {inst}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-stone-300 dark:border-zinc-700 hover:border-amber-500 cursor-pointer text-xs text-stone-600 dark:text-zinc-300 transition">
              <Upload className="w-4 h-4 text-amber-500" />
              <span>
                {selectedFile
                  ? `Ausgewählt: ${selectedFile.name}`
                  : "Datei wählen (MP3, WAV, M4A, PDF, TXT, MusicXML)"}
              </span>
              <input
                type="file"
                accept=".mp3,.wav,.m4a,.ogg,.webm,.pdf,.txt,.xml,.musicxml,audio/*,application/pdf,text/plain"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </label>
            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs disabled:opacity-40 transition cursor-pointer"
            >
              {uploading ? "Lädt hoch..." : "Hochladen (+25 XP)"}
            </button>
          </div>
        </form>
      </div>

      {/* Liste der Musik-Ideen */}
      {mediaList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 dark:border-zinc-800 p-10 text-center text-sm text-stone-500 dark:text-zinc-400">
          Noch keine Musik-Dateien vorhanden. Lade eine Sprachmemo, PDF oder MusicXML-Noten hoch!
        </div>
      ) : (
        <div className="space-y-4">
          {mediaList.map((item) => {
            const uploader = getProfileById(item.uploadedBy);
            const linkedSection = sections.find((s) => s.id === item.sectionId);
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold uppercase">
                        {item.fileType === "audio" && <FileAudio className="w-3 h-3" />}
                        {item.fileType === "musicxml" && <Music className="w-3 h-3" />}
                        {(item.fileType === "pdf" || item.fileType === "text") && (
                          <FileText className="w-3 h-3" />
                        )}
                        {item.fileType}
                      </span>
                      <h4 className="font-bold text-base">{item.title}</h4>
                      {linkedSection && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[11px] font-medium">
                          {linkedSection.label}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
                      <span>von {uploader?.displayName ?? "Bandmitglied"}</span>
                      {item.instruments.map((inst) => (
                        <span
                          key={inst}
                          className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-zinc-300 text-[11px]"
                        >
                          {inst}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.url && (
                      <a
                        href={item.url}
                        download={item.title}
                        className="p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-500"
                        title="Herunterladen"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteMediaAsset(item.id)}
                      className="p-2 rounded-lg text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Löschen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Medien-Vorschau je nach Typ */}
                {item.fileType === "audio" && item.url && (
                  <WaveformPlayer
                    mediaId={item.id}
                    songId={songId}
                    audioUrl={item.url}
                  />
                )}

                {item.fileType === "musicxml" && item.textContent && (
                  <MusicXmlViewer xmlContent={item.textContent} />
                )}

                {item.fileType === "pdf" && item.url && (
                  <iframe
                    src={item.url}
                    title={item.title}
                    className="w-full h-[480px] rounded-xl border border-stone-200 dark:border-zinc-800 bg-white"
                  />
                )}

                {item.fileType === "text" && item.textContent && (
                  <pre className="whitespace-pre-wrap font-mono text-xs sm:text-sm p-4 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800">
                    {item.textContent}
                  </pre>
                )}

                {/* Kudos für Musik-Ideen */}
                <div className="pt-2 border-t border-stone-100 dark:border-zinc-800 flex flex-wrap gap-1.5">
                  {(Object.keys(KUDO_META) as KudoKind[]).map((kind) => {
                    const meta = KUDO_META[kind];
                    const matches = state.kudos.filter(
                      (k) =>
                        k.targetType === "media" &&
                        k.targetId === item.id &&
                        k.kind === kind
                    );
                    const mine = matches.some(
                      (k) => k.fromUserId === currentUser?.id
                    );
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() =>
                          void toggleKudo({
                            songId,
                            targetType: "media",
                            targetId: item.id,
                            kind,
                            toUserId: item.uploadedBy,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition cursor-pointer ${
                          mine
                            ? "bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300 font-semibold"
                            : "border-stone-200 dark:border-zinc-800 text-stone-500 dark:text-zinc-400 hover:border-amber-500/40"
                        }`}
                      >
                        <span>{meta.emoji}</span>
                        <span>{meta.label}</span>
                        {matches.length > 0 && <span>{matches.length}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
