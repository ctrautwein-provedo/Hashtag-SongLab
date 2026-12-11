import type { FarmItemId, FarmState, FarmTileItem } from "@/types/songlab";
import { BAND_LEVELS } from "@/lib/gamification";

export const FARM_ROWS = 5;
export const FARM_COLS = 6;

export interface FarmCatalogItem {
  id: FarmItemId;
  name: string;
  emoji: string;
  category: "animal" | "deco";
  cost: number;
  minBarnLevel: 1 | 2 | 3;
  minBandXp?: number;
  milestoneLevel?: number;
  milestoneTitle?: string;
  tagline: string;
  petQuotes: string[];
}

export const FARM_CATALOG: Record<FarmItemId, FarmCatalogItem> = {
  chicken: {
    id: "chicken",
    name: "Rhythmus-Huhn",
    emoji: "🐔",
    category: "animal",
    cost: 20,
    minBarnLevel: 1,
    tagline: "Pickt zuverlässig den 4/4-Takt",
    petQuotes: [
      "Gack-gack-gack-gack! Perfekter Metronom-Groove!",
      "Noch eine Strophe und ich leg ein goldenes Ei!",
    ],
  },
  sheep: {
    id: "sheep",
    name: "Groove-Schaf",
    emoji: "🐑",
    category: "animal",
    cost: 35,
    minBarnLevel: 1,
    tagline: "Flauschiger Bass-Vibe für die Wiese",
    petQuotes: [
      "Määäh-ga fette Bassline!",
      "Ich liebe ruhige Balladen im Sonnenuntergang.",
    ],
  },
  pig: {
    id: "pig",
    name: "Funk-Schwein",
    emoji: "🐷",
    category: "animal",
    cost: 50,
    minBarnLevel: 1,
    tagline: "Liebt fette Gitarren-Riffs",
    petQuotes: [
      "Oink! Dreh den Amp noch ein Stück lauter!",
      "Das Refrain-Riff geht direkt in die Hufe!",
    ],
  },
  cow: {
    id: "cow",
    name: "Klarinetten-Kuh",
    emoji: "🐮",
    category: "animal",
    cost: 75,
    minBarnLevel: 2,
    tagline: "Spielt am liebsten in B-Dur",
    petQuotes: [
      "Muuuh! Hast du schon auf +2 Halbtöne transponiert?",
      "Diese Gegenmelodie bringt die ganze Weide zum Mitsingen!",
    ],
  },
  horse: {
    id: "horse",
    name: "Rock-Pferd",
    emoji: "🐴",
    category: "animal",
    cost: 100,
    minBarnLevel: 2,
    tagline: "Galoppiert bei 128 BPM",
    petQuotes: [
      "Wieher! Bereit für das Sommerkonzert in Stötteritz!",
      "Tempo halten, jetzt kommt die Bridge!",
    ],
  },
  fox: {
    id: "fox",
    name: "Viola-Fuchs",
    emoji: "🦊",
    category: "animal",
    cost: 130,
    minBarnLevel: 3,
    tagline: "Sorgt für Gänsehaut-Momente",
    petQuotes: [
      "Eine hohe Liegestimme im letzten Refrain – pures Gold!",
      "Leise, ehrlich und voller Gefühl.",
    ],
  },
  alpaca: {
    id: "alpaca",
    name: "Groove-Alpaka",
    emoji: "🦙",
    category: "animal",
    cost: 45,
    minBarnLevel: 1,
    minBandXp: BAND_LEVELS[1].minXp,
    milestoneLevel: BAND_LEVELS[1].level,
    milestoneTitle: BAND_LEVELS[1].title,
    tagline: "Gemeinsam im Stötteritz-Vibe erspielt",
    petQuotes: [
      "Fluffiger Beat, gemeinsame Power – Stötteritz-Vibe!",
      `Seit die Band ${BAND_LEVELS[1].minXp} XP geknackt hat, wippt mein Schopf im Takt!`,
    ],
  },
  owl: {
    id: "owl",
    name: "Nachtproben-Eule",
    emoji: "🦉",
    category: "animal",
    cost: 65,
    minBarnLevel: 1,
    minBandXp: BAND_LEVELS[2].minXp,
    milestoneLevel: BAND_LEVELS[2].level,
    milestoneTitle: BAND_LEVELS[2].title,
    tagline: "Wacht über späte Songwriting-Sessions",
    petQuotes: [
      "Schuhu! Auch um 22 Uhr entstehen noch starke Bridges.",
      "Marienkirche-Groove steht – alle Ohren auf Empfang!",
    ],
  },
  flamingo: {
    id: "flamingo",
    name: "Sommerkonzert-Flamingo",
    emoji: "🦩",
    category: "animal",
    cost: 90,
    minBarnLevel: 1,
    minBandXp: BAND_LEVELS[3].minXp,
    milestoneLevel: BAND_LEVELS[3].level,
    milestoneTitle: BAND_LEVELS[3].title,
    tagline: "Steht auf einem Bein und hält das Tempo",
    petQuotes: [
      "Pink, stolz und bereit für die Sommerkonzert-Bühne!",
      `Die Crew hat ${BAND_LEVELS[3].minXp} Band-XP geknackt – jetzt wird gefeiert!`,
    ],
  },
  lion: {
    id: "lion",
    name: "PAX-Löwe",
    emoji: "🦁",
    category: "animal",
    cost: 120,
    minBarnLevel: 1,
    minBandXp: BAND_LEVELS[4].minXp,
    milestoneLevel: BAND_LEVELS[4].level,
    milestoneTitle: BAND_LEVELS[4].title,
    tagline: "Satter Open-Air-Sound für die ganze Band",
    petQuotes: [
      "Roaaar! Klingt wie ein Headliner beim PAX Open Air!",
      `${BAND_LEVELS[4].minXp} Band-XP – dieser Sound trägt bis in die letzte Reihe!`,
    ],
  },
  unicorn: {
    id: "unicorn",
    name: "#Hashtag-Einhorn",
    emoji: "🦄",
    category: "animal",
    cost: 160,
    minBarnLevel: 1,
    minBandXp: BAND_LEVELS[5].minXp,
    milestoneLevel: BAND_LEVELS[5].level,
    milestoneTitle: BAND_LEVELS[5].title,
    tagline: `Legendäres Band-Maskottchen ab ${BAND_LEVELS[5].minXp} Band-XP`,
    petQuotes: [
      `${BAND_LEVELS[5].minXp} Band-XP – ihr seid echte #Hashtag Legenden!`,
      "Glitzer über Stötteritz und ein Chorus für die Ewigkeit!",
    ],
  },
  flowers: {
    id: "flowers",
    name: "Blumenwiese",
    emoji: "🌻",
    category: "deco",
    cost: 15,
    minBarnLevel: 1,
    tagline: "Bringt Sommerkonzert-Farbe aufs Feld",
    petQuotes: ["Die Sonnenblumen nicken im Takt!"],
  },
  hay: {
    id: "hay",
    name: "Heuballen",
    emoji: "🌾",
    category: "deco",
    cost: 15,
    minBarnLevel: 1,
    tagline: "Gemütlicher Sitzplatz für die Jam-Session",
    petQuotes: ["Perfekt für eine kleine Akustik-Session!"],
  },
  tree: {
    id: "tree",
    name: "Apfelbaum",
    emoji: "🌳",
    category: "deco",
    cost: 35,
    minBarnLevel: 1,
    tagline: "Schattiger Platz zum Songtexte schreiben",
    petQuotes: ["Unter diesem Baum entstehen die besten Refrains!"],
  },
  pond: {
    id: "pond",
    name: "Ententeich",
    emoji: "🦆",
    category: "deco",
    cost: 35,
    minBarnLevel: 1,
    tagline: "Plätschert entspannt im Hintergrund",
    petQuotes: ["Quak! Klingt nach einer entspannten Bridge."],
  },
};

