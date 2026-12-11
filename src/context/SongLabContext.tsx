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
import { BADGES, XP_REWARDS } from "@/lib/gamification";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import type {
  ActivityItem,
  AudioMarker,
  BadgeId,
  BandProfile,
  KudoKind,
  MediaAsset,
  MediaFileType,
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
  }) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (
    userId: string,
    patch: Partial<Pick<BandProfile, "displayName" | "instruments" | "emailNotifications" | "role">>
  ) => Promise<void>;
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
}

const SongLabContext = createContext<SongLabContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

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
          setState(JSON.parse(raw) as SongLabState);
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
        ]);

        setState({
          settings: settingsRes.data
            ? {
                bandName: settingsRes.data.band_name,
                inviteCode: settingsRes.data.invite_code,
              }
            : { bandName: "#Hashtag", inviteCode: "HASHTAG-LEIPZIG" },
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
      const nextProfiles = prev.profiles.map((p) => {
        if (p.id !== actorId) return p;
        const newBadges = [...p.badges];
        for (const b of badgeCandidates) {
          if (!newBadges.includes(b)) {
            newBadges.push(b);
            unlocked.push(b);
          }
        }
        return {
          ...p,
          xp: p.xp + xpDelta,
          badges: newBadges,
        };
      });

      if (unlocked.length > 0 && actorId === currentUserId) {
        for (const b of unlocked) {
          const def = BADGES[b];
          pushToast(
            `${def.emoji} Neues Abzeichen: ${def.name}!`,
            `${def.description} (+${xpDelta} XP)`
          );
        }
      }

      const nextActivities = activity
        ? [
            {
              ...activity,
              id: makeId("act"),
              createdAt: new Date().toISOString(),
            },
            ...prev.activities,
          ].slice(0, 60)
        : prev.activities;

      return {
        ...prev,
        profiles: nextProfiles,
        activities: nextActivities,
      };
    },
    [currentUserId, pushToast]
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
    }): Promise<{ error?: string }> => {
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
      const { data: codeValid } = await supabase.rpc("verify_invite_code", {
        code_input: input.inviteCode,
      });
      if (!codeValid) {
        return { error: "Der Band-Einladungscode stimmt nicht." };
      }

      const { data, error } = await supabase.auth.signUp({
        email: input.email,
        password: input.password,
      });
      if (error || !data.user) {
        return { error: error?.message ?? "Registrierung fehlgeschlagen." };
      }

      await supabase.from("profiles").insert({
        id: data.user.id,
        display_name: input.displayName.trim(),
        email: input.email.trim(),
        role: "member",
        instruments: input.instruments,
        xp: 20,
      });

      setCurrentUserId(data.user.id);
      window.location.reload();
      return {};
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
      setState((prev) => ({
        ...prev,
        songs: prev.songs.filter((s) => s.id !== songId),
        sections: prev.sections.filter((s) => s.songId !== songId),
        versions: prev.versions.filter((v) => v.songId !== songId),
        comments: prev.comments.filter((c) => c.songId !== songId),
        media: prev.media.filter((m) => m.songId !== songId),
        audioMarkers: prev.audioMarkers.filter((a) => a.songId !== songId),
        quests: prev.quests.filter((q) => q.songId !== songId),
        kudos: prev.kudos.filter((k) => k.songId !== songId),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("songs").delete().eq("id", songId);
      }
      pushToast("Song gelöscht");
    },
    [isDemoMode, pushToast]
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
      setState((prev) => ({
        ...prev,
        sections: prev.sections.filter((s) => s.id !== sectionId),
        versions: prev.versions.filter((v) => v.sectionId !== sectionId),
        comments: prev.comments.filter((c) => c.sectionId !== sectionId),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("song_sections").delete().eq("id", sectionId);
      }
      pushToast("Baustein entfernt");
    },
    [isDemoMode, pushToast]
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
            const ext =
              input.file instanceof File
                ? input.file.name.split(".").pop() || "bin"
                : "webm";
            const storagePath = `${input.songId}/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
            const { error } = await supabase.storage
              .from("song-media")
              .upload(storagePath, input.file, { contentType: input.mimeType });
            if (!error) {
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
      }

      pushToast(`Musik-Idee „${asset.title}“ geteilt 🎵`, `+${XP_REWARDS.uploadMedia} XP`);
    },
    [currentUser, state.songs, isDemoMode, pushToast, rewardUser]
  );

  const deleteMediaAsset = useCallback(
    async (mediaId: string) => {
      setState((prev) => ({
        ...prev,
        media: prev.media.filter((m) => m.id !== mediaId),
        audioMarkers: prev.audioMarkers.filter((a) => a.mediaId !== mediaId),
      }));
      if (!isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("media_assets").delete().eq("id", mediaId);
      }
      pushToast("Datei entfernt");
    },
    [isDemoMode, pushToast]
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
        setState((prev) => ({
          ...prev,
          kudos: prev.kudos.filter((k) => k.id !== existing.id),
        }));
        if (!isDemoMode) {
          const supabase = getSupabaseBrowserClient();
          await supabase?.from("kudos").delete().eq("id", existing.id);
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
    [currentUser, state.kudos, isDemoMode, rewardUser]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState();
    setState(fresh);
    setCurrentUserId("user-admin");
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    localStorage.setItem(USER_STORAGE_KEY, "user-admin");
    pushToast("Demo-Daten zurückgesetzt");
  }, [pushToast]);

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
