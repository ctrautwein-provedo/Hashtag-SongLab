export type UserRole = "admin" | "member";

export type SongStatus =
  | "spark"
  | "in_progress"
  | "rehearsal_ready"
  | "live_ready";

export type SectionType =
  | "intro"
  | "verse"
  | "pre_chorus"
  | "chorus"
  | "bridge"
  | "outro"
  | "instrumental";

export type MediaFileType = "audio" | "pdf" | "text" | "musicxml";

export type KudoKind =
  | "fire_line"
  | "fat_groove"
  | "goosebumps"
  | "danceable"
  | "earworm"
  | "brass_power";

export type AppAccentThemeId =
  | "studio_amber"
  | "neon_concert"
  | "retro_cassette"
  | "summer_stoetteritz"
  | "midnight_studio";

export type AvatarFrameId =
  | "none"
  | "gold_ring"
  | "vinyl_glow"
  | "neon_pulse"
  | "rainbow_jam";

export type EpCoverStyleId =
  | "vinyl_amber"
  | "neon_stage"
  | "sunset_stoetteritz"
  | "midnight_acoustic";

export interface FlairState {
  xpSpent: number;
  unlockedThemes: AppAccentThemeId[];
  activeTheme: AppAccentThemeId;
  unlockedTitles: string[];
  activeTitle: string | null;
  unlockedFrames: AvatarFrameId[];
  activeFrame: AvatarFrameId;
  unlockedKudos: KudoKind[];
}

export interface BandReward {
  id: string;
  title: string;
  description: string;
  emoji: string;
  xpCost: number;
  active: boolean;
  createdAt: string;
}

export interface RewardRedemption {
  id: string;
  rewardId: string | null;
  rewardTitle: string;
  rewardEmoji: string;
  xpCost: number;
  redeemedBy: string;
  status: "pending" | "fulfilled";
  note: string;
  fulfilledBy?: string;
  fulfilledAt?: string;
  createdAt: string;
}

export type BadgeId =
  | "spark_starter"
  | "bridge_builder"
  | "voice_memo_hero"
  | "team_player"
  | "wordsmith"
  | "polish_pro"
  | "sheet_wizard";

export type FarmItemId =
  | "chicken"
  | "sheep"
  | "pig"
  | "cow"
  | "horse"
  | "fox"
  | "alpaca"
  | "owl"
  | "flamingo"
  | "lion"
  | "unicorn"
  | "flowers"
  | "hay"
  | "tree"
  | "pond";

export interface FarmTileItem {
  itemId: FarmItemId;
  placedAt: string;
}

export interface FarmState {
  xpSpent: number;
  barnLevel: 1 | 2 | 3;
  hasStage: boolean;
  tiles: Record<string, FarmTileItem>; // Schlüssel: "row-col", z. B. "2-3"
}

export type OnboardingStatus = "not_started" | "paused" | "completed";

export interface OnboardingState {
  status: OnboardingStatus;
  currentStep: number; // 0-basierter Index (0..5)
}

export interface BandProfile {
  id: string;
  displayName: string;
  email: string;
  role: UserRole;
  instruments: string[];
  avatarColor: string;
  xp: number;
  badges: BadgeId[];
  emailNotifications: boolean;
  farmState?: FarmState;
  flairState?: FlairState;
  onboardingState?: OnboardingState;
  createdAt: string;
}

export interface Song {
  id: string;
  title: string;
  idea: string;
  status: SongStatus;
  genres: string[];
  vibes: string[];
  musicalKey: string;
  bpm: number | null;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SongSection {
  id: string;
  songId: string;
  sectionType: SectionType;
  label: string;
  content: string;
  position: number;
  updatedBy: string;
  updatedAt: string;
}

export interface SectionVersion {
  id: string;
  sectionId: string;
  songId: string;
  versionNumber: number;
  content: string;
  changeNote: string;
  createdBy: string;
  createdAt: string;
}

export interface SectionComment {
  id: string;
  songId: string;
  sectionId: string | null;
  authorId: string;
  body: string;
  isSuggestion: boolean;
  suggestedContent?: string;
  accepted: boolean;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  songId: string;
  sectionId: string | null;
  title: string;
  fileType: MediaFileType;
  mimeType: string;
  url: string;
  textContent?: string;
  instruments: string[];
  uploadedBy: string;
  createdAt: string;
}

export interface AudioMarker {
  id: string;
  mediaId: string;
  songId: string;
  timestampSeconds: number;
  comment: string;
  authorId: string;
  createdAt: string;
}

export interface SongQuest {
  id: string;
  songId: string;
  title: string;
  description: string;
  xpReward: number;
  instrumentTag?: string;
  status: "open" | "completed";
  createdBy: string;
  completedBy?: string;
  completedAt?: string;
  createdAt: string;
}

export interface Kudo {
  id: string;
  songId: string;
  targetType: "song" | "section" | "media" | "comment";
  targetId: string;
  kind: KudoKind;
  fromUserId: string;
  toUserId: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  songId?: string;
  actorId: string;
  actionType: string;
  summary: string;
  xpAwarded: number;
  createdAt: string;
}

export interface BandSettings {
  bandName: string;
  inviteCode: string;
  epTitle?: string;
  epCoverStyle?: EpCoverStyleId;
}

export interface SongLabState {
  settings: BandSettings;
  profiles: BandProfile[];
  songs: Song[];
  sections: SongSection[];
  versions: SectionVersion[];
  comments: SectionComment[];
  media: MediaAsset[];
  audioMarkers: AudioMarker[];
  quests: SongQuest[];
  kudos: Kudo[];
  activities: ActivityItem[];
  bandRewards: BandReward[];
  rewardRedemptions: RewardRedemption[];
}
