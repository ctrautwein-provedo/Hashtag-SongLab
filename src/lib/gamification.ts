import type { BadgeId, KudoKind, SectionType, SongStatus } from "@/types/songlab";

export interface BadgeDefinition {
  id: BadgeId;
  name: string;
  emoji: string;
  description: string;
}

export const BADGES: Record<BadgeId, BadgeDefinition> = {
  spark_starter: {
    id: "spark_starter",
    name: "Funken-Zünder",
    emoji: "🔥",
    description: "Erste Song-Idee gestartet",
  },
  bridge_builder: {
    id: "bridge_builder",
    name: "Brückenbauer",
    emoji: "🌉",
    description: "Eine Bridge zu einem Song beigesteuert",
  },
  voice_memo_hero: {
    id: "voice_memo_hero",
    name: "Sprachmemo-Held",
    emoji: "🎙️",
    description: "Erste Audio-Idee hochgeladen oder aufgenommen",
  },
  team_player: {
    id: "team_player",
    name: "Teamplayer",
    emoji: "🤝",
    description: "An einem Song mitgearbeitet, den jemand anderes gestartet hat",
  },
  wordsmith: {
    id: "wordsmith",
    name: "Wortakrobat",
    emoji: "✍️",
    description: "Mindestens 3 Text-Versionen beigesteuert",
  },
  polish_pro: {
    id: "polish_pro",
    name: "Feinschliff",
    emoji: "✨",
    description: "Hilfreiches Feedback, Kudos oder einen Textvorschlag gegeben",
  },
  sheet_wizard: {
    id: "sheet_wizard",
    name: "Noten-Profi",
    emoji: "🎼",
    description: "Noten (MusicXML oder PDF) mit der Band geteilt",
  },
};

export const XP_REWARDS = {
  createSong: 40,
  addSection: 20,
  editSection: 15,
  uploadMedia: 25,
  addCommentOrSuggestion: 10,
  addAudioMarker: 10,
  giveKudo: 5,
  receiveKudo: 10,
  completeQuestDefault: 30,
};

export interface BandLevelInfo {
  level: number;
  title: string;
  minXp: number;
  nextXp: number | null;
  progressPercent: number;
}

export const BAND_LEVELS = [
  { level: 1, title: "Proberaum-Funken", minXp: 0 },
  { level: 2, title: "Stötteritz-Vibe", minXp: 400 },
  { level: 3, title: "Marienkirche-Groove", minXp: 800 },
  { level: 4, title: "Sommerkonzert-Crew", minXp: 1500 },
  { level: 5, title: "PAX-Headliner", minXp: 2000 },
  { level: 6, title: "#Hashtag Legenden", minXp: 2500 },
];

export function getBandLevel(totalXp: number): BandLevelInfo {
  let current = BAND_LEVELS[0];
  let next: (typeof BAND_LEVELS)[number] | null = BAND_LEVELS[1] ?? null;

  for (let i = 0; i < BAND_LEVELS.length; i++) {
    if (totalXp >= BAND_LEVELS[i].minXp) {
      current = BAND_LEVELS[i];
      next = BAND_LEVELS[i + 1] ?? null;
    }
  }

  const progressPercent = next
    ? Math.min(
        100,
        Math.round(((totalXp - current.minXp) / (next.minXp - current.minXp)) * 100)
      )
    : 100;

  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextXp: next ? next.minXp : null,
    progressPercent,
  };
}

export const SONG_STATUS_META: Record<
  SongStatus,
  { label: string; emoji: string; badgeClass: string; description: string }
> = {
  spark: {
    label: "Funke",
    emoji: "💡",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    description: "Erste Idee, Thema oder Fragment",
  },
  in_progress: {
    label: "Im Bau",
    emoji: "✍️",
    badgeClass:
      "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    description: "Text & Musik wachsen gemeinsam",
  },
  rehearsal_ready: {
    label: "Probenreif",
    emoji: "🎸",
    badgeClass:
      "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
    description: "Bereit für den Proberaum",
  },
  live_ready: {
    label: "Live-Ready",
    emoji: "🎤",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    description: "Bereit für Gottesdienst & Bühne",
  },
};

export const SECTION_TYPE_META: Record<
  SectionType,
  { label: string; shortLabel: string; accent: string }
> = {
  intro: { label: "Intro", shortLabel: "INT", accent: "border-l-slate-400" },
  verse: { label: "Strophe", shortLabel: "STR", accent: "border-l-sky-500" },
  pre_chorus: {
    label: "Pre-Chorus",
    shortLabel: "PRE",
    accent: "border-l-indigo-500",
  },
  chorus: { label: "Refrain", shortLabel: "REF", accent: "border-l-amber-500" },
  bridge: { label: "Bridge", shortLabel: "BRG", accent: "border-l-rose-500" },
  outro: { label: "Outro", shortLabel: "OUT", accent: "border-l-emerald-500" },
  instrumental: {
    label: "Instrumental / Solo",
    shortLabel: "SOL",
    accent: "border-l-purple-500",
  },
};

export const KUDO_META: Record<KudoKind, { emoji: string; label: string }> = {
  fire_line: { emoji: "🔥", label: "Starke Zeile" },
  fat_groove: { emoji: "🎸", label: "Fetter Groove" },
  goosebumps: { emoji: "🎻", label: "Gänsehaut" },
};

export const BAND_INSTRUMENTS = [
  "Gesang",
  "E-Gitarre",
  "Akustik-Gitarre",
  "Keyboard / Piano",
  "Bass",
  "Schlagzeug",
  "Viola",
  "Klarinette",
  "Songwriting / Text",
];

export const GENRE_SUGGESTIONS = [
  "Pop",
  "FolkRock",
  "Indie-Rock",
  "Ballade",
  "Akustik",
  "Worship-Pop",
  "Funk-Rock",
];

export const VIBE_SUGGESTIONS = [
  "tanzbar",
  "intim",
  "druckvoll",
  "hoffnungsvoll",
  "nachdenklich",
  "sommerlich",
  "ehrlich",
];
