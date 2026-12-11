"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Sparkles,
  FileText,
  Music,
  Target,
  Activity,
  ChevronRight,
  Trophy,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { getBandLevel, SONG_STATUS_META } from "@/lib/gamification";
import type { SongStatus } from "@/types/songlab";
import { NewSongModal } from "@/components/NewSongModal";
import { stripMarkdown } from "@/components/RichTextRenderer";

const STATUS_ORDER: SongStatus[] = [
  "spark",
  "in_progress",
  "rehearsal_ready",
  "live_ready",
];

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `vor ${diffMin} Min.`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `vor ${diffHours} Std.`;
  const diffDays = Math.floor(diffHours / 24);
  return `vor ${diffDays} Tg.`;
}

export function DashboardView() {
  const { state, getProfileById } = useSongLab();
  const [statusFilter, setStatusFilter] = useState<SongStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const totalBandXp = useMemo(
    () => state.profiles.reduce((sum, p) => sum + p.xp, 0),
    [state.profiles]
  );
  const bandLevel = useMemo(() => getBandLevel(totalBandXp), [totalBandXp]);

  const filteredSongs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.songs.filter((song) => {
      if (statusFilter !== "all" && song.status !== statusFilter) return false;
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.idea.toLowerCase().includes(q) ||
        song.genres.some((g) => g.toLowerCase().includes(q)) ||
        song.vibes.some((v) => v.toLowerCase().includes(q))
      );
    });
  }, [state.songs, statusFilter, search]);

  const openQuests = useMemo(
    () => state.quests.filter((q) => q.status === "open").slice(0, 5),
    [state.quests]
  );

  return (
    <div className="space-y-6">
      {/* Hero / Band-Level Banner */}
      <section className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-gradient-to-br from-amber-500/15 via-white to-orange-500/10 dark:from-amber-500/15 dark:via-zinc-900 dark:to-orange-600/10 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-semibold">
              <Trophy className="w-3.5 h-3.5" />
              Band-Level {bandLevel.level}: {bandLevel.title}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Gemeinsam neue Songs für{" "}
              <span className="text-amber-600 dark:text-amber-400">#Hashtag</span>{" "}
              schmieden
            </h1>
            <p className="text-sm text-stone-600 dark:text-zinc-400">
              Starte einen kleinen Funken, feile an Text-Bausteinen oder lade eine
              Sprachmemo hoch – jeder Beitrag bringt die ganze Band weiter.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-bold text-sm shadow-lg shadow-amber-500/25 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Neue Song-Idee starten
            </button>

            <div className="w-full sm:w-64">
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-stone-600 dark:text-zinc-300">
                  Band-XP: <strong>{totalBandXp}</strong>
                </span>
                <span className="text-stone-500 dark:text-zinc-400">
                  {bandLevel.nextXp ? `Nächstes Level: ${bandLevel.nextXp}` : "Max Level!"}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
                  style={{ width: `${bandLevel.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Suche */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              statusFilter === "all"
                ? "bg-stone-900 text-white dark:bg-white dark:text-zinc-950 border-transparent"
                : "bg-white dark:bg-zinc-900 border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300"
            }`}
          >
            Alle ({state.songs.length})
          </button>
          {STATUS_ORDER.map((st) => {
            const meta = SONG_STATUS_META[st];
            const count = state.songs.filter((s) => s.status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? "bg-amber-500 text-zinc-950 border-amber-500"
                    : "bg-white dark:bg-zinc-900 border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300 hover:border-amber-500/40"
                }`}
              >
                {meta.emoji} {meta.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Songs, Genre oder Vibe suchen..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </section>

      {/* Hauptbereich: Song-Cards + Sidebar (Quests & Aktivität) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Song-Board */}
        <div className="lg:col-span-2 space-y-4">
          {filteredSongs.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-stone-300 dark:border-zinc-800 p-10 text-center">
              <Sparkles className="w-8 h-8 text-amber-500 mx-auto mb-3" />
              <h3 className="font-semibold text-base">Noch keine Songs in dieser Ansicht</h3>
              <p className="text-sm text-stone-500 dark:text-zinc-400 mt-1 mb-4">
                Starte direkt die erste Idee – auch ein einzelner Refrain oder eine Sprachmemo reicht!
              </p>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 text-zinc-950 text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Song-Idee starten
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredSongs.map((song) => {
                const statusMeta = SONG_STATUS_META[song.status];
                const creator = getProfileById(song.createdBy);
                const sectionCount = state.sections.filter(
                  (s) => s.songId === song.id
                ).length;
                const mediaCount = state.media.filter(
                  (m) => m.songId === song.id
                ).length;
                const songOpenQuests = state.quests.filter(
                  (q) => q.songId === song.id && q.status === "open"
                ).length;

                return (
                  <Link
                    key={song.id}
                    href={`/songs/${song.id}`}
                    className="group flex flex-col justify-between rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5 hover:border-amber-500/60 hover:shadow-lg hover:shadow-amber-500/5 transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.emoji} {statusMeta.label}
                        </span>
                        <span className="text-[11px] text-stone-400 dark:text-zinc-500">
                          {formatRelativeTime(song.updatedAt)}
                        </span>
                      </div>

                      <h2 className="text-lg font-bold tracking-tight group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
                        {song.title}
                      </h2>
                      <p className="text-sm text-stone-600 dark:text-zinc-400 mt-1.5 line-clamp-3">
                        {stripMarkdown(song.idea) || "Noch keine Beschreibung – öffne den Song zum Mitbauen!"}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {song.genres.map((g) => (
                          <span
                            key={g}
                            className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-300 text-[11px] font-medium"
                          >
                            {g}
                          </span>
                        ))}
                        {song.musicalKey && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-medium">
                            {song.musicalKey}
                            {song.bpm ? ` · ${song.bpm} BPM` : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 dark:border-zinc-800 flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1" title="Text-Bausteine">
                          <FileText className="w-3.5 h-3.5" />
                          {sectionCount}
                        </span>
                        <span className="inline-flex items-center gap-1" title="Musik-Ideen">
                          <Music className="w-3.5 h-3.5" />
                          {mediaCount}
                        </span>
                        {songOpenQuests > 0 && (
                          <span
                            className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold"
                            title="Offene Quests"
                          >
                            <Target className="w-3.5 h-3.5" />
                            {songOpenQuests}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {creator && (
                          <span className="text-[11px]">von {creator.displayName}</span>
                        )}
                        <ChevronRight className="w-4 h-4 text-stone-400 group-hover:translate-x-0.5 transition" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Rechte Spalte: Offene Quests & Aktivitäts-Feed */}
        <aside className="space-y-5">
          {/* Offene Quests */}
          <div className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Target className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-sm">Offene Band-Quests</h3>
            </div>
            {openQuests.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Aktuell keine offenen Hilferufe – starte eine Quest direkt in einem Song!
              </p>
            ) : (
              <div className="space-y-2.5">
                {openQuests.map((q) => {
                  const song = state.songs.find((s) => s.id === q.songId);
                  return (
                    <Link
                      key={q.id}
                      href={`/songs/${q.songId}`}
                      className="block rounded-xl border border-stone-200/70 dark:border-zinc-800 p-3 hover:border-amber-500/50 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold leading-snug">
                          {q.title}
                        </span>
                        <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                          +{q.xpReward} XP
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1 flex items-center justify-between">
                        <span>{song?.title}</span>
                        {q.instrumentTag && (
                          <span className="text-sky-600 dark:text-sky-400">
                            {q.instrumentTag}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Aktivitäts-Feed */}
          <div className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-sky-500" />
              <h3 className="font-bold text-sm">Was ist neu?</h3>
            </div>
            <div className="space-y-3">
              {state.activities.slice(0, 8).map((act) => {
                const actor = getProfileById(act.actorId);
                return (
                  <div key={act.id} className="flex items-start gap-2.5 text-xs">
                    <span
                      className="w-6 h-6 rounded-lg text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: actor?.avatarColor || "#f59e0b" }}
                    >
                      {(actor?.displayName || "?").slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-stone-700 dark:text-zinc-300 leading-snug">
                        <strong className="font-semibold">
                          {actor?.displayName || "Bandmitglied"}
                        </strong>{" "}
                        {act.summary}
                      </p>
                      <div className="text-[11px] text-stone-400 dark:text-zinc-500 mt-0.5 flex items-center gap-2">
                        <span>{formatRelativeTime(act.createdAt)}</span>
                        {act.xpAwarded > 0 && (
                          <span className="text-amber-600 dark:text-amber-400 font-semibold">
                            +{act.xpAwarded} XP
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      <NewSongModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
