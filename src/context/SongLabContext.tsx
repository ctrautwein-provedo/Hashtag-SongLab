"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createInitialDemoState } from "@/lib/demo-data";
import {
  applyXpDeductions,
  BADGES,
  calculateKudoRemovalXp,
  calculateMediaDeletionXp,
  calculateSectionDeletionXp,
  calculateSongDeletionXp,
  sumXpDeductions,
  XP_REWARDS,
} from "@/lib/gamification";
import { getNewlyUnlockedBandAnimals, normalizeFarmState } from "@/lib/farm";
import {
  createRewardRedemption,
  DEFAULT_BAND_REWARDS,
  normalizeFlairState,
} from "@/lib/rewards";
import {
  createInitialOnboardingState,
  normalizeOnboardingState,
  restartOnboarding,
  shouldAutoStartOnboarding,
} from "@/lib/onboarding";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { createBackupZip } from "@/lib/backup/archive";
import { saveBackupWithRotation } from "@/lib/backup/storage";
import type { RestorePreview } from "@/lib/backup/types";
import type {
  ActivityItem,
  AudioMarker,
  BadgeId,
  BandProfile,
  BandReward,
  EpCoverStyleId,
  FarmState,
  FlairState,
  KudoKind,
  MediaAsset,
  MediaFileType,
  OnboardingState,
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

const STORAGE_KEY = "hashtag-songlab-state-v1";
const USER_STORAGE_KEY = "hashtag-songlab-current-user-v1";

export interface ToastNotice {
  id: string;
  title: string;
  description?: string;
}

interface SongLabContextValue {
  state: SongLabState;
  currentUser: BandProfile | null;
  isDemoMode: boolean;
  isLoading: boolean;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, description?: string) => void;

  // Auth & Profile
  loginDemoUser: (userId: string) => void;
  loginWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  registerMember: (input: {
    displayName: string;
    email: string;
    password: string;
    inviteCode: string;
    instruments: string[];
  }) => Promise<{ error?: string; info?: string }>;
  logout: () => Promise<void>;
  updateProfile: (
    userId: string,
    patch: Partial<Pick<BandProfile, "displayName" | "instruments" | "emailNotifications" | "role">>
  ) => Promise<void>;
  updateFarmState: (nextFarm: FarmState) => Promise<void>;
  updateFlairState: (nextFlair: FlairState) => Promise<void>;
  updateOnboardingState: (next: OnboardingState) => Promise<void>;
  redeemReward: (rewardId: string, note?: string) => Promise<void>;
  fulfillRedemption: (redemptionId: string) => Promise<void>;
  createBandReward: (input: {
    title: string;
    description: string;
    emoji: string;
    xpCost: number;
  }) => Promise<void>;
  deleteBandReward: (rewardId: string) => Promise<void>;
  updateEpSettings: (
    epTitle: string,
    epCoverStyle: EpCoverStyleId
  ) => Promise<void>;
  helpWizardOpen: boolean;
  openHelpWizard: (restart?: boolean) => Promise<void>;
  closeHelpWizard: () => void;
  deleteMember: (userId: string) => Promise<void>;
  updateInviteCode: (newCode: string) => Promise<void>;

  // Songs
  createSong: (input: {
    title: string;
    idea: string;
    genres: string[];
    vibes: string[];
    musicalKey: string;
    bpm: number | null;
    notes: string;
  }) => Promise<Song>;
  updateSong: (
    songId: string,
    patch: Partial<Pick<Song, "title" | "idea" | "status" | "genres" | "vibes" | "musicalKey" | "bpm" | "notes">>
  ) => Promise<void>;
  deleteSong: (songId: string) => Promise<void>;

  // Sections & Versioning
  addSection: (
    songId: string,
    sectionType: SectionType,
    label: string,
    content?: string
  ) => Promise<void>;
  updateSectionContent: (
    sectionId: string,
    content: string,
    changeNote: string,
    label?: string
  ) => Promise<void>;
  moveSection: (sectionId: string, direction: "up" | "down") => Promise<void>;
  deleteSection: (sectionId: string) => Promise<void>;
  restoreSectionVersion: (version: SectionVersion) => Promise<void>;

  // Comments & Suggestions
  addComment: (input: {
    songId: string;
    sectionId: string | null;
    body: string;
    isSuggestion?: boolean;
    suggestedContent?: string;
  }) => Promise<void>;
  acceptSuggestion: (commentId: string) => Promise<void>;

  // Media & Audio Markers
  addMediaAsset: (input: {
    songId: string;
    sectionId: string | null;
    title: string;
    fileType: MediaFileType;
    mimeType: string;
    file?: File | Blob;
    textContent?: string;
    instruments: string[];
  }) => Promise<void>;
  deleteMediaAsset: (mediaId: string) => Promise<void>;
  addAudioMarker: (
    mediaId: string,
    songId: string,
    timestampSeconds: number,
    comment: string
  ) => Promise<void>;

  // Quests & Kudos
  createQuest: (input: {
    songId: string;
    title: string;
    description: string;
    xpReward: number;
    instrumentTag?: string;
  }) => Promise<void>;
  completeQuest: (questId: string) => Promise<void>;
  toggleKudo: (input: {
    songId: string;
    targetType: "song" | "section" | "media" | "comment";
    targetId: string;
    kind: KudoKind;
    toUserId: string;
  }) => Promise<void>;

  // Helpers
  getProfileById: (id: string) => BandProfile | undefined;
  resetDemoData: () => void;
  restoreFromBackup: (
    preview: RestorePreview,
    createPreRestoreBackup?: boolean
  ) => Promise<void>;
}

const SongLabContext = createContext<SongLabContextValue | null>(null);

