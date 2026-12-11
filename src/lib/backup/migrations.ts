import type {
  ActivityItem,
  AudioMarker,
  BadgeId,
  BandProfile,
  BandReward,
  EpCoverStyleId,
  Kudo,
  KudoKind,
  MediaAsset,
  MediaFileType,
  RewardRedemption,
  SectionComment,
  SectionType,
  SectionVersion,
  Song,
  SongLabState,
  SongQuest,
  SongSection,
  SongStatus,
} from "@/types/songlab";
import { CURRENT_SCHEMA_VERSION } from "@/lib/backup/types";
import { normalizeFarmState } from "@/lib/farm";
import { normalizeOnboardingState } from "@/lib/onboarding";
import {
  DEFAULT_BAND_REWARDS,
  EP_COVER_STYLES,
  normalizeFlairState,
} from "@/lib/rewards";

type UnknownRecord = Record<string, unknown>;

interface MigrationStep {
  fromVersion: number;
  toVersion: number;
  description: string;
  migrate: (raw: UnknownRecord) => UnknownRecord;
}

/**
 * Registrierte Schema-Migrationen.
 * Sobald sich zukünftig das SQL- oder App-Schema ändert (CURRENT_SCHEMA_VERSION erhöhen),
 * hier einen neuen Schritt (z. B. fromVersion: 1 -> toVersion: 2) ergänzen.
 * Alte Backups durchlaufen automatisch alle Schritte bis zur aktuellen Version.
 */
const MIGRATIONS: MigrationStep[] = [
  // Beispiel für künftige Erweiterungen:
  // {
  //   fromVersion: 1,
  //   toVersion: 2,
  //   description: "Benennt songs.musicalKey in keySignature um",
  //   migrate: (raw) => raw,
  // }
];

const VALID_SONG_STATUSES: SongStatus[] = [
  "spark",
  "in_progress",
  "rehearsal_ready",
  "live_ready",
];

const VALID_SECTION_TYPES: SectionType[] = [
  "intro",
  "verse",
  "pre_chorus",
  "chorus",
  "bridge",
  "outro",
  "instrumental",
];

const VALID_MEDIA_TYPES: MediaFileType[] = ["audio", "pdf", "text", "musicxml"];

const VALID_KUDO_KINDS: KudoKind[] = [
  "fire_line",
  "fat_groove",
  "goosebumps",
  "danceable",
  "earworm",
  "brass_power",
];

const VALID_BADGES: BadgeId[] = [
  "spark_starter",
  "bridge_builder",
  "voice_memo_hero",
  "team_player",
  "wordsmith",
  "polish_pro",
  "sheet_wizard",
];

function asString(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val : fallback;
}

