"use client";

import React, { useMemo, useState } from "react";
import { diffWords } from "diff";
import {
  Plus,
  History,
  Edit3,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  Trash2,
  RotateCcw,
  MessageSquare,
  Sparkles,
  Minus,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { KUDO_META, SECTION_TYPE_META } from "@/lib/gamification";
import { getUnlockedKudoKinds } from "@/lib/rewards";
import { ChordProRenderer } from "@/components/ChordProRenderer";
import type { KudoKind, SectionType, SongSection } from "@/types/songlab";

const SECTION_TYPES: SectionType[] = [
  "intro",
  "verse",
  "pre_chorus",
  "chorus",
  "bridge",
  "outro",
  "instrumental",
];

interface LyricsEditorTabProps {
  songId: string;
}

export function LyricsEditorTab({ songId }: LyricsEditorTabProps) {
  const {
    state,
    currentUser,
    getProfileById,
    addSection,
    updateSectionContent,
    moveSection,
    deleteSection,
    restoreSectionVersion,
    addComment,
    acceptSuggestion,
    toggleKudo,
  } = useSongLab();

  const [transpose, setTranspose] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [changeNote, setChangeNote] = useState("");

  const [historySectionId, setHistorySectionId] = useState<string | null>(null);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [isSuggestion, setIsSuggestion] = useState(false);
  const [suggestedContent, setSuggestedContent] = useState("");

  const [addingType, setAddingType] = useState<SectionType>("verse");
  const [addingLabel, setAddingLabel] = useState("Strophe 2");
  const [showAddForm, setShowAddForm] = useState(false);

  const sections = useMemo(
    () =>
      state.sections
        .filter((s) => s.songId === songId)
        .sort((a, b) => a.position - b.position),
    [state.sections, songId]
  );

  const startEdit = (sec: SongSection) => {
    setEditingId(sec.id);
    setDraftLabel(sec.label);
    setDraftContent(sec.content);
    setChangeNote("");
  };

  const handleSaveEdit = async (sectionId: string) => {
    await updateSectionContent(sectionId, draftContent, changeNote, draftLabel);
    setEditingId(null);
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingLabel.trim()) return;
    await addSection(songId, addingType, addingLabel, "");
    setShowAddForm(false);
    setAddingLabel("Strophe");
  };

  const handleSubmitComment = async (e: React.FormEvent, sectionId: string) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    await addComment({
      songId,
      sectionId,
      body: commentBody,
      isSuggestion,
      suggestedContent: isSuggestion ? suggestedContent : undefined,
    });
    setCommentBody("");
    setSuggestedContent("");
    setIsSuggestion(false);
  };

  const historySection = sections.find((s) => s.id === historySectionId);
  const historyVersions = useMemo(
    () =>
      state.versions
        .filter((v) => v.sectionId === historySectionId)
        .sort((a, b) => b.versionNumber - a.versionNumber),
    [state.versions, historySectionId]
  );

  return (
    <div className="space-y-5">
      {/* Toolbar: Transponieren & Baustein hinzufügen */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-stone-500 dark:text-zinc-400">
            ChordPro Transponieren:
          </span>
          <div className="inline-flex items-center rounded-xl border border-stone-200 dark:border-zinc-700 overflow-hidden">
            <button
              type="button"
              onClick={() => setTranspose((t) => Math.max(-6, t - 1))}
              className="px-2.5 py-1.5 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              title="1 Halbton tiefer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-3 py-1 font-mono font-bold text-amber-600 dark:text-amber-400 min-w-[3.5rem] text-center">
              {transpose > 0 ? `+${transpose}` : transpose} HT
            </span>
            <button
              type="button"
              onClick={() => setTranspose((t) => Math.min(6, t + 1))}
              className="px-2.5 py-1.5 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              title="1 Halbton höher"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setTranspose(transpose === 2 ? 0 : 2)}
            className={`px-2.5 py-1.5 rounded-xl border font-medium transition cursor-pointer ${
              transpose === 2
                ? "bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-500/40"
                : "border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:border-sky-500/40"
            }`}
          >
            🎷 Klarinette in B (+2)
          </button>
          {transpose !== 0 && (
            <button
              type="button"
              onClick={() => setTranspose(0)}
              className="text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200 underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Baustein hinzufügen
        </button>
      </div>

      {/* Formular: Neuen Baustein anlegen */}
      {showAddForm && (
        <form
          onSubmit={handleCreateSection}
          className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-[11px] font-semibold uppercase text-stone-500 dark:text-zinc-400 mb-1">
              Typ
            </label>
            <select
              value={addingType}
              onChange={(e) => {
                const nextType = e.target.value as SectionType;
                setAddingType(nextType);
                setAddingLabel(SECTION_TYPE_META[nextType].label);
              }}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
            >
              {SECTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {SECTION_TYPE_META[t].label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-[11px] font-semibold uppercase text-stone-500 dark:text-zinc-400 mb-1">
              Bezeichnung
            </label>
            <input
              type="text"
              required
              value={addingLabel}
              onChange={(e) => setAddingLabel(e.target.value)}
              placeholder="z. B. Strophe 2 oder Refrain"
              className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 text-zinc-950 text-sm font-semibold cursor-pointer"
            >
              Anlegen (+20 XP)
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 text-sm cursor-pointer"
            >
              Abbrechen
            </button>
          </div>
        </form>
      )}

      {/* Liste der Song-Bausteine */}
      {sections.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-stone-300 dark:border-zinc-800 p-10 text-center">
          <p className="text-sm text-stone-500 dark:text-zinc-400">
            Dieser Song hat noch keine Text-Bausteine. Füge z. B. eine Strophe oder
            ein Refrain-Fragment hinzu!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, idx) => {
            const typeMeta = SECTION_TYPE_META[sec.sectionType];
            const updater = getProfileById(sec.updatedBy);
            const secVersions = state.versions.filter((v) => v.sectionId === sec.id);
            const secComments = state.comments.filter((c) => c.sectionId === sec.id);
            const isEditing = editingId === sec.id;
            const commentsVisible = openCommentsId === sec.id;

            return (
              <div
                key={sec.id}
                className={`rounded-2xl border border-stone-200/80 dark:border-zinc-800 border-l-4 ${typeMeta.accent} bg-white dark:bg-zinc-900/95 p-4 sm:p-5 shadow-sm`}
              >
                {/* Baustein-Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-zinc-800 text-[11px] font-bold tracking-wider uppercase text-stone-600 dark:text-zinc-300">
                      {typeMeta.shortLabel}
                    </span>
                    <h3 className="font-bold text-base">{sec.label}</h3>
                    <span className="text-xs text-stone-400 dark:text-zinc-500">
                      · zuletzt von {updater?.displayName ?? "Band"} (v
                      {Math.max(1, secVersions.length)})
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void moveSection(sec.id, "up")}
                      title="Nach oben"
                      className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => void moveSection(sec.id, "down")}
                      title="Nach unten"
                      className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistorySectionId(sec.id)}
                      title="Versionsverlauf & Zeitreise"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Verlauf</span>
                    </button>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(sec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Bearbeiten
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteSection(sec.id)}
                      title="Baustein löschen"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Inhalt oder Editor */}
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={draftLabel}
                      onChange={(e) => setDraftLabel(e.target.value)}
                      className="w-full sm:w-72 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm font-semibold"
                    />
                    <textarea
                      rows={6}
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      placeholder="Schreibe einfach Text – oder nutze eckige Klammern für Akkorde, z. B. [G]Wir stehen [D]hier..."
                      className="w-full p-3.5 rounded-xl border border-amber-500/50 bg-stone-50 dark:bg-zinc-950 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={changeNote}
                        onChange={(e) => setChangeNote(e.target.value)}
                        placeholder="Kurze Änderungsnotiz (z. B. 'Reim in Zeile 3 verbessert')"
                        className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handleSaveEdit(sec.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          Als neue Version speichern (+15 XP)
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                          Abbrechen
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-1">
                    <ChordProRenderer content={sec.content} transpose={transpose} />
                  </div>
                )}

                {/* Fußzeile: Kudos & Kommentare/Vorschläge */}
                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(() => {
                      const unlockedSet = new Set(
                        getUnlockedKudoKinds(currentUser?.flairState)
                      );
                      return (Object.keys(KUDO_META) as KudoKind[]).filter(
                        (kind) =>
                          unlockedSet.has(kind) ||
                          state.kudos.some(
                            (k) =>
                              k.targetType === "section" &&
                              k.targetId === sec.id &&
                              k.kind === kind
                          )
                      );
                    })().map((kind) => {
                      const meta = KUDO_META[kind];
                      const matches = state.kudos.filter(
                        (k) =>
                          k.targetType === "section" &&
                          k.targetId === sec.id &&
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
                              targetType: "section",
                              targetId: sec.id,
                              kind,
                              toUserId: sec.updatedBy,
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition cursor-pointer ${
                            mine
                              ? "bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300 font-semibold"
                              : "border-stone-200 dark:border-zinc-800 text-stone-500 dark:text-zinc-400 hover:border-amber-500/40"
                          }`}
                        >
                          <span>{meta.emoji}</span>
                          <span className="hidden sm:inline">{meta.label}</span>
                          {matches.length > 0 && <span>{matches.length}</span>}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = commentsVisible ? null : sec.id;
                      setOpenCommentsId(next);
                      setSuggestedContent(sec.content);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Kommentare & Vorschläge ({secComments.length})
                  </button>
                </div>

                {/* Kommentare & Alternativ-Vorschläge */}
                {commentsVisible && (
                  <div className="mt-4 pt-4 border-t border-stone-100 dark:border-zinc-800 space-y-3">
                    {secComments.map((com) => {
                      const author = getProfileById(com.authorId);
                      return (
                        <div
                          key={com.id}
                          className={`rounded-xl p-3 text-xs border ${
                            com.isSuggestion
                              ? "border-sky-500/30 bg-sky-500/5"
                              : "border-stone-200/70 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold">
                              {author?.displayName ?? "Bandmitglied"}
                              {com.isSuggestion && (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[10px] font-semibold">
                                  Text-Alternative
                                </span>
                              )}
                            </span>
                            {com.accepted && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                ✓ Übernommen
                              </span>
                            )}
                          </div>
                          <p className="text-stone-700 dark:text-zinc-300">
                            {com.body}
                          </p>
                          {com.isSuggestion && com.suggestedContent && (
                            <div className="mt-2 space-y-2">
                              <pre className="whitespace-pre-wrap font-mono text-xs p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800">
                                {com.suggestedContent}
                              </pre>
                              {!com.accepted && (
                                <button
                                  type="button"
                                  onClick={() => void acceptSuggestion(com.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Vorschlag als neue Version übernehmen
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <form
                      onSubmit={(e) => void handleSubmitComment(e, sec.id)}
                      className="space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSuggestion}
                            onChange={(e) => {
                              setIsSuggestion(e.target.checked);
                              if (e.target.checked && !suggestedContent) {
                                setSuggestedContent(sec.content);
                              }
                            }}
                            className="accent-sky-500"
                          />
                          <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                          Text-Alternative vorschlagen (ohne direkt zu überschreiben)
                        </label>
                      </div>
                      <input
                        type="text"
                        required
                        value={commentBody}
                        onChange={(e) => setCommentBody(e.target.value)}
                        placeholder={
                          isSuggestion
                            ? "Warum schlägst du diese Variante vor?"
                            : "Feedback oder Idee zu diesem Baustein..."
                        }
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
                      />
                      {isSuggestion && (
                        <textarea
                          rows={4}
                          value={suggestedContent}
                          onChange={(e) => setSuggestedContent(e.target.value)}
                          placeholder="Dein alternativer Textvorschlag..."
                          className="w-full p-3 rounded-xl border border-sky-500/40 bg-stone-50 dark:bg-zinc-950 font-mono text-xs"
                        />
                      )}
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                      >
                        {isSuggestion ? "Alternative vorschlagen (+10 XP)" : "Kommentieren (+10 XP)"}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Versionsverlauf-Modal mit Diff & 1-Klick-Wiederherstellen */}
      {historySection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <History className="w-5 h-5 text-amber-500" />
                  Versionsverlauf: {historySection.label}
                </h3>
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  Jede Änderung wird gespeichert. Grün = neu, Rot = entfernt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistorySectionId(null)}
                className="p-2 rounded-xl hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {historyVersions.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-zinc-400">
                Für diesen Baustein gibt es noch keine älteren Snapshots.
              </p>
            ) : (
              <div className="space-y-4">
                {historyVersions.map((ver, i) => {
                  const prevVer = historyVersions[i + 1];
                  const author = getProfileById(ver.createdBy);
                  const parts = prevVer
                    ? diffWords(prevVer.content, ver.content)
                    : null;

                  return (
                    <div
                      key={ver.id}
                      className="rounded-2xl border border-stone-200 dark:border-zinc-800 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs">
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold mr-2">
                            v{ver.versionNumber}
                          </span>
                          <strong>{author?.displayName ?? "Bandmitglied"}</strong>
                          <span className="text-stone-400 ml-2">
                            {new Date(ver.createdAt).toLocaleString("de-DE")}
                          </span>
                        </div>
                        {i > 0 && (
                          <button
                            type="button"
                            onClick={async () => {
                              await restoreSectionVersion(ver);
                              setHistorySectionId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Wiederherstellen
                          </button>
                        )}
                      </div>

                      {ver.changeNote && (
                        <div className="text-xs italic text-stone-500 dark:text-zinc-400">
                          „{ver.changeNote}“
                        </div>
                      )}

                      <div className="rounded-xl bg-stone-50 dark:bg-zinc-950 p-3 font-mono text-xs whitespace-pre-wrap leading-relaxed">
                        {parts
                          ? parts.map((part, pIdx) => (
                              <span
                                key={pIdx}
                                className={
                                  part.added
                                    ? "bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 rounded px-0.5"
                                    : part.removed
                                      ? "bg-rose-500/25 text-rose-700 dark:text-rose-300 line-through rounded px-0.5"
                                      : ""
                                }
                              >
                                {part.value}
                              </span>
                            ))
                          : ver.content}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
