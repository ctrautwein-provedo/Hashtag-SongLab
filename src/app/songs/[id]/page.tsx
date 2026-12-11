"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Share2,
  FileText,
  Music,
  Target,
  Trash2,
  Edit3,
  Check,
  Users,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import {
  GENRE_SUGGESTIONS,
  SONG_STATUS_META,
  VIBE_SUGGESTIONS,
} from "@/lib/gamification";
import { LyricsEditorTab } from "@/components/LyricsEditorTab";
import { MediaHubTab } from "@/components/MediaHubTab";
import { QuestsDiscussionTab } from "@/components/QuestsDiscussionTab";
import { RichTextEditor } from "@/components/RichTextEditor";
import { RichTextRenderer } from "@/components/RichTextRenderer";
import type { SongStatus } from "@/types/songlab";

const STATUS_OPTIONS: SongStatus[] = [
  "spark",
  "in_progress",
  "rehearsal_ready",
  "live_ready",
];

export default function SongDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    state,
    currentUser,
    getProfileById,
    updateSong,
    deleteSong,
    pushToast,
  } = useSongLab();

  const [activeTab, setActiveTab] = useState<"lyrics" | "media" | "quests">(
    "lyrics"
  );
  const [editingMeta, setEditingMeta] = useState(false);

  const song = state.songs.find((s) => s.id === params.id);

  const [draftTitle, setDraftTitle] = useState(song?.title ?? "");
  const [draftIdea, setDraftIdea] = useState(song?.idea ?? "");
  const [draftGenres, setDraftGenres] = useState<string[]>(song?.genres ?? []);
  const [draftCustomGenre, setDraftCustomGenre] = useState("");
  const [draftVibes, setDraftVibes] = useState<string[]>(song?.vibes ?? []);
  const [draftKey, setDraftKey] = useState(song?.musicalKey ?? "");
  const [draftBpm, setDraftBpm] = useState(song?.bpm ? String(song.bpm) : "");
  const [draftNotes, setDraftNotes] = useState(song?.notes ?? "");

  // Automatische Album-Credits: Alle Bandmitglieder, die beigetragen haben
  const credits = useMemo(() => {
    if (!song) return [];
    const roleMap = new Map<string, Set<string>>();
    const addCredit = (userId: string, contribution: string) => {
      if (!roleMap.has(userId)) roleMap.set(userId, new Set());
      roleMap.get(userId)!.add(contribution);
    };

    addCredit(song.createdBy, "Idee");
    state.sections
      .filter((s) => s.songId === song.id)
      .forEach((s) => addCredit(s.updatedBy, "Text"));
    state.versions
      .filter((v) => v.songId === song.id)
      .forEach((v) => addCredit(v.createdBy, "Text"));
    state.media
      .filter((m) => m.songId === song.id)
      .forEach((m) => addCredit(m.uploadedBy, "Musik / Noten"));
    state.comments
      .filter((c) => c.songId === song.id)
      .forEach((c) => addCredit(c.authorId, "Feedback"));

    return Array.from(roleMap.entries()).map(([userId, roles]) => ({
      profile: getProfileById(userId),
      roles: Array.from(roles),
    }));
  }, [song, state.sections, state.versions, state.media, state.comments, getProfileById]);

  if (!song) {
    return (
      <div className="rounded-3xl border border-stone-200 dark:border-zinc-800 p-10 text-center space-y-4">
        <h2 className="text-lg font-bold">Song nicht gefunden</h2>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Zurück zum Song-Board
        </Link>
      </div>
    );
  }

  const sectionCount = state.sections.filter((s) => s.songId === song.id).length;
  const mediaCount = state.media.filter((m) => m.songId === song.id).length;
  const openQuestCount = state.quests.filter(
    (q) => q.songId === song.id && q.status === "open"
  ).length;

  // Song-Reifegrad (0 - 100%)
  const maturityScore = Math.min(
    100,
    (song.idea ? 15 : 0) +
      Math.min(45, sectionCount * 15) +
      Math.min(25, mediaCount * 15) +
      (credits.length >= 2 ? 15 : 5)
  );

  const canDelete =
    currentUser?.role === "admin" || currentUser?.id === song.createdBy;

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = `🎵 Hey #Hashtag! Schaut mal bei unserem Song „${song.title}“ im SongLab vorbei und baut mit: ${url}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: song.title, text, url });
      } else {
        await navigator.clipboard.writeText(text);
        pushToast(
          "Link für die Bandgruppe kopiert! 📲",
          "Einfach in WhatsApp oder Signal einfügen."
        );
      }
    } catch {
      // Abgebrochen durch Nutzer
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalGenres = draftCustomGenre.trim()
      ? Array.from(new Set([...draftGenres, draftCustomGenre.trim()]))
      : draftGenres;
    await updateSong(song.id, {
      title: draftTitle.trim() || song.title,
      idea: draftIdea,
      genres: finalGenres,
      vibes: draftVibes,
      musicalKey: draftKey,
      bpm: draftBpm ? Number(draftBpm) : null,
      notes: draftNotes,
    });
    setDraftCustomGenre("");
    setEditingMeta(false);
    pushToast("Song-Steckbrief aktualisiert");
  };

  const handleDelete = async () => {
    if (!confirm(`Song „${song.title}“ wirklich dauerhaft löschen?`)) return;
    await deleteSong(song.id);
    router.push("/");
  };

  return (
    <div className="space-y-6">
      {/* Top-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-amber-500 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Alle Songs
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-amber-500 text-xs font-semibold transition cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-amber-500" />
            In Bandgruppe teilen
          </button>

          {canDelete && (
            <button
              type="button"
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Löschen
            </button>
          )}
        </div>
      </div>

      {/* Song-Header & Steckbrief */}
      <section className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            {/* Status-Pipeline zum Umschalten */}
            <div className="flex flex-wrap items-center gap-1.5">
              {STATUS_OPTIONS.map((st) => {
                const meta = SONG_STATUS_META[st];
                const active = song.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => void updateSong(song.id, { status: st })}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? meta.badgeClass + " ring-2 ring-amber-500/30"
                        : "border-stone-200 dark:border-zinc-800 text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200"
                    }`}
                  >
                    {meta.emoji} {meta.label}
                  </button>
                );
              })}
            </div>

            {editingMeta ? (
              <form onSubmit={handleSaveMeta} className="space-y-3 pt-2">
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 font-bold text-lg"
                />
                <RichTextEditor
                  rows={3}
                  value={draftIdea}
                  onChange={setDraftIdea}
                  placeholder="Idee / Botschaft formatieren..."
                />
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                    Musikstil / Genre
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(new Set([...GENRE_SUGGESTIONS, ...draftGenres])).map((g) => {
                      const active = draftGenres.includes(g);
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() =>
                            setDraftGenres((prev) =>
                              prev.includes(g)
                                ? prev.filter((x) => x !== g)
                                : [...prev, g]
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                            active
                              ? "bg-amber-500 text-zinc-950 border-amber-500"
                              : "bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300"
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={draftCustomGenre}
                    onChange={(e) => setDraftCustomGenre(e.target.value)}
                    placeholder="Eigenes Genre ergänzen (optional)..."
                    className="w-full px-3 py-1.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                    Stimmung / Vibe
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(new Set([...VIBE_SUGGESTIONS, ...draftVibes])).map((v) => {
                      const active = draftVibes.includes(v);
                      return (
                        <button
                          key={v}
                          type="button"
                          onClick={() =>
                            setDraftVibes((prev) =>
                              prev.includes(v)
                                ? prev.filter((x) => x !== v)
                                : [...prev, v]
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                            active
                              ? "bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-500/50"
                              : "bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300"
                          }`}
                        >
                          #{v}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={draftKey}
                    onChange={(e) => setDraftKey(e.target.value)}
                    placeholder="Tonart (z. B. G-Dur)"
                    className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
                  />
                  <input
                    type="number"
                    value={draftBpm}
                    onChange={(e) => setDraftBpm(e.target.value)}
                    placeholder="BPM"
                    className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
                  />
                </div>
                <RichTextEditor
                  rows={3}
                  compact
                  value={draftNotes}
                  onChange={setDraftNotes}
                  placeholder="Notizen / Referenzen..."
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-amber-500 text-zinc-950 text-xs font-bold cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Speichern
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMeta(false)}
                    className="px-3 py-1.5 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs cursor-pointer"
                  >
                    Abbrechen
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex items-center gap-2 pt-1">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    {song.title}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftTitle(song.title);
                      setDraftIdea(song.idea);
                      setDraftGenres(song.genres);
                      setDraftCustomGenre("");
                      setDraftVibes(song.vibes);
                      setDraftKey(song.musicalKey);
                      setDraftBpm(song.bpm ? String(song.bpm) : "");
                      setDraftNotes(song.notes);
                      setEditingMeta(true);
                    }}
                    title="Steckbrief bearbeiten"
                    className="p-1.5 rounded-lg text-stone-400 hover:text-amber-500 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
                {song.idea && (
                  <div className="pt-1">
                    <RichTextRenderer content={song.idea} />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {song.genres.map((g) => (
                    <span
                      key={g}
                      className="px-2.5 py-0.5 rounded-lg bg-stone-100 dark:bg-zinc-800 text-xs font-medium"
                    >
                      {g}
                    </span>
                  ))}
                  {song.vibes.map((v) => (
                    <span
                      key={v}
                      className="px-2.5 py-0.5 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-medium"
                    >
                      #{v}
                    </span>
                  ))}
                  {song.musicalKey && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                      Tonart: {song.musicalKey}
                    </span>
                  )}
                  {song.bpm && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                      {song.bpm} BPM
                    </span>
                  )}
                </div>
                {song.notes && (
                  <div className="mt-2 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200/70 dark:border-zinc-800 p-3 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                      Notizen & Referenzen
                    </div>
                    <RichTextRenderer content={song.notes} compact />
                  </div>
                )}
              </>
            )}
          </div>

          {/* Song-Reifegrad & Album-Credits */}
          <div className="w-full md:w-72 shrink-0 rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/70 p-4 space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Song-Fortschritt</span>
                <span className="text-amber-600 dark:text-amber-400">
                  {maturityScore}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500"
                  style={{ width: `${maturityScore}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-2">
                <Users className="w-3.5 h-3.5" />
                Album-Credits ({credits.length})
              </div>
              <div className="space-y-1.5">
                {credits.map(({ profile, roles }) => (
                  <div
                    key={profile?.id ?? roles.join("-")}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold truncate">
                      {profile?.displayName ?? "Bandmitglied"}
                    </span>
                    <span className="text-[11px] text-stone-500 dark:text-zinc-400 shrink-0">
                      {roles.join(" · ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 dark:border-zinc-800 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("lyrics")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            activeTab === "lyrics"
              ? "bg-amber-500 text-zinc-950 shadow-sm"
              : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
          }`}
        >
          <FileText className="w-4 h-4" />
          Songtext & Akkorde ({sectionCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("media")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            activeTab === "media"
              ? "bg-amber-500 text-zinc-950 shadow-sm"
              : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
          }`}
        >
          <Music className="w-4 h-4" />
          Musik-Ideen & Noten ({mediaCount})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("quests")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            activeTab === "quests"
              ? "bg-amber-500 text-zinc-950 shadow-sm"
              : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
          }`}
        >
          <Target className="w-4 h-4" />
          Quests & Diskussion
          {openQuestCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-zinc-950/20 text-xs font-bold">
              {openQuestCount}
            </span>
          )}
        </button>
      </div>

      {/* Tab-Inhalt */}
      {activeTab === "lyrics" && <LyricsEditorTab songId={song.id} />}
      {activeTab === "media" && <MediaHubTab songId={song.id} />}
      {activeTab === "quests" && <QuestsDiscussionTab songId={song.id} />}
    </div>
  );
}
