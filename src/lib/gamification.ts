import type {
  BadgeId,
  BandProfile,
  Kudo,
  KudoKind,
  SectionType,
  SongLabState,
  SongStatus,
} from "@/types/songlab";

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

export const BASE_KUDO_KINDS: KudoKind[] = [
  "fire_line",
  "fat_groove",
  "goosebumps",
];

export const KUDO_META: Record<KudoKind, { emoji: string; label: string }> = {
  fire_line: { emoji: "🔥", label: "Starke Zeile" },
  fat_groove: { emoji: "🎸", label: "Fetter Groove" },
  goosebumps: { emoji: "🎻", label: "Gänsehaut" },
  danceable: { emoji: "🪩", label: "Tanzbar!" },
  earworm: { emoji: "⚡", label: "Ohrwurm-Alarm" },
  brass_power: { emoji: "🎷", label: "Bläser-Power" },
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

// ============================================================================
// XP-Abzug bei gelöschten Einträgen (XP können niemals negativ werden)
// ============================================================================

function addDeduction(
  map: Record<string, number>,
  userId: string | undefined,
  amount: number
) {
  if (!userId || amount <= 0) return;
  map[userId] = (map[userId] ?? 0) + amount;
}

export function applyXpDeductions(
  profiles: BandProfile[],
  deductions: Record<string, number>
): BandProfile[] {
  return profiles.map((p) => {
    const delta = deductions[p.id] ?? 0;
    if (delta <= 0) return p;
    return {
      ...p,
      xp: Math.max(0, p.xp - delta),
    };
  });
}

export function sumXpDeductions(deductions: Record<string, number>): number {
  return Object.values(deductions).reduce((sum, val) => sum + val, 0);
}

export function calculateKudoRemovalXp(
  kudo: Pick<Kudo, "fromUserId" | "toUserId">
): Record<string, number> {
  const deductions: Record<string, number> = {};
  addDeduction(deductions, kudo.fromUserId, XP_REWARDS.giveKudo);
  if (kudo.toUserId !== kudo.fromUserId) {
    addDeduction(deductions, kudo.toUserId, XP_REWARDS.receiveKudo);
  }
  return deductions;
}

export function calculateMediaDeletionXp(
  state: Pick<SongLabState, "media" | "audioMarkers" | "kudos">,
  mediaId: string
): Record<string, number> {
  const deductions: Record<string, number> = {};
  const asset = state.media.find((m) => m.id === mediaId);
  if (!asset) return deductions;

  addDeduction(deductions, asset.uploadedBy, XP_REWARDS.uploadMedia);

  for (const marker of state.audioMarkers) {
    if (marker.mediaId === mediaId) {
      addDeduction(deductions, marker.authorId, XP_REWARDS.addAudioMarker);
    }
  }

  for (const kudo of state.kudos) {
    if (kudo.targetType === "media" && kudo.targetId === mediaId) {
      const kudoDed = calculateKudoRemovalXp(kudo);
      for (const [uid, amt] of Object.entries(kudoDed)) {
        addDeduction(deductions, uid, amt);
      }
    }
  }

  return deductions;
}

export function calculateSectionDeletionXp(
  state: Pick<SongLabState, "sections" | "versions" | "comments" | "kudos">,
  sectionId: string
): Record<string, number> {
  const deductions: Record<string, number> = {};
  const section = state.sections.find((s) => s.id === sectionId);
  if (!section) return deductions;

  const secVersions = state.versions.filter((v) => v.sectionId === sectionId);
  const hasV1 = secVersions.some((v) => v.versionNumber === 1);
  if (!hasV1) {
    addDeduction(deductions, section.updatedBy, XP_REWARDS.addSection);
  }
  for (const ver of secVersions) {
    addDeduction(
      deductions,
      ver.createdBy,
      ver.versionNumber === 1 ? XP_REWARDS.addSection : XP_REWARDS.editSection
    );
  }

  for (const comment of state.comments) {
    if (comment.sectionId === sectionId) {
      addDeduction(
        deductions,
        comment.authorId,
        XP_REWARDS.addCommentOrSuggestion
      );
    }
  }

  for (const kudo of state.kudos) {
    if (kudo.targetType === "section" && kudo.targetId === sectionId) {
      const kudoDed = calculateKudoRemovalXp(kudo);
      for (const [uid, amt] of Object.entries(kudoDed)) {
        addDeduction(deductions, uid, amt);
      }
    }
  }

  return deductions;
}

export function calculateSongDeletionXp(
  state: Pick<
    SongLabState,
    | "songs"
    | "sections"
    | "versions"
    | "comments"
    | "media"
    | "audioMarkers"
    | "quests"
    | "kudos"
  >,
  songId: string
): Record<string, number> {
  const deductions: Record<string, number> = {};
  const song = state.songs.find((s) => s.id === songId);
  if (!song) return deductions;

  addDeduction(deductions, song.createdBy, XP_REWARDS.createSong);

  const songSections = state.sections.filter((s) => s.songId === songId);
  for (const sec of songSections) {
    const secVersions = state.versions.filter((v) => v.sectionId === sec.id);
    const hasV1 = secVersions.some((v) => v.versionNumber === 1);
    if (!hasV1) {
      addDeduction(deductions, sec.updatedBy, XP_REWARDS.addSection);
    }
    for (const ver of secVersions) {
      addDeduction(
        deductions,
        ver.createdBy,
        ver.versionNumber === 1 ? XP_REWARDS.addSection : XP_REWARDS.editSection
      );
    }
  }

  for (const comment of state.comments) {
    if (comment.songId === songId) {
      addDeduction(
        deductions,
        comment.authorId,
        XP_REWARDS.addCommentOrSuggestion
      );
    }
  }

  for (const asset of state.media) {
    if (asset.songId === songId) {
      addDeduction(deductions, asset.uploadedBy, XP_REWARDS.uploadMedia);
    }
  }

  for (const marker of state.audioMarkers) {
    if (marker.songId === songId) {
      addDeduction(deductions, marker.authorId, XP_REWARDS.addAudioMarker);
    }
  }

  for (const quest of state.quests) {
    if (
      quest.songId === songId &&
      quest.status === "completed" &&
      quest.completedBy
    ) {
      addDeduction(deductions, quest.completedBy, quest.xpReward);
    }
  }

  for (const kudo of state.kudos) {
    if (kudo.songId === songId) {
      const kudoDed = calculateKudoRemovalXp(kudo);
      for (const [uid, amt] of Object.entries(kudoDed)) {
        addDeduction(deductions, uid, amt);
      }
    }
  }

  return deductions;
}
