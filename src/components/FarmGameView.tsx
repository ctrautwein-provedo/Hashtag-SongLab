"use client";

import React, { useMemo, useState } from "react";
import {
  Sparkles,
  Home,
  Music,
  Coins,
  Users,
  Trash2,
  Lock,
  PartyPopper,
  Trophy,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import {
  BARN_UPGRADES,
  buyAndPlaceItem,
  buyBarnStage,
  countFarmAnimals,
  FARM_CATALOG,
  FARM_COLS,
  FARM_ROWS,
  getAvailableFarmXp,
  getBandMilestoneAnimals,
  getMaxAnimals,
  getNextLockedBandAnimal,
  isItemUnlockedByBand,
  normalizeFarmState,
  sellTileItem,
  STAGE_UPGRADE_COST,
  tileKey,
  upgradeBarn,
} from "@/lib/farm";
import { getBandLevel } from "@/lib/gamification";
import { getOtherXpSpentForFarm } from "@/lib/rewards";
import type { FarmItemId } from "@/types/songlab";

export function FarmGameView() {
  const { state, currentUser, updateFarmState, pushToast } = useSongLab();

  const [viewingUserId, setViewingUserId] = useState<string>(
    currentUser?.id ?? ""
  );
  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const [shopTab, setShopTab] = useState<"animal" | "deco" | "upgrades">(
    "animal"
  );
  const [speechBubble, setSpeechBubble] = useState<{
    emoji: string;
    name: string;
    quote: string;
  } | null>(null);
  const [jamming, setJamming] = useState(false);

  const viewedProfile = useMemo(
    () =>
      state.profiles.find((p) => p.id === viewingUserId) ??
      currentUser ??
      state.profiles[0],
    [state.profiles, viewingUserId, currentUser]
  );

  const totalBandXp = useMemo(
    () => state.profiles.reduce((sum, p) => sum + p.xp, 0),
    [state.profiles]
  );

  if (!currentUser || !viewedProfile) return null;

  const isOwnFarm = viewedProfile.id === currentUser.id;
  const farm = normalizeFarmState(viewedProfile.farmState);
  const otherXpSpent = getOtherXpSpentForFarm(viewedProfile);
  const availableXp = getAvailableFarmXp(viewedProfile.xp, farm, otherXpSpent);
  const animalCount = countFarmAnimals(farm);
  const maxAnimals = getMaxAnimals(farm);
  const barnInfo = BARN_UPGRADES[farm.barnLevel];
  const bandLevel = getBandLevel(totalBandXp);
  const milestoneAnimals = getBandMilestoneAnimals();
  const unlockedMilestoneCount = milestoneAnimals.filter((item) =>
    isItemUnlockedByBand(item, totalBandXp)
  ).length;
  const nextMilestoneAnimal = getNextLockedBandAnimal(totalBandXp);
  const nextMilestonePercent = nextMilestoneAnimal?.minBandXp
    ? Math.min(
        100,
        Math.round((totalBandXp / nextMilestoneAnimal.minBandXp) * 100)
      )
    : 100;

  const findFirstFreeTile = (): string | null => {
    for (let r = 0; r < FARM_ROWS; r++) {
      for (let c = 0; c < FARM_COLS; c++) {
        const k = tileKey(r, c);
        if (!farm.tiles[k]) return k;
      }
    }
    return null;
  };

  const handleTileClick = (key: string) => {
    const existing = farm.tiles[key];
    if (existing) {
      const def = FARM_CATALOG[existing.itemId];
      if (def) {
        const quote =
          def.petQuotes[Math.floor(Math.random() * def.petQuotes.length)];
        setSpeechBubble({ emoji: def.emoji, name: def.name, quote });
      }
      setSelectedTile(key);
    } else if (isOwnFarm) {
      setSelectedTile(key);
    }
  };

  const handleBuyItem = async (itemId: FarmItemId) => {
    if (!isOwnFarm) return;
    const targetKey =
      selectedTile && !farm.tiles[selectedTile]
        ? selectedTile
        : findFirstFreeTile();
    if (!targetKey) {
      pushToast("Wiese voll!", "Alle 30 Felder deiner Farm sind bereits belegt.");
      return;
    }

    const res = buyAndPlaceItem(
      currentUser.xp,
      farm,
      itemId,
      targetKey,
      totalBandXp,
      otherXpSpent
    );
    if (!res.ok || !res.nextState) {
      pushToast("Nicht möglich", res.error);
      return;
    }

    await updateFarmState(res.nextState);
    const def = FARM_CATALOG[itemId];
    setSelectedTile(targetKey);
    setSpeechBubble({
      emoji: def.emoji,
      name: def.name,
      quote: def.petQuotes[0],
    });
    pushToast(`${def.emoji} ${def.name} ist eingezogen!`, `-${def.cost} Farm-XP`);
  };

  const handleSellSelected = async () => {
    if (!isOwnFarm || !selectedTile || !farm.tiles[selectedTile]) return;
    const existing = farm.tiles[selectedTile];
    const def = FARM_CATALOG[existing.itemId];
    const res = sellTileItem(farm, selectedTile);
    if (!res.ok || !res.nextState) return;
    await updateFarmState(res.nextState);
    setSelectedTile(null);
    setSpeechBubble(null);
    pushToast(
      `${def.name} entfernt`,
      `+${Math.floor(def.cost * 0.5)} Farm-XP zurückerstattet`
    );
  };

  const handleUpgradeBarn = async () => {
    if (!isOwnFarm) return;
    const res = upgradeBarn(currentUser.xp, farm, otherXpSpent);
    if (!res.ok || !res.nextState) {
      pushToast("Upgrade nicht möglich", res.error);
      return;
    }
    await updateFarmState(res.nextState);
    const nextBarn = BARN_UPGRADES[res.nextState.barnLevel];
    pushToast(
      `🏠 ${nextBarn.name} freigeschaltet!`,
      `Jetzt Platz für bis zu ${nextBarn.maxAnimals} Tiere!`
    );
  };

  const handleBuyStage = async () => {
    if (!isOwnFarm) return;
    const res = buyBarnStage(currentUser.xp, farm, otherXpSpent);
    if (!res.ok || !res.nextState) {
      pushToast("Upgrade nicht möglich", res.error);
      return;
    }
    await updateFarmState(res.nextState);
    pushToast(
      "🎸 Scheunen-Bühne gebaut!",
      "Du kannst jetzt jederzeit einen Farm-Jam starten!"
    );
  };

  const triggerJam = () => {
    setJamming(true);
    setSpeechBubble({
      emoji: "🎸",
      name: "Scheunen-Bühne",
      quote: "♪ ♫ Die ganze #Hashtag-Farm jammt zusammen! ♫ ♪",
    });
    setTimeout(() => setJamming(false), 4500);
  };

  const catalogList = Object.values(FARM_CATALOG).filter(
    (item) => item.category === shopTab
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/15 via-white to-amber-500/10 dark:from-emerald-950/50 dark:via-zinc-900 dark:to-amber-950/30 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              #Hashtag SoundFarm
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {isOwnFarm
                ? "Deine Musik-Farm"
                : `Zu Besuch auf ${viewedProfile.displayName}s Farm`}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-zinc-400">
              Löse deine Songwriting-XP gegen Tiere, Deko & Stall-Upgrades ein.
              Dein Band-Level bleibt dabei immer voll erhalten!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Band-Besuchs-Wähler */}
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs">
              <Users className="w-4 h-4 text-sky-500" />
              <select
                aria-label="Band-Farm besuchen"
                value={viewedProfile.id}
                onChange={(e) => {
                  setViewingUserId(e.target.value);
                  setSelectedTile(null);
                  setSpeechBubble(null);
                }}
                className="bg-transparent font-semibold focus:outline-none cursor-pointer"
              >
                {state.profiles.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    className="bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100"
                  >
                    {p.id === currentUser.id
                      ? `Meine Farm (${p.displayName})`
                      : `${p.displayName}s Farm`}
                  </option>
                ))}
              </select>
            </div>

            {/* Farm-XP Anzeige */}
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>{availableXp} Farm-XP frei</span>
              <span className="font-normal text-[11px] opacity-75">
                (von {viewedProfile.xp})
              </span>
            </div>

            {farm.hasStage && (
              <button
                type="button"
                onClick={triggerJam}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-bold text-xs shadow-md cursor-pointer"
              >
                <PartyPopper className="w-4 h-4" />
                Farm-Jam starten!
              </button>
            )}
          </div>
        </div>

        {/* Band-Meilenstein-Fortschrittsleiste */}
        <div className="mt-4 pt-4 border-t border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
            {nextMilestoneAnimal && nextMilestoneAnimal.minBandXp ? (
              <span>
                <strong>
                  Band-Level {bandLevel.level} ({bandLevel.title}):
                </strong>{" "}
                {totalBandXp} / {nextMilestoneAnimal.minBandXp} Band-XP →
                Nächstes Band-Tier:{" "}
                <strong className="text-amber-700 dark:text-amber-300">
                  {nextMilestoneAnimal.emoji} {nextMilestoneAnimal.name}
                </strong>{" "}
                <span className="text-stone-500 dark:text-zinc-400">
                  ({unlockedMilestoneCount}/{milestoneAnimals.length} frei)
                </span>
              </span>
            ) : (
              <span>
                <strong>Band-Level {bandLevel.level}:</strong> Alle{" "}
                {milestoneAnimals.length} Band-Meilenstein-Tiere freigeschaltet!
                🎉
              </span>
            )}
          </div>
          <div className="w-full sm:w-56 h-2 rounded-full bg-stone-200/80 dark:bg-zinc-800 overflow-hidden shrink-0">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${nextMilestonePercent}%` }}
            />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Linke 2 Spalten: Das 6x5 Spielfeld */}
        <div className="lg:col-span-2 space-y-4">
          {/* Statusleiste über dem Feld */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 font-semibold">
                <Home className="w-3.5 h-3.5 text-amber-500" />
                {barnInfo.name} (Stufe {farm.barnLevel})
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 font-semibold">
                🐾 {animalCount} / {maxAnimals} Tiere
              </span>
              {farm.hasStage && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-700 dark:text-violet-300 font-semibold">
                  <Music className="w-3.5 h-3.5" />
                  Scheunen-Bühne aktiv
                </span>
              )}
            </div>

            {isOwnFarm && selectedTile && farm.tiles[selectedTile] && (
              <button
                type="button"
                onClick={() => void handleSellSelected()}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Entfernen (+50% XP)
              </button>
            )}
          </div>

          {/* Sprechblase beim Streicheln / Jammen */}
          {speechBubble && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm flex items-center gap-3">
              <span className="text-2xl">{speechBubble.emoji}</span>
              <div>
                <span className="font-bold text-amber-800 dark:text-amber-300">
                  {speechBubble.name}:
                </span>{" "}
                <span className="text-stone-700 dark:text-zinc-200">
                  „{speechBubble.quote}“
                </span>
              </div>
            </div>
          )}

          {/* 6x5 Wiesen-Grid */}
          <div className="rounded-3xl border-2 border-emerald-600/30 dark:border-emerald-500/20 bg-gradient-to-b from-emerald-100/90 to-lime-100/80 dark:from-emerald-950/60 dark:to-zinc-900 p-3 sm:p-5 shadow-inner">
            <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
              {Array.from({ length: FARM_ROWS }).map((_, r) =>
                Array.from({ length: FARM_COLS }).map((__, c) => {
                  const key = tileKey(r, c);
                  const placed = farm.tiles[key];
                  const def = placed ? FARM_CATALOG[placed.itemId] : null;
                  const isSelected = selectedTile === key;
                  const isChecker = (r + c) % 2 === 0;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleTileClick(key)}
                      title={
                        def
                          ? `${def.name} – klicken zum Streicheln`
                          : isOwnFarm
                            ? "Freies Feld – klicken zum Bauen"
                            : "Freie Wiese"
                      }
                      className={`aspect-square rounded-2xl flex flex-col items-center justify-center relative transition-all cursor-pointer select-none ${
                        isChecker
                          ? "bg-emerald-200/70 dark:bg-emerald-900/40"
                          : "bg-lime-200/60 dark:bg-emerald-950/50"
                      } ${
                        isSelected
                          ? "ring-2 ring-amber-500 scale-[1.03] shadow-md"
                          : "hover:ring-2 hover:ring-emerald-500/50"
                      }`}
                    >
                      {def ? (
                        <>
                          <span
                            className={`text-2xl sm:text-4xl transition-transform ${
                              jamming
                                ? "animate-bounce"
                                : isSelected
                                  ? "scale-110"
                                  : "hover:scale-110"
                            }`}
                          >
                            {def.emoji}
                          </span>
                          {jamming && def.category === "animal" && (
                            <span className="absolute top-1 right-1.5 text-xs animate-pulse">
                              ♪
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[10px] text-emerald-700/30 dark:text-emerald-300/20 font-bold">
                          {isSelected ? "+" : "·"}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <p className="text-[11px] text-emerald-900/60 dark:text-emerald-300/60 mt-3 text-center">
              {isOwnFarm
                ? "Tipp: Klicke ein freies Feld an und wähle rechts ein Tier oder Deko aus – oder klicke Tiere zum Streicheln an!"
                : "Du besuchst gerade eine andere Band-Farm. Klicke Tiere an, um sie zu streicheln!"}
            </p>
          </div>
        </div>

        {/* Rechte Spalte: Farm-Shop & Upgrades */}
        <aside className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Farm-Shop</h2>
            {!isOwnFarm && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-100 dark:bg-zinc-800 text-stone-500">
                Nur Ansicht
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-stone-100 dark:bg-zinc-800 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setShopTab("animal")}
              className={`py-1.5 rounded-lg transition cursor-pointer ${
                shopTab === "animal"
                  ? "bg-white dark:bg-zinc-900 shadow-sm text-stone-900 dark:text-white"
                  : "text-stone-500 dark:text-zinc-400"
              }`}
            >
              🐾 Tiere
            </button>
            <button
              type="button"
              onClick={() => setShopTab("deco")}
              className={`py-1.5 rounded-lg transition cursor-pointer ${
                shopTab === "deco"
                  ? "bg-white dark:bg-zinc-900 shadow-sm text-stone-900 dark:text-white"
                  : "text-stone-500 dark:text-zinc-400"
              }`}
            >
              🌻 Deko
            </button>
            <button
              type="button"
              onClick={() => setShopTab("upgrades")}
              className={`py-1.5 rounded-lg transition cursor-pointer ${
                shopTab === "upgrades"
                  ? "bg-white dark:bg-zinc-900 shadow-sm text-stone-900 dark:text-white"
                  : "text-stone-500 dark:text-zinc-400"
              }`}
            >
              🏠 Ausbau
            </button>
          </div>

          {shopTab === "upgrades" ? (
            <div className="space-y-3">
              {/* Stall-Upgrade */}
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold">
                      🏠 Stall ausbauen (Stufe {farm.barnLevel} / 3)
                    </div>
                    <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                      {barnInfo.upgradeCost !== null
                        ? `Nächste Stufe: bis zu ${BARN_UPGRADES[(farm.barnLevel + 1) as 2 | 3].maxAnimals} Tiere & seltene Musik-Tiere freischalten.`
                        : "Maximale Stall-Stufe erreicht!"}
                    </p>
                  </div>
                </div>
                {barnInfo.upgradeCost !== null && (
                  <button
                    type="button"
                    disabled={!isOwnFarm || availableXp < barnInfo.upgradeCost}
                    onClick={() => void handleUpgradeBarn()}
                    className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs disabled:opacity-40 transition cursor-pointer"
                  >
                    Ausbauen für {barnInfo.upgradeCost} XP
                  </button>
                )}
              </div>

              {/* Scheunen-Bühne */}
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 p-3.5 space-y-2">
                <div className="text-sm font-bold">🎸 Scheunen-Bühne</div>
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  Schaltet den „Farm-Jam“-Button frei – deine gesamte Tier-Band
                  tanzt gemeinsam im Takt!
                </p>
                {farm.hasStage ? (
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    ✓ Bereits gebaut!
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!isOwnFarm || availableXp < STAGE_UPGRADE_COST}
                    onClick={() => void handleBuyStage()}
                    className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs disabled:opacity-40 transition cursor-pointer"
                  >
                    Bauen für {STAGE_UPGRADE_COST} XP
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {catalogList.map((item) => {
                const barnLocked = farm.barnLevel < item.minBarnLevel;
                const bandLocked = !isItemUnlockedByBand(item, totalBandXp);
                const locked = barnLocked || bandLocked;
                const canAfford = availableXp >= item.cost;
                const missingBandXp =
                  item.minBandXp !== undefined
                    ? Math.max(0, item.minBandXp - totalBandXp)
                    : 0;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-2.5 transition ${
                      locked
                        ? "border-stone-200 dark:border-zinc-800 opacity-60"
                        : "border-stone-200/80 dark:border-zinc-800 hover:border-amber-500/50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-2xl shrink-0">{item.emoji}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold truncate">
                            {item.name}
                          </span>
                          {item.milestoneLevel && (
                            <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-semibold">
                              🏆 Lv.{item.milestoneLevel}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-zinc-400 truncate">
                          {bandLocked
                            ? `Noch ${missingBandXp} Band-XP (ab ${item.minBandXp} Band-XP)`
                            : barnLocked
                              ? `Ab Stall-Stufe ${item.minBarnLevel}`
                              : item.tagline}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!isOwnFarm || locked || !canAfford}
                      onClick={() => void handleBuyItem(item.id)}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold disabled:opacity-40 transition cursor-pointer"
                    >
                      {locked && <Lock className="w-3 h-3" />}
                      {item.cost} XP
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