function asNumber(val: unknown, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function asNullableNumber(val: unknown): number | null {
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

function asBoolean(val: unknown, fallback = false): boolean {
  return typeof val === "boolean" ? val : fallback;
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((x): x is string => typeof x === "string");
}

function asArray(val: unknown): UnknownRecord[] {
  if (!Array.isArray(val)) return [];
  return val.filter(
    (x): x is UnknownRecord => typeof x === "object" && x !== null
  );
}

/**
 * Hilfsfunktion: Liest ein Feld wahlweise aus camelCase oder snake_case
 * (falls ein Backup direkt aus SQL-Exporten oder älteren Schema-Varianten stammt).
 */
function pick(obj: UnknownRecord, ...keys: string[]): unknown {
  for (const k of keys) {
    if (k in obj && obj[k] !== undefined) return obj[k];
  }
  return undefined;
}

export interface MigrationResult {
  state: SongLabState;
  migrationsApplied: string[];
  warnings: string[];
}

/**
 * Führt explizite Schema-Migrationen + defensive Normalisierung + Fremdschlüssel-Reparatur aus.
 * Garantiert, dass auch Backups mit fehlenden neuen Feldern, gelöschten Alt-Feldern
 * oder geänderter Tabellenstruktur sauber in das aktuelle Schema importiert werden.
 */
export function migrateAndNormalizeBackupData(
  rawData: unknown,
  sourceSchemaVersion: number,
  fallbackAdminId: string
): MigrationResult {
  const warnings: string[] = [];
  const migrationsApplied: string[] = [];

  if (typeof rawData !== "object" || rawData === null) {
    throw new Error("Ungültige database.json: Erwartet ein JSON-Objekt.");
  }

  let working: UnknownRecord = { ...(rawData as UnknownRecord) };
  let version = Number.isFinite(sourceSchemaVersion) ? sourceSchemaVersion : 1;

  if (version > CURRENT_SCHEMA_VERSION) {
    warnings.push(
      `Backup stammt aus einer neueren Schema-Version (v${version} > aktuell v${CURRENT_SCHEMA_VERSION}). Unbekannte Felder werden sicher ignoriert.`
    );
  }

  // 1. Geordnete Migrations-Pipeline durchlaufen
  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS.find((m) => m.fromVersion === version);
    if (!step) {
      warnings.push(
        `Kein expliziter Migrationsschritt für v${version} → v${version + 1} – defensive Normalisierung übernimmt.`
      );
      version += 1;
      continue;
    }
    working = step.migrate(working);
    migrationsApplied.push(`v${step.fromVersion} → v${step.toVersion}: ${step.description}`);
    version = step.toVersion;
  }

  const nowIso = new Date().toISOString();

  // 2. Band-Einstellungen normalisieren
  const rawSettings = (pick(working, "settings", "band_settings") ?? {}) as UnknownRecord;
  const rawEpStyle = asString(
    pick(rawSettings, "epCoverStyle", "ep_cover_style"),
    "vinyl_amber"
  );
  const validEpStyle: EpCoverStyleId = EP_COVER_STYLES.some(
    (s) => s.id === rawEpStyle
  )
    ? (rawEpStyle as EpCoverStyleId)
    : "vinyl_amber";
  const settings = {
    bandName: asString(pick(rawSettings, "bandName", "band_name"), "#Hashtag"),
    inviteCode: asString(
      pick(rawSettings, "inviteCode", "invite_code"),
      "HASHTAG-LEIPZIG"
    ),
    epTitle: asString(
      pick(rawSettings, "epTitle", "ep_title"),
      "Stötteritz Sessions"
    ),
    epCoverStyle: validEpStyle,
  };

  // 3. Profile normalisieren
  const profiles: BandProfile[] = asArray(pick(working, "profiles")).map((p, idx) => {
    const roleVal = pick(p, "role");
    const badges = asStringArray(pick(p, "badges")).filter((b): b is BadgeId =>
      VALID_BADGES.includes(b as BadgeId)
    );
    return {
      id: asString(pick(p, "id"), `restored-user-${idx}`),
      displayName: asString(
        pick(p, "displayName", "display_name", "name"),
        "Bandmitglied"
      ),
      email: asString(pick(p, "email"), ""),
      role: roleVal === "admin" ? "admin" : "member",
      instruments: asStringArray(pick(p, "instruments")),
      avatarColor: asString(pick(p, "avatarColor", "avatar_color"), "#f59e0b"),
      xp: asNumber(pick(p, "xp"), 0),
      badges,
      emailNotifications: asBoolean(
        pick(p, "emailNotifications", "email_notifications"),
        true
      ),
      farmState: normalizeFarmState(pick(p, "farmState", "farm_state")),
      flairState: normalizeFlairState(pick(p, "flairState", "flair_state")),
      onboardingState: normalizeOnboardingState(
        pick(p, "onboardingState", "onboarding_state")
      ),
      createdAt: asString(pick(p, "createdAt", "created_at"), nowIso),
    };
  });

  const validProfileIds = new Set(profiles.map((p) => p.id));
  const resolveUserId = (id: unknown): string => {
    const str = asString(id);
    if (str && validProfileIds.has(str)) return str;
    return fallbackAdminId;
  };

  // 4. Songs normalisieren
  const songs: Song[] = asArray(pick(working, "songs")).map((s, idx) => {
    const rawStatus = asString(pick(s, "status"), "spark");
    const status: SongStatus = VALID_SONG_STATUSES.includes(rawStatus as SongStatus)
      ? (rawStatus as SongStatus)
      : "spark";
    return {
      id: asString(pick(s, "id"), `restored-song-${idx}`),
      title: asString(pick(s, "title"), "Unbenannter Song"),
      idea: asString(pick(s, "idea", "description"), ""),
      status,
      genres: asStringArray(pick(s, "genres")),
      vibes: asStringArray(pick(s, "vibes")),
      musicalKey: asString(pick(s, "musicalKey", "musical_key", "key"), ""),
      bpm: asNullableNumber(pick(s, "bpm")),
      notes: asString(pick(s, "notes"), ""),
      createdBy: resolveUserId(pick(s, "createdBy", "created_by")),
      createdAt: asString(pick(s, "createdAt", "created_at"), nowIso),
      updatedAt: asString(pick(s, "updatedAt", "updated_at"), nowIso),
    };
  });

  const validSongIds = new Set(songs.map((s) => s.id));

  // 5. Bausteine (song_sections) normalisieren & verwaiste Songs bereinigen
  let droppedOrphans = 0;
  const sections: SongSection[] = [];
  for (const s of asArray(pick(working, "sections", "song_sections"))) {
    const songId = asString(pick(s, "songId", "song_id"));
    if (!validSongIds.has(songId)) {
      droppedOrphans += 1;
      continue;
    }
    const rawType = asString(pick(s, "sectionType", "section_type"), "verse");
    const sectionType: SectionType = VALID_SECTION_TYPES.includes(
      rawType as SectionType
    )
      ? (rawType as SectionType)
      : "verse";
    sections.push({
      id: asString(pick(s, "id"), `restored-sec-${sections.length}`),
      songId,
      sectionType,
      label: asString(pick(s, "label"), "Abschnitt"),
      content: asString(pick(s, "content"), ""),
      position: asNumber(pick(s, "position"), sections.length),
      updatedBy: resolveUserId(pick(s, "updatedBy", "updated_by")),
      updatedAt: asString(pick(s, "updatedAt", "updated_at"), nowIso),
    });
  }

  const validSectionIds = new Set(sections.map((s) => s.id));

  // 6. Versionen normalisieren
  const versions: SectionVersion[] = [];
  for (const v of asArray(pick(working, "versions", "section_versions"))) {
    const songId = asString(pick(v, "songId", "song_id"));
    const sectionId = asString(pick(v, "sectionId", "section_id"));
    if (!validSongIds.has(songId) || !validSectionIds.has(sectionId)) {
      droppedOrphans += 1;
      continue;
    }
    versions.push({
      id: asString(pick(v, "id"), `restored-ver-${versions.length}`),
      sectionId,
      songId,
      versionNumber: asNumber(pick(v, "versionNumber", "version_number"), 1),
      content: asString(pick(v, "content"), ""),
      changeNote: asString(pick(v, "changeNote", "change_note"), ""),
      createdBy: resolveUserId(pick(v, "createdBy", "created_by")),
      createdAt: asString(pick(v, "createdAt", "created_at"), nowIso),
    });
  }

  // 7. Kommentare & Vorschläge normalisieren
  const comments: SectionComment[] = [];
  for (const c of asArray(pick(working, "comments", "section_comments"))) {
    const songId = asString(pick(c, "songId", "song_id"));
    if (!validSongIds.has(songId)) {
      droppedOrphans += 1;
      continue;
    }
    const rawSecId = pick(c, "sectionId", "section_id");
    const sectionId =
      typeof rawSecId === "string" && validSectionIds.has(rawSecId)
        ? rawSecId
        : null;
    comments.push({
      id: asString(pick(c, "id"), `restored-com-${comments.length}`),
      songId,
      sectionId,
      authorId: resolveUserId(pick(c, "authorId", "author_id")),
      body: asString(pick(c, "body"), ""),
      isSuggestion: asBoolean(pick(c, "isSuggestion", "is_suggestion"), false),
      suggestedContent:
        typeof pick(c, "suggestedContent", "suggested_content") === "string"
          ? asString(pick(c, "suggestedContent", "suggested_content"))
          : undefined,
      accepted: asBoolean(pick(c, "accepted"), false),
      createdAt: asString(pick(c, "createdAt", "created_at"), nowIso),
    });
  }

  // 8. Medien-Assets normalisieren
  const media: MediaAsset[] = [];
  for (const m of asArray(pick(working, "media", "media_assets"))) {
    const songId = asString(pick(m, "songId", "song_id"));
    if (!validSongIds.has(songId)) {
      droppedOrphans += 1;
      continue;
    }
    const rawSecId = pick(m, "sectionId", "section_id");
    const sectionId =
      typeof rawSecId === "string" && validSectionIds.has(rawSecId)
        ? rawSecId
        : null;
    const rawType = asString(pick(m, "fileType", "file_type"), "text");
    const fileType: MediaFileType = VALID_MEDIA_TYPES.includes(
      rawType as MediaFileType
    )
      ? (rawType as MediaFileType)
      : "text";
    media.push({
      id: asString(pick(m, "id"), `restored-media-${media.length}`),
      songId,
      sectionId,
      title: asString(pick(m, "title"), "Musik-Idee"),
      fileType,
      mimeType: asString(
        pick(m, "mimeType", "mime_type"),
        "application/octet-stream"
      ),
      url: asString(pick(m, "url", "public_url"), ""),
      textContent:
        typeof pick(m, "textContent", "text_content") === "string"
          ? asString(pick(m, "textContent", "text_content"))
          : undefined,
      instruments: asStringArray(pick(m, "instruments")),
      uploadedBy: resolveUserId(pick(m, "uploadedBy", "uploaded_by")),
      createdAt: asString(pick(m, "createdAt", "created_at"), nowIso),
    });
  }

  const validMediaIds = new Set(media.map((m) => m.id));

  // 9. Audio-Marker normalisieren
  const audioMarkers: AudioMarker[] = [];
  for (const a of asArray(pick(working, "audioMarkers", "audio_markers"))) {
    const mediaId = asString(pick(a, "mediaId", "media_id"));
    const songId = asString(pick(a, "songId", "song_id"));
    if (!validMediaIds.has(mediaId) || !validSongIds.has(songId)) {
      droppedOrphans += 1;
      continue;
    }
    audioMarkers.push({
      id: asString(pick(a, "id"), `restored-marker-${audioMarkers.length}`),
      mediaId,
      songId,
      timestampSeconds: asNumber(
        pick(a, "timestampSeconds", "timestamp_seconds"),
        0
      ),
      comment: asString(pick(a, "comment"), ""),
      authorId: resolveUserId(pick(a, "authorId", "author_id")),
      createdAt: asString(pick(a, "createdAt", "created_at"), nowIso),
    });
  }

  // 10. Quests normalisieren
  const quests: SongQuest[] = [];
  for (const q of asArray(pick(working, "quests", "song_quests"))) {
    const songId = asString(pick(q, "songId", "song_id"));
    if (!validSongIds.has(songId)) {
      droppedOrphans += 1;
      continue;
    }
    const rawCompletedBy = pick(q, "completedBy", "completed_by");
    quests.push({
      id: asString(pick(q, "id"), `restored-quest-${quests.length}`),
      songId,
      title: asString(pick(q, "title"), "Band-Quest"),
      description: asString(pick(q, "description"), ""),
      xpReward: asNumber(pick(q, "xpReward", "xp_reward"), 30),
      instrumentTag:
        typeof pick(q, "instrumentTag", "instrument_tag") === "string"
          ? asString(pick(q, "instrumentTag", "instrument_tag"))
          : undefined,
      status: pick(q, "status") === "completed" ? "completed" : "open",
      createdBy: resolveUserId(pick(q, "createdBy", "created_by")),
      completedBy:
        typeof rawCompletedBy === "string"
          ? resolveUserId(rawCompletedBy)
          : undefined,
      completedAt:
        typeof pick(q, "completedAt", "completed_at") === "string"
          ? asString(pick(q, "completedAt", "completed_at"))
          : undefined,
      createdAt: asString(pick(q, "createdAt", "created_at"), nowIso),
    });
  }

  // 11. Kudos normalisieren
  const kudos: Kudo[] = [];
  for (const k of asArray(pick(working, "kudos"))) {
    const songId = asString(pick(k, "songId", "song_id"));
    if (!validSongIds.has(songId)) continue;
    const rawKind = asString(pick(k, "kind"), "fire_line");
    const kind: KudoKind = VALID_KUDO_KINDS.includes(rawKind as KudoKind)
      ? (rawKind as KudoKind)
      : "fire_line";
    const rawTarget = asString(pick(k, "targetType", "target_type"), "song");
    const targetType =
      rawTarget === "song" ||
      rawTarget === "section" ||
      rawTarget === "media" ||
      rawTarget === "comment"
        ? rawTarget
        : "song";
    kudos.push({
      id: asString(pick(k, "id"), `restored-kudo-${kudos.length}`),
      songId,
      targetType,
      targetId: asString(pick(k, "targetId", "target_id"), songId),
      kind,
      fromUserId: resolveUserId(pick(k, "fromUserId", "from_user_id")),
      toUserId: resolveUserId(pick(k, "toUserId", "to_user_id")),
      createdAt: asString(pick(k, "createdAt", "created_at"), nowIso),
    });
  }

  // 12. Aktivitäten normalisieren
  const activities: ActivityItem[] = asArray(pick(working, "activities")).map(
    (a, idx) => {
      const rawSongId = pick(a, "songId", "song_id");
      return {
        id: asString(pick(a, "id"), `restored-act-${idx}`),
        songId:
          typeof rawSongId === "string" && validSongIds.has(rawSongId)
            ? rawSongId
            : undefined,
        actorId: resolveUserId(pick(a, "actorId", "actor_id")),
        actionType: asString(pick(a, "actionType", "action_type"), "update"),
        summary: asString(pick(a, "summary"), ""),
        xpAwarded: asNumber(pick(a, "xpAwarded", "xp_awarded"), 0),
        createdAt: asString(pick(a, "createdAt", "created_at"), nowIso),
      };
    }
  );

  // 13. Proberaum-Belohnungen & Einlösungen normalisieren
  const rawRewards = asArray(pick(working, "bandRewards", "band_rewards"));
  const bandRewards: BandReward[] =
    rawRewards.length > 0
      ? rawRewards.map((r, idx) => ({
          id: asString(pick(r, "id"), `restored-reward-${idx}`),
          title: asString(pick(r, "title"), "Band-Gutschein"),
          description: asString(pick(r, "description"), ""),
          emoji: asString(pick(r, "emoji"), "🎟️"),
          xpCost: asNumber(pick(r, "xpCost", "xp_cost"), 50),
          active: asBoolean(pick(r, "active"), true),
          createdAt: asString(pick(r, "createdAt", "created_at"), nowIso),
        }))
      : DEFAULT_BAND_REWARDS.map((r) => ({ ...r }));

  const validRewardIds = new Set(bandRewards.map((r) => r.id));
  const rewardRedemptions: RewardRedemption[] = asArray(
    pick(working, "rewardRedemptions", "reward_redemptions")
  ).map((rd, idx) => {
    const rawRewardId = pick(rd, "rewardId", "reward_id");
    const rawFulfilledBy = pick(rd, "fulfilledBy", "fulfilled_by");
    return {
      id: asString(pick(rd, "id"), `restored-redemption-${idx}`),
      rewardId:
        typeof rawRewardId === "string" && validRewardIds.has(rawRewardId)
          ? rawRewardId
          : null,
      rewardTitle: asString(
        pick(rd, "rewardTitle", "reward_title"),
        "Band-Gutschein"
      ),
      rewardEmoji: asString(pick(rd, "rewardEmoji", "reward_emoji"), "🎟️"),
      xpCost: asNumber(pick(rd, "xpCost", "xp_cost"), 50),
      redeemedBy: resolveUserId(pick(rd, "redeemedBy", "redeemed_by")),
      status: pick(rd, "status") === "fulfilled" ? "fulfilled" : "pending",
      note: asString(pick(rd, "note"), ""),
      fulfilledBy:
        typeof rawFulfilledBy === "string"
          ? resolveUserId(rawFulfilledBy)
          : undefined,
      fulfilledAt:
        typeof pick(rd, "fulfilledAt", "fulfilled_at") === "string"
          ? asString(pick(rd, "fulfilledAt", "fulfilled_at"))
          : undefined,
      createdAt: asString(pick(rd, "createdAt", "created_at"), nowIso),
    };
  });

  if (droppedOrphans > 0) {
    warnings.push(
      `${droppedOrphans} verwaiste Datensätze ohne gültigen Song-/Abschnittsbezug wurden sicher bereinigt.`
    );
  }

  return {
    state: {
      settings,
      profiles,
      songs,
      sections,
      versions,
      comments,
      media,
      audioMarkers,
      quests,
      kudos,
      activities,
      bandRewards,
      rewardRedemptions,
    },
    migrationsApplied,
    warnings,
  };
}
