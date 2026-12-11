import type {
  AppAccentThemeId,
  AvatarFrameId,
  BandProfile,
  BandReward,
  EpCoverStyleId,
  FlairState,
  KudoKind,
  RewardRedemption,
  Song,
  SongLabState,
} from "@/types/songlab";
import { BASE_KUDO_KINDS, KUDO_META } from "@/lib/gamification";

// ============================================================================
// 1. Proberaum-Belohnungen (Gutscheine) – ohne Pizza
// ============================================================================

export const DEFAULT_BAND_REWARDS: BandReward[] = [
  {
    id: "11111111-1111-4111-8111-111111111001",
    title: "Warmup-Song wählen",
    description: "Du suchst den Aufwärm-Song für die nächste Probe aus.",
    emoji: "🎵",
    xpCost: 50,
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111002",
    title: "Style-Challenge in der Probe",
    description:
      "Ein Refrain wird einmal zum Spaß als Reggae, Walzer oder Punk angespielt.",
    emoji: "🎭",
    xpCost: 75,
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111003",
    title: "Setlist-Reihenfolge bestimmen",
    description:
      "Du bestimmst, in welcher Reihenfolge wir bei der Probe spielen.",
    emoji: "📋",
    xpCost: 80,
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111004",
    title: "5 Min. Instrumenten-Tausch",
    description:
      "Alle tauschen 5 Minuten lang die Instrumente für eine Jam-Runde.",
    emoji: "🎸",
    xpCost: 100,
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111005",
    title: "Waffel- oder Eis-Runde bei der Probe",
    description: "Gemeinsame süße Pause für die ganze Band!",
    emoji: "🧇",
    xpCost: 150,
    active: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
];

// ============================================================================
// 2. Profil-Flair & App-Themes – ohne PAX-Banner
// ============================================================================

export interface AppThemeOption {
  id: AppAccentThemeId;
  name: string;
  description: string;
  cost: number;
  previewGradient: string;
  swatchColor: string;
}

export const APP_THEMES: AppThemeOption[] = [
  {
    id: "studio_amber",
    name: "Studio Amber (Standard)",
    description: "Warmes Studio-Bernstein – der klassische #Hashtag-Look.",
    cost: 0,
    previewGradient: "from-amber-500 to-orange-500",
    swatchColor: "#f59e0b",
  },
  {
    id: "neon_concert",
    name: "Neon-Konzert",
    description: "Lebendiges Pink-Violett wie unter Bühnenscheinwerfern.",
    cost: 40,
    previewGradient: "from-fuchsia-500 to-violet-600",
    swatchColor: "#d946ef",
  },
  {
    id: "retro_cassette",
    name: "Retro-Kassette",
    description: "Nostalgischer 80s-Tapedeck-Touch in Koralle & Türkis.",
    cost: 50,
    previewGradient: "from-rose-500 to-teal-500",
    swatchColor: "#f43f5e",
  },
  {
    id: "summer_stoetteritz",
    name: "Sommerabend in Stötteritz",
    description: "Frisches Smaragd-Grün & warmes Abendlicht.",
    cost: 60,
    previewGradient: "from-emerald-500 to-sky-500",
    swatchColor: "#10b981",
  },
  {
    id: "midnight_studio",
    name: "Mitternachts-Studio",
    description: "Klares Tiefblau & Eis-Cyan für späte Songwriting-Sessions.",
    cost: 70,
    previewGradient: "from-sky-500 to-indigo-600",
    swatchColor: "#0ea5e9",
  },
];

export interface ProfileTitleOption {
  title: string;
  cost: number;
  description: string;
}

export const PROFILE_TITLES: ProfileTitleOption[] = [
  {
    title: "Refrain-Architekt",
    cost: 30,
    description: "Baut Hooks, die sofort im Ohr bleiben",
  },
  {
    title: "Groove-Minister",
    cost: 40,
    description: "Hält den Takt und sorgt für Bewegung",
  },
  {
    title: "Sound-Tüftler",
    cost: 45,
    description: "Feilt an Dynamik, Riffs & Übergängen",
  },
  {
    title: "Bridge-Magier",
    cost: 50,
    description: "Verwandelt jede Bridge in einen Gänsehaut-Moment",
  },
  {
    title: "Klarinetten-Ninja",
    cost: 50,
    description: "Transponiert schneller als der Schall",
  },
  {
    title: "Viola-Poet",
    cost: 50,
    description: "Liefert die warmen Streicher-Linien für die Intimität",
  },
];

export interface AvatarFrameOption {
  id: AvatarFrameId;
  name: string;
  cost: number;
  ringClass: string;
}

export const AVATAR_FRAMES: AvatarFrameOption[] = [
  {
    id: "none",
    name: "Kein Rahmen",
    cost: 0,
    ringClass: "",
  },
  {
    id: "gold_ring",
    name: "Gold-Ring",
    cost: 35,
    ringClass: "ring-2 ring-amber-400 ring-offset-2 ring-offset-white dark:ring-offset-zinc-950",
  },
  {
    id: "vinyl_glow",
    name: "Vinyl-Glanz",
    cost: 55,
    ringClass: "ring-2 ring-sky-400 shadow-md shadow-sky-500/40 ring-offset-2 ring-offset-white dark:ring-offset-zinc-950",
  },
  {
    id: "neon_pulse",
    name: "Neon-Puls",
    cost: 65,
    ringClass: "ring-2 ring-fuchsia-500 shadow-md shadow-fuchsia-500/40 ring-offset-2 ring-offset-white dark:ring-offset-zinc-950",
  },
  {
    id: "rainbow_jam",
    name: "Jam-Regenbogen",
    cost: 85,
    ringClass: "ring-2 ring-emerald-400 shadow-lg shadow-amber-500/35 ring-offset-2 ring-offset-white dark:ring-offset-zinc-950",
  },
];

export function getAvatarFrameClass(frame?: AvatarFrameId): string {
  if (!frame || frame === "none") return "";
  return AVATAR_FRAMES.find((f) => f.id === frame)?.ringClass ?? "";
}

export interface ExtraKudoOption {
  kind: KudoKind;
  cost: number;
  emoji: string;
  label: string;
}

export const EXTRA_KUDOS: ExtraKudoOption[] = [
  {
    kind: "danceable",
    cost: 30,
    emoji: KUDO_META.danceable.emoji,
    label: KUDO_META.danceable.label,
  },
  {
    kind: "earworm",
    cost: 40,
    emoji: KUDO_META.earworm.emoji,
    label: KUDO_META.earworm.label,
  },
  {
    kind: "brass_power",
    cost: 45,
    emoji: KUDO_META.brass_power.emoji,
    label: KUDO_META.brass_power.label,
  },
];

export function getUnlockedKudoKinds(flair?: FlairState): KudoKind[] {
  const normalized = normalizeFlairState(flair);
  return Array.from(new Set([...BASE_KUDO_KINDS, ...normalized.unlockedKudos]));
}

// ============================================================================
// 3. Flair-Normalisierung & Gemeinsamer XP-Topf
// ============================================================================

const VALID_THEMES = new Set<AppAccentThemeId>(APP_THEMES.map((t) => t.id));
const VALID_FRAMES = new Set<AvatarFrameId>(AVATAR_FRAMES.map((f) => f.id));
const VALID_EXTRA_KUDO_SET = new Set<KudoKind>(EXTRA_KUDOS.map((k) => k.kind));

export function createDefaultFlairState(): FlairState {
  return {
    xpSpent: 0,
    unlockedThemes: ["studio_amber"],
    activeTheme: "studio_amber",
    unlockedTitles: [],
    activeTitle: null,
    unlockedFrames: ["none"],
    activeFrame: "none",
    unlockedKudos: [],
  };
}

export function normalizeFlairState(raw: unknown): FlairState {
  const defaults = createDefaultFlairState();
  if (!raw || typeof raw !== "object") return defaults;
  const obj = raw as Record<string, unknown>;

  const xpSpent =
    typeof obj.xpSpent === "number" &&
    Number.isFinite(obj.xpSpent) &&
    obj.xpSpent >= 0
      ? obj.xpSpent
      : 0;

  const rawThemes = Array.isArray(obj.unlockedThemes)
    ? obj.unlockedThemes.filter(
        (t): t is AppAccentThemeId =>
          typeof t === "string" && VALID_THEMES.has(t as AppAccentThemeId)
      )
    : [];
  const unlockedThemes: AppAccentThemeId[] = Array.from(
    new Set<AppAccentThemeId>(["studio_amber", ...rawThemes])
  );

  const activeTheme: AppAccentThemeId =
    typeof obj.activeTheme === "string" &&
    unlockedThemes.includes(obj.activeTheme as AppAccentThemeId)
      ? (obj.activeTheme as AppAccentThemeId)
      : "studio_amber";

  const unlockedTitles = Array.isArray(obj.unlockedTitles)
    ? obj.unlockedTitles.filter((t): t is string => typeof t === "string")
    : [];

  const activeTitle =
    typeof obj.activeTitle === "string" && unlockedTitles.includes(obj.activeTitle)
      ? obj.activeTitle
      : null;

  const rawFrames = Array.isArray(obj.unlockedFrames)
    ? obj.unlockedFrames.filter(
        (f): f is AvatarFrameId =>
          typeof f === "string" && VALID_FRAMES.has(f as AvatarFrameId)
      )
    : [];
  const unlockedFrames: AvatarFrameId[] = Array.from(
    new Set<AvatarFrameId>(["none", ...rawFrames])
  );

  const activeFrame: AvatarFrameId =
    typeof obj.activeFrame === "string" &&
    unlockedFrames.includes(obj.activeFrame as AvatarFrameId)
      ? (obj.activeFrame as AvatarFrameId)
      : "none";

  const unlockedKudos = Array.isArray(obj.unlockedKudos)
    ? obj.unlockedKudos.filter(
        (k): k is KudoKind =>
          typeof k === "string" && VALID_EXTRA_KUDO_SET.has(k as KudoKind)
      )
    : [];

  return {
    xpSpent,
    unlockedThemes,
    activeTheme,
    unlockedTitles,
    activeTitle,
    unlockedFrames,
    activeFrame,
    unlockedKudos: Array.from(new Set(unlockedKudos)),
  };
}

export function getOtherXpSpentForFarm(profile: Pick<BandProfile, "flairState">): number {
  return normalizeFlairState(profile.flairState).xpSpent;
}

export function getSpendableXp(
  profile: Pick<BandProfile, "xp" | "farmState" | "flairState">
): number {
  const farmSpent = profile.farmState?.xpSpent ?? 0;
  const flairSpent = normalizeFlairState(profile.flairState).xpSpent;
  return Math.max(0, profile.xp - farmSpent - flairSpent);
}

export interface FlairActionResult {
  ok: boolean;
  error?: string;
  nextFlair?: FlairState;
  unlockedNew?: boolean;
}

export function unlockOrSelectTheme(
  profile: Pick<BandProfile, "xp" | "farmState" | "flairState">,
  themeId: AppAccentThemeId
): FlairActionResult {
  const theme = APP_THEMES.find((t) => t.id === themeId);
  if (!theme) return { ok: false, error: "Unbekanntes Theme." };
  const flair = normalizeFlairState(profile.flairState);

  if (flair.unlockedThemes.includes(themeId)) {
    return {
      ok: true,
      unlockedNew: false,
      nextFlair: { ...flair, activeTheme: themeId },
    };
  }

  const spendable = getSpendableXp(profile);
  if (spendable < theme.cost) {
    return {
      ok: false,
      error: `Nicht genug verfügbare XP (${spendable} frei, ${theme.cost} benötigt).`,
    };
  }

  return {
    ok: true,
    unlockedNew: true,
    nextFlair: {
      ...flair,
      xpSpent: flair.xpSpent + theme.cost,
      unlockedThemes: [...flair.unlockedThemes, themeId],
      activeTheme: themeId,
    },
  };
}

export function unlockOrSelectTitle(
  profile: Pick<BandProfile, "xp" | "farmState" | "flairState">,
  title: string | null
): FlairActionResult {
  const flair = normalizeFlairState(profile.flairState);
  if (title === null) {
    return {
      ok: true,
      unlockedNew: false,
      nextFlair: { ...flair, activeTitle: null },
    };
  }

  const def = PROFILE_TITLES.find((t) => t.title === title);
  if (!def) return { ok: false, error: "Unbekannter Titel." };

  if (flair.unlockedTitles.includes(title)) {
    return {
      ok: true,
      unlockedNew: false,
      nextFlair: {
        ...flair,
        activeTitle: flair.activeTitle === title ? null : title,
      },
    };
  }

  const spendable = getSpendableXp(profile);
  if (spendable < def.cost) {
    return {
      ok: false,
      error: `Nicht genug verfügbare XP (${spendable} frei, ${def.cost} benötigt).`,
    };
  }

  return {
    ok: true,
    unlockedNew: true,
    nextFlair: {
      ...flair,
      xpSpent: flair.xpSpent + def.cost,
      unlockedTitles: [...flair.unlockedTitles, title],
      activeTitle: title,
    },
  };
}

export function unlockOrSelectFrame(
  profile: Pick<BandProfile, "xp" | "farmState" | "flairState">,
  frameId: AvatarFrameId
): FlairActionResult {
  const def = AVATAR_FRAMES.find((f) => f.id === frameId);
  if (!def) return { ok: false, error: "Unbekannter Rahmen." };
  const flair = normalizeFlairState(profile.flairState);

  if (flair.unlockedFrames.includes(frameId)) {
    return {
      ok: true,
      unlockedNew: false,
      nextFlair: { ...flair, activeFrame: frameId },
    };
  }

  const spendable = getSpendableXp(profile);
  if (spendable < def.cost) {
    return {
      ok: false,
      error: `Nicht genug verfügbare XP (${spendable} frei, ${def.cost} benötigt).`,
    };
  }

  return {
    ok: true,
    unlockedNew: true,
    nextFlair: {
      ...flair,
      xpSpent: flair.xpSpent + def.cost,
      unlockedFrames: [...flair.unlockedFrames, frameId],
      activeFrame: frameId,
    },
  };
}

export function unlockExtraKudo(
  profile: Pick<BandProfile, "xp" | "farmState" | "flairState">,
  kind: KudoKind
): FlairActionResult {
  const def = EXTRA_KUDOS.find((k) => k.kind === kind);
  if (!def) return { ok: false, error: "Unbekannte Kudo-Reaktion." };
  const flair = normalizeFlairState(profile.flairState);

  if (flair.unlockedKudos.includes(kind)) {
    return { ok: true, unlockedNew: false, nextFlair: flair };
  }

  const spendable = getSpendableXp(profile);
  if (spendable < def.cost) {
    return {
      ok: false,
      error: `Nicht genug verfügbare XP (${spendable} frei, ${def.cost} benötigt).`,
    };
  }

  return {
    ok: true,
    unlockedNew: true,
    nextFlair: {
      ...flair,
      xpSpent: flair.xpSpent + def.cost,
      unlockedKudos: [...flair.unlockedKudos, kind],
    },
  };
}

export interface RedemptionResult {
  ok: boolean;
  error?: string;
  nextFlair?: FlairState;
  redemption?: RewardRedemption;
}

export function createRewardRedemption(
  profile: BandProfile,
  reward: BandReward,
  note: string,
  redemptionId: string
): RedemptionResult {
  if (!reward.active) {
    return { ok: false, error: "Diese Belohnung ist aktuell nicht aktiv." };
  }
  const spendable = getSpendableXp(profile);
  if (spendable < reward.xpCost) {
    return {
      ok: false,
      error: `Nicht genug verfügbare XP (${spendable} frei, ${reward.xpCost} benötigt).`,
    };
  }

  const flair = normalizeFlairState(profile.flairState);
  return {
    ok: true,
    nextFlair: {
      ...flair,
      xpSpent: flair.xpSpent + reward.xpCost,
    },
    redemption: {
      id: redemptionId,
      rewardId: reward.id,
      rewardTitle: reward.title,
      rewardEmoji: reward.emoji,
      xpCost: reward.xpCost,
      redeemedBy: profile.id,
      status: "pending",
      note: note.trim(),
      createdAt: new Date().toISOString(),
    },
  };
}

// ============================================================================
// 4. Schallplatten-Trophäen & Virtuelle Band-EP – ohne PAX-Banner
// ============================================================================

export interface EpCoverStyleOption {
  id: EpCoverStyleId;
  name: string;
  gradientClass: string;
  accentTextClass: string;
}

export const EP_COVER_STYLES: EpCoverStyleOption[] = [
  {
    id: "vinyl_amber",
    name: "Bernstein-Vinyl",
    gradientClass: "from-zinc-900 via-amber-950 to-orange-900",
    accentTextClass: "text-amber-300",
  },
  {
    id: "neon_stage",
    name: "Konzertlicht",
    gradientClass: "from-slate-950 via-fuchsia-950 to-violet-900",
    accentTextClass: "text-fuchsia-300",
  },
  {
    id: "sunset_stoetteritz",
    name: "Stötteritz-Abendrot",
    gradientClass: "from-stone-900 via-rose-950 to-amber-900",
    accentTextClass: "text-rose-200",
  },
  {
    id: "midnight_acoustic",
    name: "Akustik-Nacht",
    gradientClass: "from-slate-950 via-sky-950 to-emerald-950",
    accentTextClass: "text-sky-300",
  },
];

export interface RecordAwardStatus {
  id: "silver" | "gold" | "platinum" | "diamond";
  title: string;
  emoji: string;
  minBandXp: number;
  minSongsLabel: string;
  unlocked: boolean;
  xpProgressPercent: number;
}

export function evaluateRecordAwards(
  totalBandXp: number,
  songs: Pick<Song, "status">[]
): RecordAwardStatus[] {
  const totalSongs = songs.length;
  const rehearsalOrLiveCount = songs.filter(
    (s) => s.status === "rehearsal_ready" || s.status === "live_ready"
  ).length;
  const liveReadyCount = songs.filter((s) => s.status === "live_ready").length;

  const definitions: {
    id: RecordAwardStatus["id"];
    title: string;
    emoji: string;
    minBandXp: number;
    minSongsLabel: string;
    songsOk: boolean;
  }[] = [
    {
      id: "silver",
      title: "Silberne Schallplatte",
      emoji: "🥈",
      minBandXp: 400,
      minSongsLabel: "mind. 1 Song gestartet",
      songsOk: totalSongs >= 1,
    },
    {
      id: "gold",
      title: "Goldene Schallplatte",
      emoji: "📀",
      minBandXp: 800,
      minSongsLabel: "mind. 1 Probenreif- oder Live-Song",
      songsOk: rehearsalOrLiveCount >= 1,
    },
    {
      id: "platinum",
      title: "Platin-Schallplatte",
      emoji: "💿",
      minBandXp: 1500,
      minSongsLabel: "mind. 2 Live-Ready Songs",
      songsOk: liveReadyCount >= 2,
    },
    {
      id: "diamond",
      title: "Diamant-Schallplatte",
      emoji: "💎",
      minBandXp: 2500,
      minSongsLabel: "mind. 3 Live-Ready Songs",
      songsOk: liveReadyCount >= 3,
    },
  ];

  return definitions.map((d) => ({
    id: d.id,
    title: d.title,
    emoji: d.emoji,
    minBandXp: d.minBandXp,
    minSongsLabel: d.minSongsLabel,
    unlocked: totalBandXp >= d.minBandXp && d.songsOk,
    xpProgressPercent: Math.min(
      100,
      Math.round((totalBandXp / d.minBandXp) * 100)
    ),
  }));
}

export interface EpCreditEntry {
  profile: BandProfile;
  roles: string[];
}

export interface BandEpSummary {
  liveTracks: Song[];
  upcomingTracks: Song[];
  epCredits: EpCreditEntry[];
}

export function buildBandEpSummary(
  state: Pick<
    SongLabState,
    "songs" | "sections" | "versions" | "media" | "comments" | "profiles"
  >
): BandEpSummary {
  const liveTracks = state.songs.filter((s) => s.status === "live_ready");
  const upcomingTracks = state.songs.filter(
    (s) => s.status === "rehearsal_ready"
  );

  const featuredSongs = liveTracks.length > 0 ? liveTracks : upcomingTracks;
  const featuredIds = new Set(featuredSongs.map((s) => s.id));
  const roleMap = new Map<string, Set<string>>();

  const addRole = (userId: string, role: string) => {
    if (!roleMap.has(userId)) roleMap.set(userId, new Set());
    roleMap.get(userId)!.add(role);
  };

  for (const s of featuredSongs) {
    addRole(s.createdBy, "Idee");
  }
  for (const sec of state.sections) {
    if (featuredIds.has(sec.songId)) addRole(sec.updatedBy, "Text");
  }
  for (const ver of state.versions) {
    if (featuredIds.has(ver.songId)) addRole(ver.createdBy, "Text");
  }
  for (const m of state.media) {
    if (featuredIds.has(m.songId)) addRole(m.uploadedBy, "Musik / Noten");
  }
  for (const c of state.comments) {
    if (featuredIds.has(c.songId)) addRole(c.authorId, "Feedback");
  }

  const epCredits: EpCreditEntry[] = [];
  for (const [uid, roles] of roleMap.entries()) {
    const profile = state.profiles.find((p) => p.id === uid);
    if (profile) {
      epCredits.push({ profile, roles: Array.from(roles) });
    }
  }

  return {
    liveTracks,
    upcomingTracks,
    epCredits,
  };
}