export const BARN_UPGRADES: Record<
  1 | 2 | 3,
  { level: 1 | 2 | 3; name: string; maxAnimals: number; upgradeCost: number | null }
> = {
  1: { level: 1, name: "Kleiner Holzstall", maxAnimals: 4, upgradeCost: 60 },
  2: { level: 2, name: "Großer Musikstall", maxAnimals: 8, upgradeCost: 120 },
  3: { level: 3, name: "Festival-Scheune", maxAnimals: 14, upgradeCost: null },
};

export const STAGE_UPGRADE_COST = 150;

export function createEmptyFarmState(): FarmState {
  return {
    xpSpent: 0,
    barnLevel: 1,
    hasStage: false,
    tiles: {},
  };
}

export function normalizeFarmState(raw: unknown): FarmState {
  if (!raw || typeof raw !== "object") return createEmptyFarmState();
  const obj = raw as Record<string, unknown>;
  const barnRaw = obj.barnLevel ?? obj.barn_level;
  const barnLevel: 1 | 2 | 3 =
    barnRaw === 2 ? 2 : barnRaw === 3 ? 3 : 1;
  const xpSpent =
    typeof obj.xpSpent === "number" && Number.isFinite(obj.xpSpent) && obj.xpSpent >= 0
      ? obj.xpSpent
      : 0;
  const hasStage = Boolean(obj.hasStage);

  const tiles: Record<string, FarmTileItem> = {};
  if (obj.tiles && typeof obj.tiles === "object") {
    for (const [key, val] of Object.entries(obj.tiles as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const itemId = (val as Record<string, unknown>).itemId;
      if (typeof itemId === "string" && itemId in FARM_CATALOG) {
        const placedAt =
          typeof (val as Record<string, unknown>).placedAt === "string"
            ? String((val as Record<string, unknown>).placedAt)
            : new Date().toISOString();
        tiles[key] = { itemId: itemId as FarmItemId, placedAt };
      }
    }
  }

  return { xpSpent, barnLevel, hasStage, tiles };
}

export function getAvailableFarmXp(
  totalXp: number,
  farm: FarmState,
  otherXpSpent = 0
): number {
  return Math.max(0, totalXp - farm.xpSpent - otherXpSpent);
}

export function countFarmAnimals(farm: FarmState): number {
  return Object.values(farm.tiles).filter(
    (t) => FARM_CATALOG[t.itemId]?.category === "animal"
  ).length;
}

export function getMaxAnimals(farm: FarmState): number {
  return BARN_UPGRADES[farm.barnLevel].maxAnimals;
}

export function tileKey(row: number, col: number): string {
  return `${row}-${col}`;
}

export interface FarmActionResult {
  ok: boolean;
  error?: string;
  nextState?: FarmState;
}

export function isItemUnlockedByBand(
  item: FarmCatalogItem,
  totalBandXp: number
): boolean {
  if (item.minBandXp === undefined) return true;
  return totalBandXp >= item.minBandXp;
}

export function getBandMilestoneAnimals(): FarmCatalogItem[] {
  return Object.values(FARM_CATALOG)
    .filter((item) => item.minBandXp !== undefined)
    .sort((a, b) => (a.minBandXp ?? 0) - (b.minBandXp ?? 0));
}

export function getNextLockedBandAnimal(
  totalBandXp: number
): FarmCatalogItem | null {
  return (
    getBandMilestoneAnimals().find(
      (item) => !isItemUnlockedByBand(item, totalBandXp)
    ) ?? null
  );
}

export function getNewlyUnlockedBandAnimals(
  prevBandXp: number,
  nextBandXp: number
): FarmCatalogItem[] {
  if (nextBandXp <= prevBandXp) return [];
  return getBandMilestoneAnimals().filter(
    (item) =>
      item.minBandXp !== undefined &&
      prevBandXp < item.minBandXp &&
      nextBandXp >= item.minBandXp
  );
}

export function buyAndPlaceItem(
  totalXp: number,
  farm: FarmState,
  itemId: FarmItemId,
  key: string,
  totalBandXp = 0,
  otherXpSpent = 0
): FarmActionResult {
  const item = FARM_CATALOG[itemId];
  if (!item) return { ok: false, error: "Unbekanntes Farm-Item." };
  if (farm.tiles[key]) {
    return { ok: false, error: "Dieses Feld ist bereits belegt." };
  }
  if (!isItemUnlockedByBand(item, totalBandXp)) {
    return {
      ok: false,
      error: `Band-Meilenstein benötigt: ${item.minBandXp} Band-XP (aktuell ${totalBandXp} Band-XP).`,
    };
  }
  if (farm.barnLevel < item.minBarnLevel) {
    return {
      ok: false,
      error: `Benötigt Stall-Stufe ${item.minBarnLevel} (aktuell Stufe ${farm.barnLevel}).`,
    };
  }
  if (item.category === "animal" && countFarmAnimals(farm) >= getMaxAnimals(farm)) {
    return {
      ok: false,
      error: `Dein Stall ist voll (max. ${getMaxAnimals(farm)} Tiere). Baue zuerst den Stall aus!`,
    };
  }
  const available = getAvailableFarmXp(totalXp, farm, otherXpSpent);
  if (available < item.cost) {
    return {
      ok: false,
      error: `Nicht genug verfügbare XP (${available} vorhanden, ${item.cost} benötigt).`,
    };
  }

  return {
    ok: true,
    nextState: {
      ...farm,
      xpSpent: farm.xpSpent + item.cost,
      tiles: {
        ...farm.tiles,
        [key]: { itemId, placedAt: new Date().toISOString() },
      },
    },
  };
}

export function sellTileItem(farm: FarmState, key: string): FarmActionResult {
  const existing = farm.tiles[key];
  if (!existing) return { ok: false, error: "Feld ist leer." };
  const item = FARM_CATALOG[existing.itemId];
  const refund = Math.floor((item?.cost ?? 0) * 0.5);
  const nextTiles = { ...farm.tiles };
  delete nextTiles[key];
  return {
    ok: true,
    nextState: {
      ...farm,
      xpSpent: Math.max(0, farm.xpSpent - refund),
      tiles: nextTiles,
    },
  };
}

export function upgradeBarn(
  totalXp: number,
  farm: FarmState,
  otherXpSpent = 0
): FarmActionResult {
  const current = BARN_UPGRADES[farm.barnLevel];
  if (current.upgradeCost === null || farm.barnLevel >= 3) {
    return { ok: false, error: "Dein Stall hat bereits die höchste Stufe!" };
  }
  const available = getAvailableFarmXp(totalXp, farm, otherXpSpent);
  if (available < current.upgradeCost) {
    return {
      ok: false,
      error: `Nicht genug verfügbare XP (${available} vorhanden, ${current.upgradeCost} benötigt).`,
    };
  }
  const nextLevel = (farm.barnLevel + 1) as 2 | 3;
  return {
    ok: true,
    nextState: {
      ...farm,
      barnLevel: nextLevel,
      xpSpent: farm.xpSpent + current.upgradeCost,
    },
  };
}

export function buyBarnStage(
  totalXp: number,
  farm: FarmState,
  otherXpSpent = 0
): FarmActionResult {
  if (farm.hasStage) {
    return { ok: false, error: "Du besitzt die Scheunen-Bühne bereits!" };
  }
  const available = getAvailableFarmXp(totalXp, farm, otherXpSpent);
  if (available < STAGE_UPGRADE_COST) {
    return {
      ok: false,
      error: `Nicht genug verfügbare XP (${available} vorhanden, ${STAGE_UPGRADE_COST} benötigt).`,
    };
  }
  return {
    ok: true,
    nextState: {
      ...farm,
      hasStage: true,
      xpSpent: farm.xpSpent + STAGE_UPGRADE_COST,
    },
  };
}
