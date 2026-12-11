"use client";

import React, { useMemo, useState } from "react";
import { Target, CheckCircle2, Plus, MessageSquare } from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { BAND_INSTRUMENTS } from "@/lib/gamification";

interface QuestsDiscussionTabProps {
  songId: string;
}

export function QuestsDiscussionTab({ songId }: QuestsDiscussionTabProps) {
  const {
    state,
    getProfileById,
    createQuest,
    completeQuest,
    addComment,
  } = useSongLab();

  const [questTitle, setQuestTitle] = useState("");
  const [questDesc, setQuestDesc] = useState("");
  const [questXp, setQuestXp] = useState(30);
  const [questInstrument, setQuestInstrument] = useState("");
  const [chatMessage, setChatMessage] = useState("");

  const quests = useMemo(
    () => state.quests.filter((q) => q.songId === songId),
    [state.quests, songId]
  );

  const generalComments = useMemo(
    () =>
      state.comments.filter(
        (c) => c.songId === songId && c.sectionId === null
      ),
    [state.comments, songId]
  );

  const handleCreateQuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questTitle.trim()) return;
    await createQuest({
      songId,
      title: questTitle,
      description: questDesc,
      xpReward: questXp,
      instrumentTag: questInstrument || undefined,
    });
    setQuestTitle("");
    setQuestDesc("");
    setQuestInstrument("");
    setQuestXp(30);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    await addComment({
      songId,
      sectionId: null,
      body: chatMessage,
    });
    setChatMessage("");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Offene Quests / Hilferufe */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Target className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="font-bold text-base">Band-Quests & Hilferufe</h3>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Pinne konkrete Mini-Aufgaben, damit jeder weiß, wo Hilfe gebraucht wird.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateQuest} className="space-y-2.5">
            <input
              type="text"
              required
              value={questTitle}
              onChange={(e) => setQuestTitle(e.target.value)}
              placeholder="z. B. Gesucht: 2. Strophe oder Bassline für die Bridge"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm"
            />
            <textarea
              rows={2}
              value={questDesc}
              onChange={(e) => setQuestDesc(e.target.value)}
              placeholder="Kurze Beschreibung (optional)..."
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={questInstrument}
                onChange={(e) => setQuestInstrument(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
              >
                <option value="">Alle Instrumente / Offen</option>
                {BAND_INSTRUMENTS.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
              <select
                value={questXp}
                onChange={(e) => setQuestXp(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs font-semibold"
              >
                <option value={20}>+20 XP</option>
                <option value={30}>+30 XP</option>
                <option value={40}>+40 XP</option>
                <option value={50}>+50 XP</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Quest pinnen
              </button>
            </div>
          </form>

          <div className="space-y-2.5 pt-2">
            {quests.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Noch keine Quests für diesen Song angelegt.
              </p>
            ) : (
              quests.map((q) => {
                const creator = getProfileById(q.createdBy);
                const completer = q.completedBy
                  ? getProfileById(q.completedBy)
                  : null;
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-3.5 transition ${
                      q.status === "completed"
                        ? "border-emerald-500/30 bg-emerald-500/5 opacity-80"
                        : "border-stone-200 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold flex items-center gap-1.5">
                          {q.status === "completed" && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          )}
                          <span
                            className={
                              q.status === "completed" ? "line-through" : ""
                            }
                          >
                            {q.title}
                          </span>
                        </div>
                        {q.description && (
                          <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1">
                            {q.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                        +{q.xpReward} XP
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-zinc-400">
                      <div className="flex items-center gap-2">
                        <span>von {creator?.displayName}</span>
                        {q.instrumentTag && (
                          <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 font-medium">
                            {q.instrumentTag}
                          </span>
                        )}
                      </div>
                      {q.status === "open" ? (
                        <button
                          type="button"
                          onClick={() => void completeQuest(q.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Als erledigt markieren
                        </button>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                          Erledigt von {completer?.displayName}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Allgemeiner Song-Chat / Proberaum-Notizen */}
      <div className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between space-y-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-sky-500" />
            <div>
              <h3 className="font-bold text-base">Song-Diskussion</h3>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Allgemeine Ideen, Feedback zur Stimmung oder Absprachen für die nächste Probe.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {generalComments.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400 py-6 text-center">
                Noch keine allgemeinen Nachrichten zu diesem Song. Schreib den ersten Gedanken!
              </p>
            ) : (
              generalComments.map((c) => {
                const author = getProfileById(c.authorId);
                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-stone-200/70 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/60 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold">
                        {author?.displayName ?? "Bandmitglied"}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {new Date(c.createdAt).toLocaleString("de-DE")}
                      </span>
                    </div>
                    <p className="text-stone-700 dark:text-zinc-300 leading-relaxed">
                      {c.body}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <form onSubmit={handleSendChat} className="flex gap-2 pt-2 border-t border-stone-100 dark:border-zinc-800">
          <input
            type="text"
            required
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            placeholder="Gedanke zum Song teilen..."
            className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
          >
            Senden
          </button>
        </form>
      </div>
    </div>
  );
}