function makeId(_prefix?: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function SongLabProvider({ children }: { children: React.ReactNode }) {
  const isDemoMode = !isSupabaseConfigured();
  const [state, setState] = useState<SongLabState>(() => createInitialDemoState());
  const [currentUserId, setCurrentUserId] = useState<string | null>("user-admin");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [helpWizardOpen, setHelpWizardOpen] = useState<boolean>(false);

  const pushToast = useCallback((title: string, description?: string) => {
    const id = makeId("toast");
    setToasts((prev) => [...prev, { id, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Initial load (Demo LocalStorage oder Supabase)
  useEffect(() => {
    if (isDemoMode) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<SongLabState>;
          const defaults = createInitialDemoState();
          setState({
            ...defaults,
            ...parsed,
            settings: {
              ...defaults.settings,
              ...(parsed.settings ?? {}),
            },
            bandRewards:
              Array.isArray(parsed.bandRewards) && parsed.bandRewards.length > 0
                ? parsed.bandRewards
                : defaults.bandRewards,
            rewardRedemptions: Array.isArray(parsed.rewardRedemptions)
              ? parsed.rewardRedemptions
              : [],
          });
        }
        const savedUser = localStorage.getItem(USER_STORAGE_KEY);
        if (savedUser === "__logged_out__") {
          setCurrentUserId(null);
        } else if (savedUser) {
          setCurrentUserId(savedUser);
        }
      } catch {
        // Fallback auf Initialdaten
      }
      setIsLoading(false);
      return;
    }

    // Supabase-Modus: Session & Daten laden
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    const loadSupabaseData = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const authUser = sessionData.session?.user ?? null;
        setCurrentUserId(authUser?.id ?? null);

        if (!authUser) {
          setIsLoading(false);
          return;
        }

        // Fallback: Falls ein bereits eingeloggter User noch keinen Eintrag in profiles hat
        // (z. B. nach E-Mail-Bestätigung ohne Trigger), jetzt automatisch anlegen
        const { data: ownProfile } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", authUser.id)
          .maybeSingle();

        if (!ownProfile) {
          const meta = (authUser.user_metadata ?? {}) as {
            display_name?: string;
            instruments?: string[];
          };
          const fallbackName =
            meta.display_name?.trim() ||
            (authUser.email ? authUser.email.split("@")[0] : "Bandmitglied");
          await supabase.from("profiles").upsert(
            {
              id: authUser.id,
              display_name: fallbackName,
              email: authUser.email ?? "",
              role: "member",
              instruments: Array.isArray(meta.instruments) ? meta.instruments : [],
              xp: 20,
            },
            { onConflict: "id" }
          );
        }

        const [
          settingsRes,
          profilesRes,
          songsRes,
          sectionsRes,
          versionsRes,
          commentsRes,
          mediaRes,
          markersRes,
          questsRes,
          kudosRes,
          activitiesRes,
          rewardsRes,
          redemptionsRes,
        ] = await Promise.all([
          supabase.from("band_settings").select("*").single(),
          supabase.from("profiles").select("*").order("created_at"),
          supabase.from("songs").select("*").order("updated_at", { ascending: false }),
          supabase.from("song_sections").select("*").order("position"),
          supabase.from("section_versions").select("*").order("version_number", { ascending: false }),
          supabase.from("section_comments").select("*").order("created_at"),
          supabase.from("media_assets").select("*").order("created_at", { ascending: false }),
          supabase.from("audio_markers").select("*").order("timestamp_seconds"),
          supabase.from("song_quests").select("*").order("created_at", { ascending: false }),
          supabase.from("kudos").select("*"),
          supabase.from("activities").select("*").order("created_at", { ascending: false }).limit(50),
          supabase.from("band_rewards").select("*").order("xp_cost"),
          supabase.from("reward_redemptions").select("*").order("created_at", { ascending: false }),
        ]);

        setState({
          settings: settingsRes.data
            ? {
                bandName: settingsRes.data.band_name,
                inviteCode: settingsRes.data.invite_code,
                epTitle: settingsRes.data.ep_title ?? "Stötteritz Sessions",
                epCoverStyle: settingsRes.data.ep_cover_style ?? "vinyl_amber",
              }
            : {
                bandName: "#Hashtag",
                inviteCode: "HASHTAG-LEIPZIG",
                epTitle: "Stötteritz Sessions",
                epCoverStyle: "vinyl_amber",
              },
          profiles: (profilesRes.data ?? []).map((p) => ({
            id: p.id,
            displayName: p.display_name,
            email: p.email,
            role: p.role,
            instruments: p.instruments ?? [],
            avatarColor: p.avatar_color ?? "#f59e0b",
            xp: p.xp ?? 0,
            badges: p.badges ?? [],
            emailNotifications: p.email_notifications ?? true,
            farmState: normalizeFarmState(p.farm_state),
            flairState: normalizeFlairState(p.flair_state),
            onboardingState: normalizeOnboardingState(p.onboarding_state),
            createdAt: p.created_at,
          })),
          songs: (songsRes.data ?? []).map((s) => ({
            id: s.id,
            title: s.title,
            idea: s.idea ?? "",
            status: s.status as SongStatus,
            genres: s.genres ?? [],
            vibes: s.vibes ?? [],
            musicalKey: s.musical_key ?? "",
            bpm: s.bpm,
            notes: s.notes ?? "",
            createdBy: s.created_by,
            createdAt: s.created_at,
            updatedAt: s.updated_at,
          })),
          sections: (sectionsRes.data ?? []).map((s) => ({
            id: s.id,
            songId: s.song_id,
            sectionType: s.section_type as SectionType,
            label: s.label,
            content: s.content ?? "",
            position: s.position,
            updatedBy: s.updated_by,
            updatedAt: s.updated_at,
          })),
          versions: (versionsRes.data ?? []).map((v) => ({
            id: v.id,
            sectionId: v.section_id,
            songId: v.song_id,
            versionNumber: v.version_number,
            content: v.content,
            changeNote: v.change_note ?? "",
            createdBy: v.created_by,
            createdAt: v.created_at,
          })),
          comments: (commentsRes.data ?? []).map((c) => ({
            id: c.id,
            songId: c.song_id,
            sectionId: c.section_id,
            authorId: c.author_id,
            body: c.body,
            isSuggestion: c.is_suggestion,
            suggestedContent: c.suggested_content ?? undefined,
            accepted: c.accepted,
            createdAt: c.created_at,
          })),
          media: (mediaRes.data ?? []).map((m) => ({
            id: m.id,
            songId: m.song_id,
            sectionId: m.section_id,
            title: m.title,
            fileType: m.file_type as MediaFileType,
            mimeType: m.mime_type,
            url: m.public_url,
            textContent: m.text_content ?? undefined,
            instruments: m.instruments ?? [],
            uploadedBy: m.uploaded_by,
            createdAt: m.created_at,
          })),
          audioMarkers: (markersRes.data ?? []).map((a) => ({
            id: a.id,
            mediaId: a.media_id,
            songId: a.song_id,
            timestampSeconds: a.timestamp_seconds,
            comment: a.comment,
            authorId: a.author_id,
            createdAt: a.created_at,
          })),
          quests: (questsRes.data ?? []).map((q) => ({
            id: q.id,
            songId: q.song_id,
            title: q.title,
            description: q.description ?? "",
            xpReward: q.xp_reward,
            instrumentTag: q.instrument_tag ?? undefined,
            status: q.status,
            createdBy: q.created_by,
            completedBy: q.completed_by ?? undefined,
            completedAt: q.completed_at ?? undefined,
            createdAt: q.created_at,
          })),
          kudos: (kudosRes.data ?? []).map((k) => ({
            id: k.id,
            songId: k.song_id,
            targetType: k.target_type,
            targetId: k.target_id,
            kind: k.kind,
            fromUserId: k.from_user_id,
            toUserId: k.to_user_id,
            createdAt: k.created_at,
          })),
          activities: (activitiesRes.data ?? []).map((a) => ({
            id: a.id,
            songId: a.song_id ?? undefined,
            actorId: a.actor_id,
            actionType: a.action_type,
            summary: a.summary,
            xpAwarded: a.xp_awarded,
            createdAt: a.created_at,
          })),
          bandRewards:
            rewardsRes.data && rewardsRes.data.length > 0
              ? rewardsRes.data.map((r) => ({
                  id: r.id,
                  title: r.title,
                  description: r.description ?? "",
                  emoji: r.emoji ?? "🎟️",
                  xpCost: r.xp_cost ?? 50,
                  active: r.active ?? true,
                  createdAt: r.created_at,
                }))
              : DEFAULT_BAND_REWARDS.map((r) => ({ ...r })),
          rewardRedemptions: (redemptionsRes.data ?? []).map((rd) => ({
            id: rd.id,
            rewardId: rd.reward_id ?? null,
            rewardTitle: rd.reward_title,
            rewardEmoji: rd.reward_emoji ?? "🎟️",
            xpCost: rd.xp_cost ?? 0,
            redeemedBy: rd.redeemed_by,
            status: rd.status === "fulfilled" ? "fulfilled" : "pending",
            note: rd.note ?? "",
            fulfilledBy: rd.fulfilled_by ?? undefined,
            fulfilledAt: rd.fulfilled_at ?? undefined,
            createdAt: rd.created_at,
          })),
        });
      } catch (err) {
        console.error("Supabase load error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadSupabaseData();
  }, [isDemoMode]);

  // Demo-State persistent speichern
  useEffect(() => {
    if (!isDemoMode || isLoading) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorieren falls Storage-Limit erreicht
    }
  }, [state, isDemoMode, isLoading]);

  const currentUser = useMemo(
    () => state.profiles.find((p) => p.id === currentUserId) ?? null,
    [state.profiles, currentUserId]
  );

  const getProfileById = useCallback(
    (id: string) => state.profiles.find((p) => p.id === id),
    [state.profiles]
  );

  const triggerEmailNotification = useCallback(
    async (songId: string | undefined, headline: string, message: string) => {
      if (!currentUser) return;
      const recipients = state.profiles
        .filter((p) => p.id !== currentUser.id && p.emailNotifications)
        .map((p) => ({ email: p.email, displayName: p.displayName }));
      if (!recipients.length) return;
      try {
        await fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipients,
            subject: `#Hashtag SongLab: ${headline}`,
            headline,
            message,
            songId,
            actorName: currentUser.displayName,
          }),
        });
      } catch {
        // E-Mail ist optional, blockiert nie den Workflow
      }
    },
    [currentUser, state.profiles]
  );

  // Gamification-Helfer: XP + Badges + Aktivität vergeben
  const rewardUser = useCallback(
    (
      prev: SongLabState,
      actorId: string,
      xpDelta: number,
      badgeCandidates: BadgeId[],
      activity?: Omit<ActivityItem, "id" | "createdAt">
    ): SongLabState => {
      const unlocked: BadgeId[] = [];
      let updatedXp: number | null = null;
      let updatedBadges: BadgeId[] | null = null;
      const prevBandXp = prev.profiles.reduce((sum, p) => sum + p.xp, 0);

      const nextProfiles = prev.profiles.map((p) => {
        if (p.id !== actorId) return p;
        const newBadges = [...p.badges];
        for (const b of badgeCandidates) {
          if (!newBadges.includes(b)) {
            newBadges.push(b);
            unlocked.push(b);
          }
        }
        updatedXp = Math.max(0, p.xp + xpDelta);
        updatedBadges = newBadges;
        return {
          ...p,
          xp: updatedXp,
          badges: newBadges,
        };
      });

      if (xpDelta > 0) {
        const nextBandXp = nextProfiles.reduce((sum, p) => sum + p.xp, 0);
        const unlockedAnimals = getNewlyUnlockedBandAnimals(
          prevBandXp,
          nextBandXp
        );
        for (const animal of unlockedAnimals) {
          pushToast(
            `🎉 Band-Meilenstein erreicht!`,
            `Neues Farm-Tier für alle freigeschaltet: ${animal.emoji} ${animal.name}`
          );
        }
      }

      if (unlocked.length > 0 && actorId === currentUserId) {
        for (const b of unlocked) {
          const def = BADGES[b];
          pushToast(
            `${def.emoji} Neues Abzeichen: ${def.name}!`,
            `${def.description} (+${xpDelta} XP)`
          );
        }
      }

      const newActivity: ActivityItem | null = activity
        ? {
            ...activity,
            id: makeId("act"),
            createdAt: new Date().toISOString(),
          }
        : null;

      const nextActivities = newActivity
        ? [newActivity, ...prev.activities].slice(0, 60)
        : prev.activities;

      return {
        ...prev,
        profiles: nextProfiles,
        activities: nextActivities,
      };
    },
    [currentUserId, pushToast]
  );

  const syncProfileRewards = useCallback(
    async (
      actorId: string,
      xpDelta: number,
      badgeCandidates: BadgeId[],
      activity?: Omit<ActivityItem, "id" | "createdAt">
    ) => {
      if (isDemoMode) return;
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      const profile = state.profiles.find((p) => p.id === actorId);
      if (profile) {
        const nextBadges = Array.from(
          new Set([...profile.badges, ...badgeCandidates])
        );
        await supabase
          .from("profiles")
          .update({ xp: Math.max(0, profile.xp + xpDelta), badges: nextBadges })
          .eq("id", actorId);
      }
      if (activity) {
        await supabase.from("activities").insert({
          id: makeId(),
          song_id: activity.songId ?? null,
          actor_id: activity.actorId,
          action_type: activity.actionType,
          summary: activity.summary,
          xp_awarded: activity.xpAwarded,
        });
      }
    },
    [isDemoMode, state.profiles]
  );

  const persistXpDeductions = useCallback(
    async (
      profilesSnapshot: BandProfile[],
      deductions: Record<string, number>
    ) => {
      if (isDemoMode) return;
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;
      for (const [userId, delta] of Object.entries(deductions)) {
        if (delta <= 0) continue;
        const profile = profilesSnapshot.find((p) => p.id === userId);
        if (!profile) continue;
        const nextXp = Math.max(0, profile.xp - delta);
        await supabase.from("profiles").update({ xp: nextXp }).eq("id", userId);
      }
    },
    [isDemoMode]
  );

  const loginDemoUser = useCallback((userId: string) => {
    setCurrentUserId(userId);
    localStorage.setItem(USER_STORAGE_KEY, userId);
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      if (isDemoMode) {
        const found = state.profiles.find(
          (p) => p.email.toLowerCase() === email.trim().toLowerCase()
        );
        if (!found) {
          return {
            error:
              "Im Demo-Modus kannst du direkt ein Bandmitglied anklicken oder dich mit dem Einladungscode neu registrieren.",
          };
        }
        loginDemoUser(found.id);
        return {};
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase nicht konfiguriert." };
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) return { error: error.message };
      setCurrentUserId(data.user.id);
      window.location.reload();
      return {};
    },
    [isDemoMode, state.profiles, loginDemoUser]
  );

  const registerMember = useCallback(
    async (input: {
      displayName: string;
      email: string;
      password: string;
      inviteCode: string;
      instruments: string[];
    }): Promise<{ error?: string; info?: string }> => {
      if (isDemoMode) {
        if (
          input.inviteCode.trim().toUpperCase() !==
          state.settings.inviteCode.trim().toUpperCase()
        ) {
          return {
            error: `Ungültiger Einladungscode (Tipp im Demo-Modus: ${state.settings.inviteCode})`,
          };
        }
        const colors = ["#f59e0b", "#ec4899", "#06b6d4", "#10b981", "#8b5cf6", "#ef4444"];
        const newProfile: BandProfile = {
          id: makeId("user"),
          displayName: input.displayName.trim(),
          email: input.email.trim(),
          role: "member",
          instruments: input.instruments,
          avatarColor: colors[state.profiles.length % colors.length],
          xp: 20,
          badges: [],
          emailNotifications: true,
          onboardingState: createInitialOnboardingState(),
          createdAt: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          profiles: [...prev.profiles, newProfile],
          activities: [
            {
              id: makeId("act"),
              actorId: newProfile.id,
              actionType: "joined",
              summary: "ist dem #Hashtag SongLab beigetreten!",
              xpAwarded: 20,
              createdAt: new Date().toISOString(),
            },
            ...prev.activities,
          ],
        }));
        loginDemoUser(newProfile.id);
        pushToast("Willkommen bei #Hashtag SongLab! 🎸", "+20 Start-XP gutgeschrieben");
        return {};
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { error: "Supabase nicht konfiguriert." };
      const { data: codeValid, error: rpcError } = await supabase.rpc(
        "verify_invite_code",
        {
          code_input: input.inviteCode,
        }
      );
      if (rpcError) {
        return {
          error: `Einladungscode konnte nicht geprüft werden: ${rpcError.message}`,
        };
      }
      if (!codeValid) {
        return { error: "Der Band-Einladungscode stimmt nicht." };
      }

      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: {
            display_name: input.displayName.trim(),
            instruments: input.instruments,
          },
        },
      });
      if (error || !data.user) {
        return { error: error?.message ?? "Registrierung fehlgeschlagen." };
      }

      // Falls eine aktive Session vorliegt (E-Mail-Bestätigung in Supabase deaktiviert),
      // Profil direkt per upsert absichern; sonst übernimmt der DB-Trigger (003_profile_signup_trigger.sql)
      if (data.session) {
        const { error: profileError } = await supabase.from("profiles").upsert(
          {
            id: data.user.id,
            display_name: input.displayName.trim(),
            email: input.email.trim(),
            role: "member",
            instruments: input.instruments,
            xp: 20,
          },
          { onConflict: "id" }
        );
        if (profileError) {
          return {
            error: `Benutzer erstellt, aber Profil konnte nicht gespeichert werden: ${profileError.message}`,
          };
        }

        setCurrentUserId(data.user.id);
        window.location.reload();
        return {};
      }

      return {
        info: "Registrierung erfolgreich! Bitte bestätige zuerst deine E-Mail-Adresse über den Link in deinem Postfach und melde dich danach an.",
      };
    },
    [isDemoMode, state.settings.inviteCode, state.profiles.length, loginDemoUser, pushToast]
  );

  const logout = useCallback(async () => {
    if (!isDemoMode) {
      const supabase = getSupabaseBrowserClient();
      await supabase?.auth.signOut();
    } else {
      localStorage.setItem(USER_STORAGE_KEY, "__logged_out__");
    }
    setCurrentUserId(null);
  }, [isDemoMode]);

  const updateProfile = useCallback(
    async (
      userId: string,
      patch: Partial<
        Pick<BandProfile, "displayName" | "instruments" | "emailNotifications" | "role">
      >
    ) => {
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === userId ? { ...p, ...patch } : p
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("profiles")
          .update({
            ...(patch.displayName !== undefined ? { display_name: patch.displayName } : {}),
            ...(patch.instruments !== undefined ? { instruments: patch.instruments } : {}),
            ...(patch.emailNotifications !== undefined
              ? { email_notifications: patch.emailNotifications }
              : {}),
            ...(patch.role !== undefined ? { role: patch.role } : {}),
          })
          .eq("id", userId);
      }
      pushToast("Profil gespeichert");
    },
    [isDemoMode, pushToast]
  );

  const updateFarmState = useCallback(
    async (nextFarm: FarmState) => {
      if (!currentUser) return;
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === currentUser.id ? { ...p, farmState: nextFarm } : p
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("profiles")
          .update({ farm_state: nextFarm })
          .eq("id", currentUser.id);
      }
    },
    [currentUser, isDemoMode]
  );

  const updateFlairState = useCallback(
    async (nextFlair: FlairState) => {
      if (!currentUser) return;
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === currentUser.id ? { ...p, flairState: nextFlair } : p
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("profiles")
          .update({ flair_state: nextFlair })
          .eq("id", currentUser.id);
      }
    },
    [currentUser, isDemoMode]
  );

  const redeemReward = useCallback(
    async (rewardId: string, note = "") => {
      if (!currentUser) return;
      const reward = state.bandRewards.find((r) => r.id === rewardId);
      if (!reward) return;

      const res = createRewardRedemption(currentUser, reward, note, makeId());
      if (!res.ok || !res.nextFlair || !res.redemption) {
        pushToast("Einlösung nicht möglich", res.error);
        return;
      }

      const { nextFlair, redemption } = res;
      const newActivity: ActivityItem = {
        id: makeId(),
        actorId: currentUser.id,
        actionType: "reward_redeemed",
        summary: `hat den Gutschein „${reward.emoji} ${reward.title}“ eingelöst!`,
        xpAwarded: 0,
        createdAt: redemption.createdAt,
      };

      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === currentUser.id ? { ...p, flairState: nextFlair } : p
        ),
        rewardRedemptions: [redemption, ...prev.rewardRedemptions],
        activities: [newActivity, ...prev.activities].slice(0, 60),
      }));

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("profiles")
          .update({ flair_state: nextFlair })
          .eq("id", currentUser.id);
        await supabase?.from("reward_redemptions").insert({
          id: redemption.id,
          reward_id: redemption.rewardId,
          reward_title: redemption.rewardTitle,
          reward_emoji: redemption.rewardEmoji,
          xp_cost: redemption.xpCost,
          redeemed_by: redemption.redeemedBy,
          status: redemption.status,
          note: redemption.note,
          created_at: redemption.createdAt,
        });
        await supabase?.from("activities").insert({
          id: newActivity.id,
          song_id: null,
          actor_id: newActivity.actorId,
          action_type: newActivity.actionType,
          summary: newActivity.summary,
          xp_awarded: 0,
        });
      }

      pushToast(
        `${reward.emoji} Gutschein eingelöst!`,
        `„${reward.title}“ wartet auf die nächste Probe (-${reward.xpCost} freie XP).`
      );
    },
    [currentUser, state.bandRewards, isDemoMode, pushToast]
  );

  const fulfillRedemption = useCallback(
    async (redemptionId: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        rewardRedemptions: prev.rewardRedemptions.map((r) =>
          r.id === redemptionId
            ? {
                ...r,
                status: "fulfilled",
                fulfilledBy: currentUser.id,
                fulfilledAt: now,
              }
            : r
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("reward_redemptions")
          .update({
            status: "fulfilled",
            fulfilled_by: currentUser.id,
            fulfilled_at: now,
          })
          .eq("id", redemptionId);
      }
      pushToast("Gutschein als eingelöst abgehakt ✅");
    },
    [currentUser, isDemoMode, pushToast]
  );

  const createBandReward = useCallback(
    async (input: {
      title: string;
      description: string;
      emoji: string;
      xpCost: number;
    }) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const reward: BandReward = {
        id: makeId(),
        title: input.title.trim(),
        description: input.description.trim(),
        emoji: input.emoji.trim() || "🎟️",
        xpCost: Math.max(5, Math.round(input.xpCost)),
        active: true,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        bandRewards: [...prev.bandRewards, reward],
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("band_rewards").insert({
          id: reward.id,
          title: reward.title,
          description: reward.description,
          emoji: reward.emoji,
          xp_cost: reward.xpCost,
          active: true,
        });
      }
      pushToast(`Neuer Gutschein „${reward.title}“ erstellt`);
    },
    [currentUser, isDemoMode, pushToast]
  );

  const deleteBandReward = useCallback(
    async (rewardId: string) => {
      if (!currentUser || currentUser.role !== "admin") return;
      setState((prev) => ({
        ...prev,
        bandRewards: prev.bandRewards.filter((r) => r.id !== rewardId),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("band_rewards").delete().eq("id", rewardId);
      }
      pushToast("Gutschein entfernt");
    },
    [currentUser, isDemoMode, pushToast]
  );

  const updateEpSettings = useCallback(
    async (epTitle: string, epCoverStyle: EpCoverStyleId) => {
      if (!currentUser || currentUser.role !== "admin") return;
      const cleanTitle = epTitle.trim() || "Stötteritz Sessions";
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          epTitle: cleanTitle,
          epCoverStyle,
        },
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("band_settings")
          .update({
            ep_title: cleanTitle,
            ep_cover_style: epCoverStyle,
            updated_at: new Date().toISOString(),
          })
          .eq("id", 1);
      }
      pushToast("Band-EP aktualisiert 📀");
    },
    [currentUser, isDemoMode, pushToast]
  );

  const updateOnboardingState = useCallback(
    async (next: OnboardingState) => {
      if (!currentUser) return;
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === currentUser.id ? { ...p, onboardingState: next } : p
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("profiles")
          .update({ onboarding_state: next })
          .eq("id", currentUser.id);
      }
    },
    [currentUser, isDemoMode]
  );

  const openHelpWizard = useCallback(
    async (restart = false) => {
      if (restart) {
        await updateOnboardingState(restartOnboarding());
      } else if (
        currentUser &&
        normalizeOnboardingState(currentUser.onboardingState).status ===
          "completed"
      ) {
        await updateOnboardingState(restartOnboarding());
      }
      setHelpWizardOpen(true);
    },
    [currentUser, updateOnboardingState]
  );

  const closeHelpWizard = useCallback(() => {
    setHelpWizardOpen(false);
  }, []);

  // Auto-Start des Hilfe-Wizards für neue Benutzer (status === "not_started")
  useEffect(() => {
    if (isLoading || !currentUser) return;
    const onboarding = normalizeOnboardingState(currentUser.onboardingState);
    if (shouldAutoStartOnboarding(onboarding)) {
      setHelpWizardOpen(true);
    }
  }, [isLoading, currentUser?.id]);

  const deleteMember = useCallback(
    async (userId: string) => {
      if (currentUser?.role !== "admin") return;
      if (userId === currentUser.id) {
        pushToast("Nicht möglich", "Du kannst deinen eigenen Account nicht löschen.");
        return;
      }
      const target = state.profiles.find((p) => p.id === userId);
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.filter((p) => p.id !== userId),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("profiles").delete().eq("id", userId);
      }
      pushToast(
        "Bandmitglied entfernt",
        target ? `${target.displayName} wurde aus der Bandliste gelöscht.` : undefined
      );
    },
    [currentUser, state.profiles, isDemoMode, pushToast]
  );

  const updateInviteCode = useCallback(
    async (newCode: string) => {
      const clean = newCode.trim().toUpperCase();
      if (!clean) return;
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, inviteCode: clean },
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("band_settings")
          .update({ invite_code: clean, updated_at: new Date().toISOString() })
          .eq("id", 1);
      }
      pushToast("Einladungscode aktualisiert", `Neuer Code: ${clean}`);
    },
    [isDemoMode, pushToast]
  );

  const createSong = useCallback(
    async (input: {
      title: string;
      idea: string;
      genres: string[];
      vibes: string[];
      musicalKey: string;
      bpm: number | null;
      notes: string;
    }): Promise<Song> => {
      const actorId = currentUser?.id ?? "user-admin";
      const now = new Date().toISOString();
      const newSong: Song = {
        id: makeId("song"),
        title: input.title.trim(),
        idea: input.idea.trim(),
        status: "spark",
        genres: input.genres,
        vibes: input.vibes,
        musicalKey: input.musicalKey.trim(),
        bpm: input.bpm,
        notes: input.notes.trim(),
        createdBy: actorId,
        createdAt: now,
        updatedAt: now,
      };

      setState((prev) => {
        const withSong = {
          ...prev,
          songs: [newSong, ...prev.songs],
        };
        return rewardUser(
          withSong,
          actorId,
          XP_REWARDS.createSong,
          ["spark_starter"],
          {
            songId: newSong.id,
            actorId,
            actionType: "song_created",
            summary: `hat eine neue Song-Idee gestartet: „${newSong.title}“`,
            xpAwarded: XP_REWARDS.createSong,
          }
        );
      });

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("songs").insert({
          id: newSong.id,
          title: newSong.title,
          idea: newSong.idea,
          status: newSong.status,
          genres: newSong.genres,
          vibes: newSong.vibes,
          musical_key: newSong.musicalKey,
          bpm: newSong.bpm,
          notes: newSong.notes,
          created_by: actorId,
        });
        await syncProfileRewards(actorId, XP_REWARDS.createSong, ["spark_starter"], {
          songId: newSong.id,
          actorId,
          actionType: "song_created",
          summary: `hat eine neue Song-Idee gestartet: „${newSong.title}“`,
          xpAwarded: XP_REWARDS.createSong,
        });
      }

      pushToast("Neuer Song-Funke gezündet! 💡", `+${XP_REWARDS.createSong} XP`);
      void triggerEmailNotification(
        newSong.id,
        `Neue Song-Idee: ${newSong.title}`,
        `hat eine neue Song-Idee gestartet: „${newSong.idea || newSong.title}“`
      );
      return newSong;
    },
    [currentUser, isDemoMode, pushToast, rewardUser, triggerEmailNotification]
  );

  const updateSong = useCallback(
    async (
      songId: string,
      patch: Partial<
        Pick<
          Song,
          "title" | "idea" | "status" | "genres" | "vibes" | "musicalKey" | "bpm" | "notes"
        >
      >
    ) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        songs: prev.songs.map((s) =>
          s.id === songId ? { ...s, ...patch, updatedAt: now } : s
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("songs")
          .update({
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.idea !== undefined ? { idea: patch.idea } : {}),
            ...(patch.status !== undefined ? { status: patch.status } : {}),
            ...(patch.genres !== undefined ? { genres: patch.genres } : {}),
            ...(patch.vibes !== undefined ? { vibes: patch.vibes } : {}),
            ...(patch.musicalKey !== undefined ? { musical_key: patch.musicalKey } : {}),
            ...(patch.bpm !== undefined ? { bpm: patch.bpm } : {}),
            ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
            updated_at: now,
          })
          .eq("id", songId);
      }
    },
    [isDemoMode]
  );

  const deleteSong = useCallback(
    async (songId: string) => {
      const deductions = calculateSongDeletionXp(state, songId);
      const totalDeducted = sumXpDeductions(deductions);
      const profilesSnapshot = state.profiles;

      setState((prev) => ({
        ...prev,
        profiles: applyXpDeductions(
          prev.profiles,
          calculateSongDeletionXp(prev, songId)
        ),
        songs: prev.songs.filter((s) => s.id !== songId),
        sections: prev.sections.filter((s) => s.songId !== songId),
        versions: prev.versions.filter((v) => v.songId !== songId),
        comments: prev.comments.filter((c) => c.songId !== songId),
        media: prev.media.filter((m) => m.songId !== songId),
        audioMarkers: prev.audioMarkers.filter((a) => a.songId !== songId),
        quests: prev.quests.filter((q) => q.songId !== songId),
        kudos: prev.kudos.filter((k) => k.songId !== songId),
        activities: prev.activities.filter((a) => a.songId !== songId),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("songs").delete().eq("id", songId);
        await persistXpDeductions(profilesSnapshot, deductions);
      }
      pushToast(
        "Song gelöscht",
        totalDeducted > 0 ? `-${totalDeducted} XP wieder abgezogen` : undefined
      );
    },
    [state, isDemoMode, persistXpDeductions, pushToast]
  );

  const addSection = useCallback(
    async (
      songId: string,
      sectionType: SectionType,
      label: string,
      content = ""
    ) => {
      const actorId = currentUser?.id ?? "user-admin";
      const now = new Date().toISOString();
      const song = state.songs.find((s) => s.id === songId);
      const existing = state.sections.filter((s) => s.songId === songId);
      const newSection: SongSection = {
        id: makeId("sec"),
        songId,
        sectionType,
        label: label.trim(),
        content,
        position: existing.length,
        updatedBy: actorId,
        updatedAt: now,
      };
      const initialVersion: SectionVersion = {
        id: makeId("ver"),
        sectionId: newSection.id,
        songId,
        versionNumber: 1,
        content,
        changeNote: "Baustein angelegt",
        createdBy: actorId,
        createdAt: now,
      };

      const badges: BadgeId[] = [];
      if (sectionType === "bridge") badges.push("bridge_builder");
      if (song && song.createdBy !== actorId) badges.push("team_player");

      setState((prev) => {
        const next: SongLabState = {
          ...prev,
          sections: [...prev.sections, newSection],
          versions: [initialVersion, ...prev.versions],
          songs: prev.songs.map((s) =>
            s.id === songId ? { ...s, updatedAt: now } : s
          ),
        };
        return rewardUser(next, actorId, XP_REWARDS.addSection, badges, {
          songId,
          actorId,
          actionType: "section_added",
          summary: `hat Baustein „${newSection.label}“ zu „${song?.title ?? "Song"}“ hinzugefügt`,
          xpAwarded: XP_REWARDS.addSection,
        });
      });

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("song_sections").insert({
          id: newSection.id,
          song_id: songId,
          section_type: sectionType,
          label: newSection.label,
          content,
          position: newSection.position,
          updated_by: actorId,
        });
        await supabase?.from("section_versions").insert({
          id: initialVersion.id,
          section_id: newSection.id,
          song_id: songId,
          version_number: 1,
          content,
          change_note: initialVersion.changeNote,
          created_by: actorId,
        });
        await syncProfileRewards(actorId, XP_REWARDS.addSection, badges, {
          songId,
          actorId,
          actionType: "section_added",
          summary: `hat Baustein „${newSection.label}“ zu „${song?.title ?? "Song"}“ hinzugefügt`,
          xpAwarded: XP_REWARDS.addSection,
        });
      }
      pushToast(`Baustein „${newSection.label}“ angelegt`, `+${XP_REWARDS.addSection} XP`);
    },
    [currentUser, state.songs, state.sections, isDemoMode, pushToast, rewardUser]
  );

  const updateSectionContent = useCallback(
    async (
      sectionId: string,
      content: string,
      changeNote: string,
      label?: string
    ) => {
      const actorId = currentUser?.id ?? "user-admin";
      const now = new Date().toISOString();
      const target = state.sections.find((s) => s.id === sectionId);
      if (!target) return;
      const song = state.songs.find((s) => s.id === target.songId);
      const secVersions = state.versions.filter((v) => v.sectionId === sectionId);
      const nextVersionNum =
        secVersions.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;

      const newVersion: SectionVersion = {
        id: makeId("ver"),
        sectionId,
        songId: target.songId,
        versionNumber: nextVersionNum,
        content,
        changeNote: changeNote.trim() || "Text aktualisiert",
        createdBy: actorId,
        createdAt: now,
      };

      const userVersionCount =
        state.versions.filter((v) => v.createdBy === actorId).length + 1;
      const badges: BadgeId[] = [];
      if (userVersionCount >= 3) badges.push("wordsmith");
      if (song && song.createdBy !== actorId) badges.push("team_player");
      if (target.sectionType === "bridge") badges.push("bridge_builder");

      setState((prev) => {
        const next: SongLabState = {
          ...prev,
          sections: prev.sections.map((s) =>
            s.id === sectionId
              ? {
                  ...s,
                  label: label?.trim() || s.label,
                  content,
                  updatedBy: actorId,
                  updatedAt: now,
                }
              : s
          ),
          versions: [newVersion, ...prev.versions],
          songs: prev.songs.map((s) =>
            s.id === target.songId ? { ...s, updatedAt: now } : s
          ),
        };
        return rewardUser(next, actorId, XP_REWARDS.editSection, badges, {
          songId: target.songId,
          actorId,
          actionType: "section_edited",
          summary: `hat „${label?.trim() || target.label}“ in „${song?.title ?? "Song"}“ bearbeitet (v${nextVersionNum})`,
          xpAwarded: XP_REWARDS.editSection,
        });
      });

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("song_sections")
          .update({
            label: label?.trim() || target.label,
            content,
            updated_by: actorId,
            updated_at: now,
          })
          .eq("id", sectionId);
        await supabase?.from("section_versions").insert({
          id: newVersion.id,
          section_id: sectionId,
          song_id: target.songId,
          version_number: nextVersionNum,
          content,
          change_note: newVersion.changeNote,
          created_by: actorId,
        });
      }

      pushToast(`Version v${nextVersionNum} gespeichert`, `+${XP_REWARDS.editSection} XP`);
      void triggerEmailNotification(
        target.songId,
        `Änderung an „${song?.title ?? "Song"}“`,
        `hat ${target.label} aktualisiert: „${newVersion.changeNote}“`
      );
    },
    [
      currentUser,
      state.sections,
      state.songs,
      state.versions,
      isDemoMode,
      pushToast,
      rewardUser,
      triggerEmailNotification,
    ]
  );

  const moveSection = useCallback(
    async (sectionId: string, direction: "up" | "down") => {
      setState((prev) => {
        const target = prev.sections.find((s) => s.id === sectionId);
        if (!target) return prev;
        const siblings = prev.sections
          .filter((s) => s.songId === target.songId)
          .sort((a, b) => a.position - b.position);
        const idx = siblings.findIndex((s) => s.id === sectionId);
        const swapIdx = direction === "up" ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= siblings.length) return prev;
        const reordered = [...siblings];
        const [moved] = reordered.splice(idx, 1);
        reordered.splice(swapIdx, 0, moved);
        const posMap = new Map(reordered.map((s, i) => [s.id, i]));
        return {
          ...prev,
          sections: prev.sections.map((s) =>
            posMap.has(s.id) ? { ...s, position: posMap.get(s.id)! } : s
          ),
        };
      });
    },
    []
  );

  const deleteSection = useCallback(
    async (sectionId: string) => {
      const deductions = calculateSectionDeletionXp(state, sectionId);
      const totalDeducted = sumXpDeductions(deductions);
      const profilesSnapshot = state.profiles;

      setState((prev) => ({
        ...prev,
        profiles: applyXpDeductions(
          prev.profiles,
          calculateSectionDeletionXp(prev, sectionId)
        ),
        sections: prev.sections.filter((s) => s.id !== sectionId),
        versions: prev.versions.filter((v) => v.sectionId !== sectionId),
        comments: prev.comments.filter((c) => c.sectionId !== sectionId),
        kudos: prev.kudos.filter(
          (k) => !(k.targetType === "section" && k.targetId === sectionId)
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("song_sections").delete().eq("id", sectionId);
        await supabase
          ?.from("kudos")
          .delete()
          .eq("target_type", "section")
          .eq("target_id", sectionId);
        await persistXpDeductions(profilesSnapshot, deductions);
      }
      pushToast(
        "Baustein entfernt",
        totalDeducted > 0 ? `-${totalDeducted} XP wieder abgezogen` : undefined
      );
    },
    [state, isDemoMode, persistXpDeductions, pushToast]
  );

  const restoreSectionVersion = useCallback(
    async (version: SectionVersion) => {
      await updateSectionContent(
        version.sectionId,
        version.content,
        `Wiederhergestellt aus v${version.versionNumber}`
      );
    },
    [updateSectionContent]
  );

  const addComment = useCallback(
    async (input: {
      songId: string;
      sectionId: string | null;
      body: string;
      isSuggestion?: boolean;
      suggestedContent?: string;
    }) => {
      const actorId = currentUser?.id ?? "user-admin";
      const now = new Date().toISOString();
      const song = state.songs.find((s) => s.id === input.songId);
      const comment: SectionComment = {
        id: makeId("com"),
        songId: input.songId,
        sectionId: input.sectionId,
        authorId: actorId,
        body: input.body.trim(),
        isSuggestion: Boolean(input.isSuggestion),
        suggestedContent: input.suggestedContent,
        accepted: false,
        createdAt: now,
      };

      const badges: BadgeId[] = ["polish_pro"];
      if (song && song.createdBy !== actorId) badges.push("team_player");

      setState((prev) => {
        const next: SongLabState = {
          ...prev,
          comments: [...prev.comments, comment],
        };
        return rewardUser(
          next,
          actorId,
          XP_REWARDS.addCommentOrSuggestion,
          badges,
          {
            songId: input.songId,
            actorId,
            actionType: input.isSuggestion ? "suggestion" : "comment",
            summary: input.isSuggestion
              ? `hat eine Text-Alternative für „${song?.title ?? "Song"}“ vorgeschlagen`
              : `hat einen Kommentar bei „${song?.title ?? "Song"}“ hinterlassen`,
            xpAwarded: XP_REWARDS.addCommentOrSuggestion,
          }
        );
      });

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("section_comments").insert({
          id: comment.id,
          song_id: comment.songId,
          section_id: comment.sectionId,
          author_id: actorId,
          body: comment.body,
          is_suggestion: comment.isSuggestion,
          suggested_content: comment.suggestedContent ?? null,
        });
      }

      pushToast(
        input.isSuggestion ? "Text-Alternative vorgeschlagen ✨" : "Kommentar gesendet",
        `+${XP_REWARDS.addCommentOrSuggestion} XP`
      );
      void triggerEmailNotification(
        input.songId,
        `Neues Feedback zu „${song?.title ?? "Song"}“`,
        comment.body
      );
    },
    [currentUser, state.songs, isDemoMode, pushToast, rewardUser, triggerEmailNotification]
  );

  const acceptSuggestion = useCallback(
    async (commentId: string) => {
      const target = state.comments.find((c) => c.id === commentId);
      if (!target || !target.sectionId || !target.suggestedContent) return;
      const author = getProfileById(target.authorId);
      await updateSectionContent(
        target.sectionId,
        target.suggestedContent,
        `Vorschlag von ${author?.displayName ?? "Bandmitglied"} übernommen`
      );
      setState((prev) => ({
        ...prev,
        comments: prev.comments.map((c) =>
          c.id === commentId ? { ...c, accepted: true } : c
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("section_comments")
          .update({ accepted: true })
          .eq("id", commentId);
      }
    },
    [state.comments, getProfileById, updateSectionContent, isDemoMode]
  );

  const addMediaAsset = useCallback(
    async (input: {
      songId: string;
      sectionId: string | null;
      title: string;
      fileType: MediaFileType;
      mimeType: string;
      file?: File | Blob;
      textContent?: string;
      instruments: string[];
    }) => {
      const actorId = currentUser?.id ?? "user-admin";
      const now = new Date().toISOString();
      const song = state.songs.find((s) => s.id === input.songId);
      let url = "";
      let textContent = input.textContent;

      if (input.file) {
        if (input.fileType === "text" || input.fileType === "musicxml") {
          textContent = await input.file.text();
        }
        if (isDemoMode) {
          url =
            input.fileType === "audio" || input.fileType === "pdf"
              ? await blobToDataUrl(input.file)
              : "";
        } else {
          const supabase = getSupabaseBrowserClient();
          if (supabase) {
            const mimeExt = input.mimeType.includes("mp4")
              ? "m4a"
              : input.mimeType.includes("ogg")
                ? "ogg"
                : input.mimeType.includes("wav")
                  ? "wav"
                  : input.mimeType.includes("mpeg")
                    ? "mp3"
                    : "webm";
            const ext =
              input.file instanceof File
                ? input.file.name.split(".").pop() || mimeExt
                : mimeExt;
            const storagePath = `${input.songId}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
            const { error } = await supabase.storage
              .from("song-media")
              .upload(storagePath, input.file, { contentType: input.mimeType });
            if (error) {
              pushToast("Upload fehlgeschlagen", error.message);
            } else {
              const { data } = supabase.storage
                .from("song-media")
                .getPublicUrl(storagePath);
              url = data.publicUrl;
            }
          }
        }
      }

      const asset: MediaAsset = {
        id: makeId("media"),
        songId: input.songId,
        sectionId: input.sectionId,
        title: input.title.trim(),
        fileType: input.fileType,
        mimeType: input.mimeType,
        url,
        textContent,
        instruments: input.instruments,
        uploadedBy: actorId,
        createdAt: now,
      };

      const badges: BadgeId[] = [];
      if (input.fileType === "audio") badges.push("voice_memo_hero");
      if (input.fileType === "musicxml" || input.fileType === "pdf") {
        badges.push("sheet_wizard");
      }
      if (song && song.createdBy !== actorId) badges.push("team_player");

      setState((prev) => {
        const next: SongLabState = {
          ...prev,
          media: [asset, ...prev.media],
          songs: prev.songs.map((s) =>
            s.id === input.songId ? { ...s, updatedAt: now } : s
          ),
        };
        return rewardUser(next, actorId, XP_REWARDS.uploadMedia, badges, {
          songId: input.songId,
          actorId,
          actionType: "media",
          summary: `hat „${asset.title}“ (${asset.fileType.toUpperCase()}) zu „${song?.title ?? "Song"}“ hochgeladen`,
          xpAwarded: XP_REWARDS.uploadMedia,
        });
      });

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("media_assets").insert({
          id: asset.id,
          song_id: asset.songId,
          section_id: asset.sectionId,
          title: asset.title,
          file_type: asset.fileType,
          mime_type: asset.mimeType,
          storage_path: asset.url,
          public_url: asset.url,
          text_content: asset.textContent ?? null,
          instruments: asset.instruments,
          uploaded_by: actorId,
        });
        await syncProfileRewards(actorId, XP_REWARDS.uploadMedia, badges, {
          songId: input.songId,
          actorId,
          actionType: "media",
          summary: `hat „${asset.title}“ (${asset.fileType.toUpperCase()}) zu „${song?.title ?? "Song"}“ hochgeladen`,
          xpAwarded: XP_REWARDS.uploadMedia,
        });
      }

      pushToast(`Musik-Idee „${asset.title}“ geteilt 🎵`, `+${XP_REWARDS.uploadMedia} XP`);
    },
    [currentUser, state.songs, isDemoMode, pushToast, rewardUser]
  );

  const deleteMediaAsset = useCallback(
    async (mediaId: string) => {
      const deductions = calculateMediaDeletionXp(state, mediaId);
      const totalDeducted = sumXpDeductions(deductions);
      const profilesSnapshot = state.profiles;

      setState((prev) => ({
        ...prev,
        profiles: applyXpDeductions(
          prev.profiles,
          calculateMediaDeletionXp(prev, mediaId)
        ),
        media: prev.media.filter((m) => m.id !== mediaId),
        audioMarkers: prev.audioMarkers.filter((a) => a.mediaId !== mediaId),
        kudos: prev.kudos.filter(
          (k) => !(k.targetType === "media" && k.targetId === mediaId)
        ),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("media_assets").delete().eq("id", mediaId);
        await supabase
          ?.from("kudos")
          .delete()
          .eq("target_type", "media")
          .eq("target_id", mediaId);
        await persistXpDeductions(profilesSnapshot, deductions);
      }
      pushToast(
        "Datei entfernt",
        totalDeducted > 0 ? `-${totalDeducted} XP wieder abgezogen` : undefined
      );
    },
    [state, isDemoMode, persistXpDeductions, pushToast]
  );

  const addAudioMarker = useCallback(
    async (
      mediaId: string,
      songId: string,
      timestampSeconds: number,
      comment: string
    ) => {
      const actorId = currentUser?.id ?? "user-admin";
      const marker: AudioMarker = {
        id: makeId("marker"),
        mediaId,
        songId,
        timestampSeconds,
        comment: comment.trim(),
        authorId: actorId,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        const next: SongLabState = {
          ...prev,
          audioMarkers: [...prev.audioMarkers, marker].sort(
            (a, b) => a.timestampSeconds - b.timestampSeconds
          ),
        };
        return rewardUser(next, actorId, XP_REWARDS.addAudioMarker, ["polish_pro"], {
          songId,
          actorId,
          actionType: "audio_marker",
          summary: `hat einen Zeitstempel-Kommentar (${Math.floor(timestampSeconds)}s) hinterlassen`,
          xpAwarded: XP_REWARDS.addAudioMarker,
        });
      });

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("audio_markers").insert({
          id: marker.id,
          media_id: mediaId,
          song_id: songId,
          timestamp_seconds: timestampSeconds,
          comment: marker.comment,
          author_id: actorId,
        });
      }
      pushToast("Zeitstempel-Kommentar gespeichert", `+${XP_REWARDS.addAudioMarker} XP`);
    },
    [currentUser, isDemoMode, pushToast, rewardUser]
  );

  const createQuest = useCallback(
    async (input: {
      songId: string;
      title: string;
      description: string;
      xpReward: number;
      instrumentTag?: string;
    }) => {
      const actorId = currentUser?.id ?? "user-admin";
      const song = state.songs.find((s) => s.id === input.songId);
      const quest: SongQuest = {
        id: makeId("quest"),
        songId: input.songId,
        title: input.title.trim(),
        description: input.description.trim(),
        xpReward: input.xpReward || XP_REWARDS.completeQuestDefault,
        instrumentTag: input.instrumentTag || undefined,
        status: "open",
        createdBy: actorId,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        quests: [quest, ...prev.quests],
        activities: [
          {
            id: makeId("act"),
            songId: input.songId,
            actorId,
            actionType: "quest_created",
            summary: `hat eine Quest für „${song?.title ?? "Song"}“ gepinnt: ${quest.title}`,
            xpAwarded: 5,
            createdAt: new Date().toISOString(),
          },
          ...prev.activities,
        ],
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("song_quests").insert({
          id: quest.id,
          song_id: quest.songId,
          title: quest.title,
          description: quest.description,
          xp_reward: quest.xpReward,
          instrument_tag: quest.instrumentTag ?? null,
          created_by: actorId,
        });
      }
      pushToast("Neue Band-Quest gepinnt! 🎯");
      void triggerEmailNotification(
        input.songId,
        `Neue Band-Quest: ${quest.title}`,
        quest.description || `Hilfe gesucht bei „${song?.title ?? "Song"}“`
      );
    },
    [currentUser, state.songs, isDemoMode, pushToast, triggerEmailNotification]
  );

  const completeQuest = useCallback(
    async (questId: string) => {
      const actorId = currentUser?.id ?? "user-admin";
      const quest = state.quests.find((q) => q.id === questId);
      if (!quest || quest.status === "completed") return;
      const now = new Date().toISOString();

      setState((prev) => {
        const next: SongLabState = {
          ...prev,
          quests: prev.quests.map((q) =>
            q.id === questId
              ? { ...q, status: "completed", completedBy: actorId, completedAt: now }
              : q
          ),
        };
        return rewardUser(next, actorId, quest.xpReward, ["team_player"], {
          songId: quest.songId,
          actorId,
          actionType: "quest_completed",
          summary: `hat die Quest „${quest.title}“ abgeschlossen!`,
          xpAwarded: quest.xpReward,
        });
      });

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("song_quests")
          .update({
            status: "completed",
            completed_by: actorId,
            completed_at: now,
          })
          .eq("id", questId);
      }
      pushToast(`Quest erledigt! 🎉`, `+${quest.xpReward} XP für dich und die Band`);
    },
    [currentUser, state.quests, isDemoMode, pushToast, rewardUser]
  );

  const toggleKudo = useCallback(
    async (input: {
      songId: string;
      targetType: "song" | "section" | "media" | "comment";
      targetId: string;
      kind: KudoKind;
      toUserId: string;
    }) => {
      const actorId = currentUser?.id ?? "user-admin";
      const existing = state.kudos.find(
        (k) =>
          k.targetType === input.targetType &&
          k.targetId === input.targetId &&
          k.kind === input.kind &&
          k.fromUserId === actorId
      );

      if (existing) {
        const deductions = calculateKudoRemovalXp(existing);
        const profilesSnapshot = state.profiles;
        setState((prev) => ({
          ...prev,
          profiles: applyXpDeductions(prev.profiles, deductions),
          kudos: prev.kudos.filter((k) => k.id !== existing.id),
        }));
        if (!isDemoMode) {
          const supabase = getSupabaseBrowserClient();
          await supabase?.from("kudos").delete().eq("id", existing.id);
          await persistXpDeductions(profilesSnapshot, deductions);
        }
        return;
      }

      const newKudo = {
        id: makeId("kudo"),
        ...input,
        fromUserId: actorId,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => {
        const beforeKudoBandXp = prev.profiles.reduce((sum, p) => sum + p.xp, 0);
        const withKudo: SongLabState = {
          ...prev,
          kudos: [...prev.kudos, newKudo],
          profiles: prev.profiles.map((p) => {
            if (p.id === input.toUserId && input.toUserId !== actorId) {
              return { ...p, xp: p.xp + XP_REWARDS.receiveKudo };
            }
            return p;
          }),
        };
        const afterReceiveBandXp = withKudo.profiles.reduce(
          (sum, p) => sum + p.xp,
          0
        );
        for (const animal of getNewlyUnlockedBandAnimals(
          beforeKudoBandXp,
          afterReceiveBandXp
        )) {
          pushToast(
            `🎉 Band-Meilenstein erreicht!`,
            `Neues Farm-Tier für alle freigeschaltet: ${animal.emoji} ${animal.name}`
          );
        }
        return rewardUser(withKudo, actorId, XP_REWARDS.giveKudo, ["polish_pro"]);
      });

      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("kudos").insert({
          id: newKudo.id,
          song_id: input.songId,
          target_type: input.targetType,
          target_id: input.targetId,
          kind: input.kind,
          from_user_id: actorId,
          to_user_id: input.toUserId,
        });
      }
    },
    [currentUser, state.kudos, state.profiles, isDemoMode, persistXpDeductions, pushToast, rewardUser]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState();
    setState(fresh);
    setCurrentUserId("user-admin");
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    localStorage.setItem(USER_STORAGE_KEY, "user-admin");
    pushToast("Demo-Daten zurückgesetzt");
  }, [pushToast]);

  const restoreFromBackup = useCallback(
    async (preview: RestorePreview, createPreRestoreBackup = true) => {
      if (!currentUser || currentUser.role !== "admin") {
        throw new Error("Nur Admins dürfen Backups wiederherstellen.");
      }

      // 1. Optionales automatisches Sicherheits-Backup vor dem Überschreiben
      if (createPreRestoreBackup) {
        const { blob, filename, manifest } = await createBackupZip(
          state,
          currentUser,
          isDemoMode ? "demo" : "supabase",
          "Auto-Backup vor Restore"
        );
        await saveBackupWithRotation(blob, filename, manifest, currentUser.id);
      }

      const restored: SongLabState = {
        ...preview.migratedState,
        media: [...preview.migratedState.media],
        profiles: [...preview.migratedState.profiles],
      };

      // 2. Demo-Modus: Dateien als Data-URLs einbinden & State ersetzen
      if (isDemoMode) {
        for (let i = 0; i < restored.media.length; i++) {
          const item = restored.media[i];
          const bin = preview.resolvedFiles[item.id];
          if (bin && (item.fileType === "audio" || item.fileType === "pdf")) {
            restored.media[i] = {
              ...item,
              url: await blobToDataUrl(bin.blob),
            };
          }
        }

        // Sicherstellen, dass der aktive Admin erhalten bleibt
        if (!restored.profiles.some((p) => p.id === currentUser.id)) {
          restored.profiles.unshift(currentUser);
        }

        setState(restored);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
        pushToast(
          "Backup erfolgreich wiederhergestellt! ✅",
          `${restored.songs.length} Songs und ${restored.media.length} Musik-Ideen geladen.`
        );
        return;
      }

      // 3. Supabase-Modus: Full Replace inkl. Admin-Fallback-Mapping & Storage-Reupload
      const supabase = getSupabaseBrowserClient();
      if (!supabase) throw new Error("Supabase ist nicht konfiguriert.");

      const { data: liveProfiles } = await supabase.from("profiles").select("id");
      const existingUserIds = new Set(
        (liveProfiles ?? []).map((p: { id: string }) => p.id)
      );
      const mapUser = (id: string | undefined): string =>
        id && existingUserIds.has(id) ? id : currentUser.id;

      // Sicherstellen, dass alle IDs gültige UUIDs sind (z. B. bei Restore eines Demo-Backups)
      const uuidMap = new Map<string, string>();
      const ensureUuid = (id: string): string => {
        if (UUID_REGEX.test(id)) return id;
        const existing = uuidMap.get(id);
        if (existing) return existing;
        const fresh = makeId();
        uuidMap.set(id, fresh);
        return fresh;
      };

      restored.songs = restored.songs.map((s) => ({ ...s, id: ensureUuid(s.id) }));
      restored.sections = restored.sections.map((s) => ({
        ...s,
        id: ensureUuid(s.id),
        songId: ensureUuid(s.songId),
      }));
      restored.versions = restored.versions.map((v) => ({
        ...v,
        id: ensureUuid(v.id),
        sectionId: ensureUuid(v.sectionId),
        songId: ensureUuid(v.songId),
      }));
      restored.comments = restored.comments.map((c) => ({
        ...c,
        id: ensureUuid(c.id),
        songId: ensureUuid(c.songId),
        sectionId: c.sectionId ? ensureUuid(c.sectionId) : null,
      }));
      restored.media = restored.media.map((m) => ({
        ...m,
        id: ensureUuid(m.id),
        songId: ensureUuid(m.songId),
        sectionId: m.sectionId ? ensureUuid(m.sectionId) : null,
      }));
      restored.audioMarkers = restored.audioMarkers.map((a) => ({
        ...a,
        id: ensureUuid(a.id),
        mediaId: ensureUuid(a.mediaId),
        songId: ensureUuid(a.songId),
      }));
      restored.quests = restored.quests.map((q) => ({
        ...q,
        id: ensureUuid(q.id),
        songId: ensureUuid(q.songId),
      }));
      restored.kudos = restored.kudos.map((k) => ({
        ...k,
        id: ensureUuid(k.id),
        songId: ensureUuid(k.songId),
        targetId: ensureUuid(k.targetId),
      }));
      restored.activities = restored.activities.map((a) => ({
        ...a,
        id: ensureUuid(a.id),
        songId: a.songId ? ensureUuid(a.songId) : undefined,
      }));
      restored.bandRewards = restored.bandRewards.map((r) => ({
        ...r,
        id: ensureUuid(r.id),
      }));
      restored.rewardRedemptions = restored.rewardRedemptions.map((rd) => ({
        ...rd,
        id: ensureUuid(rd.id),
        rewardId: rd.rewardId ? ensureUuid(rd.rewardId) : null,
      }));

      // Dateien frisch in das aktuelle Storage-Pfadschema hochladen
      const uploadedMediaRows: {
        id: string;
        song_id: string;
        section_id: string | null;
        title: string;
        file_type: string;
        mime_type: string;
        storage_path: string;
        public_url: string;
        text_content: string | null;
        instruments: string[];
        uploaded_by: string;
        created_at: string;
      }[] = [];

      for (let i = 0; i < restored.media.length; i++) {
        const m = restored.media[i];
        const bin = preview.resolvedFiles[m.id];
        let storagePath = m.url || "";
        let publicUrl = m.url || "";

        if (bin) {
          const ext = bin.filename.split(".").pop() || "bin";
          const nextPath = `${m.songId}/restored-${m.id}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("song-media")
            .upload(nextPath, bin.blob, {
              contentType: bin.mimeType,
              upsert: true,
            });
          if (!upErr) {
            storagePath = nextPath;
            const { data: pub } = supabase.storage
              .from("song-media")
              .getPublicUrl(nextPath);
            publicUrl = pub.publicUrl;
          }
        }

        restored.media[i] = {
          ...m,
          url: publicUrl,
          uploadedBy: mapUser(m.uploadedBy),
        };

        uploadedMediaRows.push({
          id: m.id,
          song_id: m.songId,
          section_id: m.sectionId,
          title: m.title,
          file_type: m.fileType,
          mime_type: m.mimeType,
          storage_path: storagePath,
          public_url: publicUrl,
          text_content: m.textContent ?? null,
          instruments: m.instruments,
          uploaded_by: mapUser(m.uploadedBy),
          created_at: m.createdAt,
        });
      }

      // Bestehende Datensätze in sicherer FK-Reihenfolge leeren
      const deleteAllFrom = async (table: string) => {
        await supabase
          .from(table)
          .delete()
          .neq("id", "00000000-0000-0000-0000-000000000000");
      };

      await deleteAllFrom("reward_redemptions");
      await deleteAllFrom("band_rewards");
      await deleteAllFrom("audio_markers");
      await deleteAllFrom("kudos");
      await deleteAllFrom("song_quests");
      await deleteAllFrom("section_comments");
      await deleteAllFrom("section_versions");
      await deleteAllFrom("media_assets");
      await deleteAllFrom("song_sections");
      await deleteAllFrom("activities");
      await deleteAllFrom("songs");

      // Band-Einstellungen & bestehende Profile aktualisieren
      await supabase
        .from("band_settings")
        .update({
          band_name: restored.settings.bandName,
          invite_code: restored.settings.inviteCode,
          ep_title: restored.settings.epTitle ?? "Stötteritz Sessions",
          ep_cover_style: restored.settings.epCoverStyle ?? "vinyl_amber",
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);

      for (const p of restored.profiles) {
        if (existingUserIds.has(p.id)) {
          await supabase
            .from("profiles")
            .update({
              display_name: p.displayName,
              instruments: p.instruments,
              xp: p.xp,
              badges: p.badges,
              email_notifications: p.emailNotifications,
              farm_state: p.farmState ?? {},
              flair_state: p.flairState ?? {},
              onboarding_state: p.onboardingState ?? {},
            })
            .eq("id", p.id);
        }
      }

      // Wiederhergestellte Daten in FK-Reihenfolge einfügen
      if (restored.songs.length > 0) {
        await supabase.from("songs").insert(
          restored.songs.map((s) => ({
            id: s.id,
            title: s.title,
            idea: s.idea,
            status: s.status,
            genres: s.genres,
            vibes: s.vibes,
            musical_key: s.musicalKey,
            bpm: s.bpm,
            notes: s.notes,
            created_by: mapUser(s.createdBy),
            created_at: s.createdAt,
            updated_at: s.updatedAt,
          }))
        );
      }

      if (restored.sections.length > 0) {
        await supabase.from("song_sections").insert(
          restored.sections.map((s) => ({
            id: s.id,
            song_id: s.songId,
            section_type: s.sectionType,
            label: s.label,
            content: s.content,
            position: s.position,
            updated_by: mapUser(s.updatedBy),
            updated_at: s.updatedAt,
          }))
        );
      }

      if (restored.versions.length > 0) {
        await supabase.from("section_versions").insert(
          restored.versions.map((v) => ({
            id: v.id,
            section_id: v.sectionId,
            song_id: v.songId,
            version_number: v.versionNumber,
            content: v.content,
            change_note: v.changeNote,
            created_by: mapUser(v.createdBy),
            created_at: v.createdAt,
          }))
        );
      }

      if (restored.comments.length > 0) {
        await supabase.from("section_comments").insert(
          restored.comments.map((c) => ({
            id: c.id,
            song_id: c.songId,
            section_id: c.sectionId,
            author_id: mapUser(c.authorId),
            body: c.body,
            is_suggestion: c.isSuggestion,
            suggested_content: c.suggestedContent ?? null,
            accepted: c.accepted,
            created_at: c.createdAt,
          }))
        );
      }

      if (uploadedMediaRows.length > 0) {
        await supabase.from("media_assets").insert(uploadedMediaRows);
      }

      if (restored.audioMarkers.length > 0) {
        await supabase.from("audio_markers").insert(
          restored.audioMarkers.map((a) => ({
            id: a.id,
            media_id: a.mediaId,
            song_id: a.songId,
            timestamp_seconds: a.timestampSeconds,
            comment: a.comment,
            author_id: mapUser(a.authorId),
            created_at: a.createdAt,
          }))
        );
      }

      if (restored.quests.length > 0) {
        await supabase.from("song_quests").insert(
          restored.quests.map((q) => ({
            id: q.id,
            song_id: q.songId,
            title: q.title,
            description: q.description,
            xp_reward: q.xpReward,
            instrument_tag: q.instrumentTag ?? null,
            status: q.status,
            created_by: mapUser(q.createdBy),
            completed_by: q.completedBy ? mapUser(q.completedBy) : null,
            completed_at: q.completedAt ?? null,
            created_at: q.createdAt,
          }))
        );
      }

      if (restored.kudos.length > 0) {
        await supabase.from("kudos").insert(
          restored.kudos.map((k) => ({
            id: k.id,
            song_id: k.songId,
            target_type: k.targetType,
            target_id: k.targetId,
            kind: k.kind,
            from_user_id: mapUser(k.fromUserId),
            to_user_id: mapUser(k.toUserId),
            created_at: k.createdAt,
          }))
        );
      }

      if (restored.activities.length > 0) {
        await supabase.from("activities").insert(
          restored.activities.map((a) => ({
            id: a.id,
            song_id: a.songId ?? null,
            actor_id: mapUser(a.actorId),
            action_type: a.actionType,
            summary: a.summary,
            xp_awarded: a.xpAwarded,
            created_at: a.createdAt,
          }))
        );
      }

      if (restored.bandRewards.length > 0) {
        await supabase.from("band_rewards").insert(
          restored.bandRewards.map((r) => ({
            id: r.id,
            title: r.title,
            description: r.description,
            emoji: r.emoji,
            xp_cost: r.xpCost,
            active: r.active,
            created_at: r.createdAt,
          }))
        );
      }

      if (restored.rewardRedemptions.length > 0) {
        await supabase.from("reward_redemptions").insert(
          restored.rewardRedemptions.map((rd) => ({
            id: rd.id,
            reward_id: rd.rewardId,
            reward_title: rd.rewardTitle,
            reward_emoji: rd.rewardEmoji,
            xp_cost: rd.xpCost,
            redeemed_by: mapUser(rd.redeemedBy),
            status: rd.status,
            note: rd.note,
            fulfilled_by: rd.fulfilledBy ? mapUser(rd.fulfilledBy) : null,
            fulfilled_at: rd.fulfilledAt ?? null,
            created_at: rd.createdAt,
          }))
        );
      }

      setState(restored);
      pushToast(
        "Backup erfolgreich in Supabase wiederhergestellt! ✅",
        `${restored.songs.length} Songs und ${restored.media.length} Dateien eingespielt.`
      );
    },
    [currentUser, state, isDemoMode, pushToast]
  );

  return (
    <SongLabContext.Provider
      value={{
        state,
        currentUser,
        isDemoMode,
        isLoading,
        toasts,
        dismissToast,
        pushToast,
        loginDemoUser,
        loginWithEmail,
        registerMember,
        logout,
        updateProfile,
        updateFarmState,
        updateFlairState,
        updateOnboardingState,
        redeemReward,
        fulfillRedemption,
        createBandReward,
        deleteBandReward,
        updateEpSettings,
        helpWizardOpen,
        openHelpWizard,
        closeHelpWizard,
        deleteMember,
        updateInviteCode,
        createSong,
        updateSong,
        deleteSong,
        addSection,
        updateSectionContent,
        moveSection,
        deleteSection,
        restoreSectionVersion,
        addComment,
        acceptSuggestion,
        addMediaAsset,
        deleteMediaAsset,
        addAudioMarker,
        createQuest,
        completeQuest,
        toggleKudo,
        getProfileById,
        resetDemoData,
        restoreFromBackup,
      }}
    >
      {children}
    </SongLabContext.Provider>
  );
}

export function useSongLab() {
  const ctx = useContext(SongLabContext);
  if (!ctx) throw new Error("useSongLab must be used within SongLabProvider");
  return ctx;
}
