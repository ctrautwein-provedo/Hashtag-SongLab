import { describe, it, expect } from "vitest";
import {
  APP_THEMES,
  AVATAR_FRAMES,
  buildBandEpSummary,
  createDefaultFlairState,
  createRewardRedemption,
  DEFAULT_BAND_REWARDS,
  EP_COVER_STYLES,
  evaluateRecordAwards,
  EXTRA_KUDOS,
  getSpendableXp,
  PROFILE_TITLES,
  unlockExtraKudo,
  unlockOrSelectFrame,
  unlockOrSelectTheme,
  unlockOrSelectTitle,
} from "@/lib/rewards";
import type { BandProfile, Song } from "@/types/songlab";

function makeProfile(overrides: Partial<BandProfile> = {}): BandProfile {
  return {
    id: "u1",
    displayName: "Christian",
    email: "c@hashtag.de",
    role: "admin",
    instruments: ["E-Gitarre"],
    avatarColor: "#f59e0b",
    xp: 200,
    badges: [],
    emailNotifications: true,
    createdAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("Belohnungen, Profil-Flair & Band-EP", () => {
  it("hält strikte Inhaltsvorgaben ein (keine Pizza in Belohnungen, kein PAX-Banner)", () => {
    const combinedRewards = JSON.stringify(DEFAULT_BAND_REWARDS).toLowerCase();
    expect(combinedRewards).not.toContain("pizza");

    const combinedFlairAndEp = JSON.stringify({
      APP_THEMES,
      PROFILE_TITLES,
      AVATAR_FRAMES,
      EXTRA_KUDOS,
      EP_COVER_STYLES,
    }).toLowerCase();
    expect(combinedFlairAndEp).not.toContain("pax");
  });

  it("berechnet verfügbare XP aus Farm- und Flair-Ausgaben und klemmt bei 0", () => {
    const p1 = makeProfile({
      xp: 200,
      farmState: { xpSpent: 55, barnLevel: 1, hasStage: false, tiles: {} },
      flairState: { ...createDefaultFlairState(), xpSpent: 50 },
    });
    expect(getSpendableXp(p1)).toBe(95);

    const overspent = makeProfile({
      xp: 30,
      farmState: { xpSpent: 20, barnLevel: 1, hasStage: false, tiles: {} },
      flairState: { ...createDefaultFlairState(), xpSpent: 40 },
    });
    expect(getSpendableXp(overspent)).toBe(0);
  });

  it("schaltet Themes, Titel, Rahmen und Extra-Kudos frei und wechselt bereits freigeschaltete kostenlos", () => {
    let profile = makeProfile({ xp: 120 });

    // Theme freischalten (40 XP)
    const t1 = unlockOrSelectTheme(profile, "neon_concert");
    expect(t1.ok).toBe(true);
    expect(t1.unlockedNew).toBe(true);
    expect(t1.nextFlair!.xpSpent).toBe(40);
    expect(t1.nextFlair!.activeTheme).toBe("neon_concert");
    profile = { ...profile, flairState: t1.nextFlair };

    // Zurück auf Standard-Theme wechseln kostet 0 XP
    const tBack = unlockOrSelectTheme(profile, "studio_amber");
    expect(tBack.ok).toBe(true);
    expect(tBack.unlockedNew).toBe(false);
    expect(tBack.nextFlair!.xpSpent).toBe(40);
    profile = { ...profile, flairState: tBack.nextFlair };

    // Titel freischalten (30 XP) -> 50 XP verbleiben
    const titleRes = unlockOrSelectTitle(profile, "Refrain-Architekt");
    expect(titleRes.ok).toBe(true);
    expect(titleRes.nextFlair!.xpSpent).toBe(70);
    profile = { ...profile, flairState: titleRes.nextFlair };

    // Rahmen für 65 XP sollte bei nur 50 freien XP fehlschlagen
    const tooExpensive = unlockOrSelectFrame(profile, "neon_pulse");
    expect(tooExpensive.ok).toBe(false);

    // Rahmen für 35 XP klappt
    const frameRes = unlockOrSelectFrame(profile, "gold_ring");
    expect(frameRes.ok).toBe(true);
    expect(frameRes.nextFlair!.xpSpent).toBe(105);
    profile = { ...profile, flairState: frameRes.nextFlair };

    // Extra-Kudo für 30 XP ist jetzt zu teuer (nur 15 frei)
    expect(unlockExtraKudo(profile, "danceable").ok).toBe(false);
  });

  it("erstellt Proberaum-Gutschein-Einlösung und prüft ausreichend freie XP", () => {
    const profile = makeProfile({ xp: 100 });
    const reward = DEFAULT_BAND_REWARDS[0]; // 50 XP
    const res = createRewardRedemption(
      profile,
      reward,
      "Bitte Song X zum Warmup!",
      "red-123"
    );
    expect(res.ok).toBe(true);
    expect(res.nextFlair!.xpSpent).toBe(50);
    expect(res.redemption!.status).toBe("pending");
    expect(res.redemption!.note).toBe("Bitte Song X zum Warmup!");

    // Zweite Einlösung für 100 XP schlägt fehl (nur 50 XP übrig)
    const updatedProfile = { ...profile, flairState: res.nextFlair };
    const expensive = DEFAULT_BAND_REWARDS[3]; // 100 XP
    expect(createRewardRedemption(updatedProfile, expensive, "", "red-124").ok).toBe(
      false
    );
  });

  it("wertet Schallplatten-Trophäen und die Band-EP korrekt aus", () => {
    const songs: Song[] = [
      {
        id: "s1",
        title: "Live Hit",
        idea: "",
        status: "live_ready",
        genres: ["Pop"],
        vibes: [],
        musicalKey: "G",
        bpm: 120,
        notes: "",
        createdBy: "u1",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
      {
        id: "s2",
        title: "Probe Track",
        idea: "",
        status: "rehearsal_ready",
        genres: ["Rock"],
        vibes: [],
        musicalKey: "D",
        bpm: 128,
        notes: "",
        createdBy: "u2",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    ];

    const awards = evaluateRecordAwards(900, songs);
    expect(awards.find((a) => a.id === "silver")?.unlocked).toBe(true);
    expect(awards.find((a) => a.id === "gold")?.unlocked).toBe(true);
    expect(awards.find((a) => a.id === "platinum")?.unlocked).toBe(false);

    const ep = buildBandEpSummary({
      songs,
      sections: [],
      versions: [],
      media: [],
      comments: [],
      profiles: [makeProfile({ id: "u1" }), makeProfile({ id: "u2", displayName: "Lisa" })],
    });
    expect(ep.liveTracks.map((s) => s.id)).toEqual(["s1"]);
    expect(ep.upcomingTracks.map((s) => s.id)).toEqual(["s2"]);
    expect(ep.epCredits.map((c) => c.profile.id)).toEqual(["u1"]);
  });
});
