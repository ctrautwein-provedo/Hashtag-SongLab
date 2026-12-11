"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Ticket,
  Palette,
  Disc3,
  Coins,
  Trophy,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  Lock,
  Check,
  Sparkles,
  Users,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { getBandLevel, SONG_STATUS_META } from "@/lib/gamification";
import {
  APP_THEMES,
  AVATAR_FRAMES,
  buildBandEpSummary,
  EP_COVER_STYLES,
  evaluateRecordAwards,
  EXTRA_KUDOS,
  getAvatarFrameClass,
  getSpendableXp,
  normalizeFlairState,
  PROFILE_TITLES,
  unlockExtraKudo,
  unlockOrSelectFrame,
  unlockOrSelectTheme,
  unlockOrSelectTitle,
} from "@/lib/rewards";
import type { EpCoverStyleId } from "@/types/songlab";

export function RewardsHubView() {
  const {
    state,
    currentUser,
    getProfileById,
    updateFlairState,
    redeemReward,
    fulfillRedemption,
    createBandReward,
    deleteBandReward,
    updateEpSettings,
    pushToast,
  } = useSongLab();

  const [tab, setTab] = useState<"vouchers" | "flair" | "ep">("vouchers");
  const [noteByReward, setNoteByReward] = useState<Record<string, string>>({});

  // Admin: Neuen Gutschein anlegen
  const [newEmoji, setNewEmoji] = useState("🎟️");
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCost, setNewCost] = useState(60);

  // Admin: Band-EP bearbeiten
  const [epTitleDraft, setEpTitleDraft] = useState(
    state.settings.epTitle || "Stötteritz Sessions"
  );
  const [epStyleDraft, setEpStyleDraft] = useState<EpCoverStyleId>(
    state.settings.epCoverStyle || "vinyl_amber"
  );

  const totalBandXp = useMemo(
    () => state.profiles.reduce((sum, p) => sum + p.xp, 0),
    [state.profiles]
  );
  const bandLevel = useMemo(() => getBandLevel(totalBandXp), [totalBandXp]);
  const awards = useMemo(
    () => evaluateRecordAwards(totalBandXp, state.songs),
    [totalBandXp, state.songs]
  );
  const epSummary = useMemo(() => buildBandEpSummary(state), [state]);

  if (!currentUser) return null;

  const spendableXp = getSpendableXp(currentUser);
  const flair = normalizeFlairState(currentUser.flairState);
  const currentCover =
    EP_COVER_STYLES.find(
      (s) => s.id === (state.settings.epCoverStyle || "vinyl_amber")
    ) ?? EP_COVER_STYLES[0];

  const handleSelectTheme = async (themeId: (typeof APP_THEMES)[number]["id"]) => {
    const res = unlockOrSelectTheme(currentUser, themeId);
    if (!res.ok || !res.nextFlair) {
      pushToast("Nicht möglich", res.error);
      return;
    }
    await updateFlairState(res.nextFlair);
    const def = APP_THEMES.find((t) => t.id === themeId);
    pushToast(
      res.unlockedNew
        ? `🎨 Theme „${def?.name}“ freigeschaltet!`
        : `Theme gewechselt: ${def?.name}`
    );
  };

  const handleSelectTitle = async (title: string | null) => {
    const res = unlockOrSelectTitle(currentUser, title);
    if (!res.ok || !res.nextFlair) {
      pushToast("Nicht möglich", res.error);
      return;
    }
    await updateFlairState(res.nextFlair);
    pushToast(
      res.unlockedNew
        ? `✨ Titel „${title}“ freigeschaltet!`
        : res.nextFlair.activeTitle
          ? `Titel aktiviert: ${res.nextFlair.activeTitle}`
          : "Titel ausgeblendet"
    );
  };

  const handleSelectFrame = async (frameId: (typeof AVATAR_FRAMES)[number]["id"]) => {
    const res = unlockOrSelectFrame(currentUser, frameId);
    if (!res.ok || !res.nextFlair) {
      pushToast("Nicht möglich", res.error);
      return;
    }
    await updateFlairState(res.nextFlair);
    const def = AVATAR_FRAMES.find((f) => f.id === frameId);
    pushToast(
      res.unlockedNew
        ? `✨ Rahmen „${def?.name}“ freigeschaltet!`
        : `Rahmen aktiviert: ${def?.name}`
    );
  };

  const handleUnlockKudo = async (kind: (typeof EXTRA_KUDOS)[number]["kind"]) => {
    const res = unlockExtraKudo(currentUser, kind);
    if (!res.ok || !res.nextFlair) {
      pushToast("Nicht möglich", res.error);
      return;
    }
    await updateFlairState(res.nextFlair);
    const def = EXTRA_KUDOS.find((k) => k.kind === kind);
    if (res.unlockedNew && def) {
      pushToast(`${def.emoji} Kudo „${def.label}“ freigeschaltet!`);
    }
  };

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await createBandReward({
      title: newTitle,
      description: newDesc,
      emoji: newEmoji,
      xpCost: newCost,
    });
    setNewTitle("");
    setNewDesc("");
    setNewEmoji("🎟️");
    setNewCost(60);
  };

  const pendingRedemptions = state.rewardRedemptions.filter(
    (r) => r.status === "pending"
  );
  const fulfilledRedemptions = state.rewardRedemptions.filter(
    (r) => r.status === "fulfilled"
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-3xl border border-amber-500/25 bg-gradient-to-br from-amber-500/15 via-white to-violet-500/10 dark:from-amber-950/40 dark:via-zinc-900 dark:to-violet-950/30 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Belohnungen, Flair & Trophäen
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              XP einlösen & Band-Erfolge feiern
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-zinc-400">
              Tausche deine freien XP gegen echte Proberaum-Gutscheine oder
              schalte neue App-Themes, Profil-Titel, Avatar-Rahmen & Extra-Kudos
              frei – dein Band-Level bleibt dabei immer erhalten!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>{spendableXp} XP frei</span>
              <span className="font-normal text-[11px] opacity-75">
                (von {currentUser.xp})
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>
                Band Lv.{bandLevel.level} ({totalBandXp} XP)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 dark:border-zinc-800 pb-2">
        <button
          type="button"
          onClick={() => setTab("vouchers")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            tab === "vouchers"
              ? "bg-amber-500 text-zinc-950 shadow-sm"
              : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
          }`}
        >
          <Ticket className="w-4 h-4" />
          Proberaum-Gutscheine
          {pendingRedemptions.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-zinc-950/15 text-xs font-bold">
              {pendingRedemptions.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTab("flair")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            tab === "flair"
              ? "bg-amber-500 text-zinc-950 shadow-sm"
              : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
          }`}
        >
          <Palette className="w-4 h-4" />
          Profil-Flair & Themes
        </button>

        <button
          type="button"
          onClick={() => setTab("ep")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
            tab === "ep"
              ? "bg-amber-500 text-zinc-950 shadow-sm"
              : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
          }`}
        >
          <Disc3 className="w-4 h-4" />
          Schallplatten & Band-EP
        </button>
      </div>

      {/* TAB 1: PROBERAUM-GUTSCHEINE */}
      {tab === "vouchers" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {state.bandRewards.map((reward) => {
                const canAfford = spendableXp >= reward.xpCost;
                return (
                  <div
                    key={reward.id}
                    className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{reward.emoji}</span>
                          <h3 className="font-bold text-sm">{reward.title}</h3>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold">
                            {reward.xpCost} XP
                          </span>
                          {currentUser.role === "admin" && (
                            <button
                              type="button"
                              onClick={() => void deleteBandReward(reward.id)}
                              title="Gutschein löschen"
                              className="p-1 rounded-lg text-stone-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-stone-600 dark:text-zinc-400 mt-2">
                        {reward.description}
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-stone-100 dark:border-zinc-800">
                      <input
                        type="text"
                        value={noteByReward[reward.id] ?? ""}
                        onChange={(e) =>
                          setNoteByReward((prev) => ({
                            ...prev,
                            [reward.id]: e.target.value,
                          }))
                        }
                        placeholder="Wunsch / Notiz für die Probe (optional)..."
                        className="w-full px-3 py-1.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
                      />
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={async () => {
                          await redeemReward(
                            reward.id,
                            noteByReward[reward.id] ?? ""
                          );
                          setNoteByReward((prev) => ({
                            ...prev,
                            [reward.id]: "",
                          }));
                        }}
                        className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold disabled:opacity-40 transition cursor-pointer"
                      >
                        {canAfford
                          ? `Einlösen für ${reward.xpCost} XP`
                          : `Noch ${reward.xpCost - spendableXp} XP nötig`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Admin: Neuen Gutschein hinzufügen */}
            {currentUser.role === "admin" && (
              <form
                onSubmit={handleCreateReward}
                className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-3"
              >
                <div className="text-sm font-bold flex items-center gap-2">
                  <Plus className="w-4 h-4 text-amber-500" />
                  Admin: Neuen Proberaum-Gutschein anlegen
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={newEmoji}
                    onChange={(e) => setNewEmoji(e.target.value)}
                    placeholder="Emoji"
                    className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm text-center"
                  />
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Titel (z. B. Akustik-Runde)"
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm"
                  />
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={newCost}
                    onChange={(e) => setNewCost(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm font-semibold"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Kurze Beschreibung..."
                    className="flex-1 px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold cursor-pointer"
                  >
                    Hinzufügen
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Rechte Spalte: Eingelöste Gutscheine */}
          <aside className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4 h-fit">
            <h3 className="font-bold text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              Offen für nächste Probe ({pendingRedemptions.length})
            </h3>

            {pendingRedemptions.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Aktuell keine offenen Gutscheine.
              </p>
            ) : (
              <div className="space-y-2.5">
                {pendingRedemptions.map((rd) => {
                  const who = getProfileById(rd.redeemedBy);
                  return (
                    <div
                      key={rd.id}
                      className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">
                          {rd.rewardEmoji} {rd.rewardTitle}
                        </span>
                        <span className="text-[11px] text-stone-500">
                          {who?.displayName ?? "Bandmitglied"}
                        </span>
                      </div>
                      {rd.note && (
                        <p className="text-stone-600 dark:text-zinc-300 italic">
                          „{rd.note}“
                        </p>
                      )}
                      {currentUser.role === "admin" && (
                        <button
                          type="button"
                          onClick={() => void fulfillRedemption(rd.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Als eingelöst abhaken
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {fulfilledRedemptions.length > 0 && (
              <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 space-y-2">
                <div className="text-xs font-bold text-stone-500 dark:text-zinc-400">
                  Bereits umgesetzt ({fulfilledRedemptions.length})
                </div>
                {fulfilledRedemptions.slice(0, 5).map((rd) => {
                  const who = getProfileById(rd.redeemedBy);
                  return (
                    <div
                      key={rd.id}
                      className="text-xs text-stone-500 dark:text-zinc-400 flex items-center justify-between"
                    >
                      <span>
                        ✓ {rd.rewardEmoji} {rd.rewardTitle}
                      </span>
                      <span>{who?.displayName}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: PROFIL-FLAIR & APP-THEMES */}
      {tab === "flair" && (
        <div className="space-y-6">
          {/* App-Themes */}
          <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
            <div>
              <h2 className="font-bold text-base">App-Themes</h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Verändere den Hintergrund-Vibe von #Hashtag SongLab für deinen
                Account.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {APP_THEMES.map((t) => {
                const unlocked = flair.unlockedThemes.includes(t.id);
                const active = flair.activeTheme === t.id;
                const canAfford = spendableXp >= t.cost;
                return (
                  <div
                    key={t.id}
                    className={`rounded-2xl border p-4 space-y-3 transition ${
                      active
                        ? "border-amber-500 ring-2 ring-amber-500/25"
                        : "border-stone-200 dark:border-zinc-800"
                    }`}
                  >
                    <div
                      className={`h-8 rounded-xl bg-gradient-to-r ${t.previewGradient}`}
                    />
                    <div>
                      <div className="font-bold text-sm">{t.name}</div>
                      <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                        {t.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => void handleSelectTheme(t.id)}
                      className={`w-full py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        active
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : unlocked
                            ? "bg-stone-900 dark:bg-white text-white dark:text-zinc-950"
                            : "bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:opacity-40"
                      }`}
                    >
                      {active
                        ? "✓ Aktiv"
                        : unlocked
                          ? "Aktivieren"
                          : `Freischalten (${t.cost} XP)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Profil-Titel */}
          <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">Profil-Titel</h2>
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  Wird unter deinem Namen in der Bandliste & Topbar angezeigt.
                </p>
              </div>
              {flair.activeTitle && (
                <button
                  type="button"
                  onClick={() => void handleSelectTitle(null)}
                  className="text-xs text-stone-500 hover:text-amber-500 underline cursor-pointer"
                >
                  Titel ausblenden
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PROFILE_TITLES.map((item) => {
                const unlocked = flair.unlockedTitles.includes(item.title);
                const active = flair.activeTitle === item.title;
                const canAfford = spendableXp >= item.cost;
                return (
                  <div
                    key={item.title}
                    className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-3 ${
                      active
                        ? "border-amber-500 bg-amber-500/5"
                        : "border-stone-200 dark:border-zinc-800"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold">{item.title}</div>
                      <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                        {item.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => void handleSelectTitle(item.title)}
                      className={`py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        active
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : unlocked
                            ? "bg-stone-900 dark:bg-white text-white dark:text-zinc-950"
                            : "bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:opacity-40"
                      }`}
                    >
                      {active
                        ? "✓ Aktiv (klicken zum Ausblenden)"
                        : unlocked
                          ? "Tragen"
                          : `Freischalten (${item.cost} XP)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Avatar-Rahmen & Extra-Kudos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
              <h2 className="font-bold text-base">Avatar-Rahmen</h2>
              <div className="space-y-2.5">
                {AVATAR_FRAMES.map((fr) => {
                  const unlocked = flair.unlockedFrames.includes(fr.id);
                  const active = flair.activeFrame === fr.id;
                  const canAfford = spendableXp >= fr.cost;
                  return (
                    <div
                      key={fr.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 dark:border-zinc-800 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-9 h-9 rounded-xl text-white text-xs font-bold flex items-center justify-center ${getAvatarFrameClass(fr.id)}`}
                          style={{ backgroundColor: currentUser.avatarColor }}
                        >
                          {currentUser.displayName.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="text-sm font-bold">{fr.name}</span>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked && !canAfford}
                        onClick={() => void handleSelectFrame(fr.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          active
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : unlocked
                              ? "bg-stone-900 dark:bg-white text-white dark:text-zinc-950"
                              : "bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:opacity-40"
                        }`}
                      >
                        {active
                          ? "✓ Aktiv"
                          : unlocked
                            ? "Wählen"
                            : `${fr.cost} XP`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
              <div>
                <h2 className="font-bold text-base">Extra Kudo-Reaktionen</h2>
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  Schalte zusätzliche Reaktionen für Song-Bausteine &
                  Musik-Ideen frei!
                </p>
              </div>
              <div className="space-y-2.5">
                {EXTRA_KUDOS.map((k) => {
                  const unlocked = flair.unlockedKudos.includes(k.kind);
                  const canAfford = spendableXp >= k.cost;
                  return (
                    <div
                      key={k.kind}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 dark:border-zinc-800 p-3.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{k.emoji}</span>
                        <span className="text-sm font-bold">{k.label}</span>
                      </div>
                      {unlocked ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                          <Check className="w-3.5 h-3.5" />
                          Freigeschaltet
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => void handleUnlockKudo(k.kind)}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold disabled:opacity-40 cursor-pointer"
                        >
                          Freischalten ({k.cost} XP)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SCHALLPLATTEN & BAND-EP */}
      {tab === "ep" && (
        <div className="space-y-6">
          {/* Trophäenwand: Silber, Gold, Platin, Diamant */}
          <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <h2 className="text-lg font-bold">
                #Hashtag Schallplatten-Trophäenwand
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {awards.map((aw) => (
                <div
                  key={aw.id}
                  className={`rounded-2xl border p-4 space-y-2 transition ${
                    aw.unlocked
                      ? "border-amber-500/50 bg-amber-500/10"
                      : "border-stone-200 dark:border-zinc-800 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{aw.emoji}</span>
                    {!aw.unlocked && <Lock className="w-4 h-4 text-stone-400" />}
                  </div>
                  <div className="text-sm font-bold">{aw.title}</div>
                  <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                    {aw.minBandXp} Band-XP · {aw.minSongsLabel}
                  </div>
                  <div className="h-1.5 rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{ width: `${aw.xpProgressPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Virtuelle Band-EP */}
          <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* Vinyl-Cover */}
              <div
                className={`aspect-square rounded-3xl bg-gradient-to-br ${currentCover.gradientClass} p-6 text-white flex flex-col justify-between shadow-2xl relative overflow-hidden`}
              >
                <div className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full border-8 border-white/10 bg-black/40 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-amber-500/80" />
                </div>
                <div className="text-xs font-bold uppercase tracking-widest opacity-80">
                  #Hashtag · Band-EP
                </div>
                <div className="relative z-10">
                  <h3
                    className={`text-2xl font-extrabold tracking-tight ${currentCover.accentTextClass}`}
                  >
                    {state.settings.epTitle || "Stötteritz Sessions"}
                  </h3>
                  <p className="text-xs text-white/75 mt-1">
                    {epSummary.liveTracks.length} Live-Ready Songs ·{" "}
                    {epSummary.epCredits.length} Mitwirkende
                  </p>
                </div>
              </div>

              {/* Tracklist */}
              <div className="md:col-span-2 space-y-4">
                <div>
                  <h2 className="text-lg font-bold">Virtuelle Band-EP</h2>
                  <p className="text-xs text-stone-500 dark:text-zinc-400">
                    Jeder Song auf <strong>🎤 Live-Ready</strong> erscheint
                    automatisch auf eurer Band-EP (Songs auf{" "}
                    <strong>🎸 Probenreif</strong> stehen in der Vorschau).
                  </p>
                </div>

                {epSummary.liveTracks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-stone-300 dark:border-zinc-700 p-4 text-xs text-stone-500 dark:text-zinc-400">
                    Noch kein Song auf <strong>🎤 Live-Ready</strong>. Sobald
                    einer eurer Songs bühnenreif ist, füllt sich hier eure EP!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {epSummary.liveTracks.map((song, idx) => (
                      <Link
                        key={song.id}
                        href={`/songs/${song.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 dark:border-zinc-800 px-3.5 py-2.5 hover:border-amber-500 transition text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-amber-500">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-bold text-sm">{song.title}</span>
                        </div>
                        <span className="text-stone-500 dark:text-zinc-400">
                          {song.genres.join(" · ")}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                {epSummary.upcomingTracks.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      Bald auf der EP (Probenreif):
                    </div>
                    {epSummary.upcomingTracks.map((song) => (
                      <Link
                        key={song.id}
                        href={`/songs/${song.id}`}
                        className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-zinc-950 px-3 py-2 text-xs hover:text-amber-500 transition"
                      >
                        <span>
                          {SONG_STATUS_META[song.status].emoji} {song.title}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          {song.musicalKey || "Offen"}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                {epSummary.epCredits.length > 0 && (
                  <div className="pt-2 border-t border-stone-200 dark:border-zinc-800">
                    <div className="text-xs font-bold flex items-center gap-1.5 mb-2">
                      <Users className="w-3.5 h-3.5 text-amber-500" />
                      Booklet-Credits
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {epSummary.epCredits.map(({ profile, roles }) => (
                        <span
                          key={profile.id}
                          className="px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-zinc-800 text-xs"
                        >
                          <strong>{profile.displayName}</strong> ({roles.join(", ")})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {currentUser.role === "admin" && (
              <div className="pt-4 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold uppercase text-stone-500 mb-1">
                    Admin: EP-Titel
                  </label>
                  <input
                    type="text"
                    value={epTitleDraft}
                    onChange={(e) => setEpTitleDraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-stone-500 mb-1">
                    Cover-Stil
                  </label>
                  <select
                    value={epStyleDraft}
                    onChange={(e) =>
                      setEpStyleDraft(e.target.value as EpCoverStyleId)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm"
                  >
                    {EP_COVER_STYLES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void updateEpSettings(epTitleDraft, epStyleDraft)
                  }
                  className="px-4 py-2 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold cursor-pointer"
                >
                  EP speichern
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
