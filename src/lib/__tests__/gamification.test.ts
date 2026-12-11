import { describe, it, expect } from "vitest";
import {
  applyXpDeductions,
  BADGES,
  BASE_KUDO_KINDS,
  calculateKudoRemovalXp,
  calculateMediaDeletionXp,
  calculateSectionDeletionXp,
  calculateSongDeletionXp,
  getBandLevel,
  KUDO_META,
  SECTION_TYPE_META,
  SONG_STATUS_META,
  XP_REWARDS,
} from "@/lib/gamification";
import type { BandProfile } from "@/types/songlab";

describe("Gamification Engine", () => {
  it("berechnet Level 1 bei 0 XP und Fortschritt korrekt", () => {
    const lvl = getBandLevel(0);
    expect(lvl.level).toBe(1);
    expect(lvl.title).toBe("Proberaum-Funken");
    expect(lvl.nextXp).toBe(400);
    expect(lvl.progressPercent).toBe(0);
  });

  it("berechnet mittlere Band-Level und Prozentwerte korrekt", () => {
    const lvl1Half = getBandLevel(200);
    expect(lvl1Half.level).toBe(1);
    expect(lvl1Half.progressPercent).toBe(50);

    const lvl2 = getBandLevel(400);
    expect(lvl2.level).toBe(2);
    expect(lvl2.title).toBe("Stötteritz-Vibe");
    expect(lvl2.progressPercent).toBe(0);

    const lvl5 = getBandLevel(2000);
    expect(lvl5.level).toBe(5);
    expect(lvl5.title).toBe("PAX-Headliner");
  });

  it("deckelt Fortschritt beim Maximal-Level auf 100%", () => {
    const max = getBandLevel(99999);
    expect(max.level).toBe(6);
    expect(max.nextXp).toBeNull();
    expect(max.progressPercent).toBe(100);
  });

  it("enthält vollständige Metadaten für Badges, Status, Bausteine und Kudos", () => {
    expect(Object.keys(BADGES).length).toBeGreaterThanOrEqual(7);
    expect(Object.keys(SONG_STATUS_META)).toEqual([
      "spark",
      "in_progress",
      "rehearsal_ready",
      "live_ready",
    ]);
    expect(Object.keys(SECTION_TYPE_META)).toContain("bridge");
    expect(BASE_KUDO_KINDS).toEqual([
      "fire_line",
      "fat_groove",
      "goosebumps",
    ]);
    expect(Object.keys(KUDO_META)).toEqual([
      "fire_line",
      "fat_groove",
      "goosebumps",
      "danceable",
      "earworm",
      "brass_power",
    ]);
  });

  it("zieht XP beim Anwenden von Abzügen sauber ab und deckelt bei 0 (nie negativ)", () => {
    const profiles: BandProfile[] = [
      {
        id: "u1",
        displayName: "Lisa",
        email: "lisa@test.de",
        role: "admin",
        instruments: [],
        avatarColor: "#f59e0b",
        xp: 50,
        badges: [],
        emailNotifications: true,
        createdAt: "2026-01-01T00:00:00Z",
      },
      {
        id: "u2",
        displayName: "Mia",
        email: "mia@test.de",
        role: "member",
        instruments: [],
        avatarColor: "#06b6d4",
        xp: 10,
        badges: [],
        emailNotifications: true,
        createdAt: "2026-01-01T00:00:00Z",
      },
    ];

    const updated = applyXpDeductions(profiles, { u1: 30, u2: 40 });
    expect(updated[0].xp).toBe(20);
    expect(updated[1].xp).toBe(0);
  });

  it("berechnet XP-Abzug für Kudo-Entfernung (Fremd-Kudo vs. Eigen-Kudo)", () => {
    expect(
      calculateKudoRemovalXp({ fromUserId: "u1", toUserId: "u2" })
    ).toEqual({
      u1: XP_REWARDS.giveKudo,
      u2: XP_REWARDS.receiveKudo,
    });

    expect(
      calculateKudoRemovalXp({ fromUserId: "u1", toUserId: "u1" })
    ).toEqual({
      u1: XP_REWARDS.giveKudo,
    });
  });

  it("berechnet XP-Abzug beim Löschen einer Musik-Datei inkl. Audio-Marker und Kudos", () => {
    const deductions = calculateMediaDeletionXp(
      {
        media: [
          {
            id: "m1",
            songId: "s1",
            sectionId: null,
            title: "Demo-Track",
            fileType: "audio",
            mimeType: "audio/mp3",
            url: "",
            instruments: [],
            uploadedBy: "u1",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        audioMarkers: [
          {
            id: "am1",
            mediaId: "m1",
            songId: "s1",
            timestampSeconds: 12,
            comment: "Stark!",
            authorId: "u2",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        kudos: [
          {
            id: "k1",
            songId: "s1",
            targetType: "media",
            targetId: "m1",
            kind: "fat_groove",
            fromUserId: "u2",
            toUserId: "u1",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
      },
      "m1"
    );

    expect(deductions).toEqual({
      u1: XP_REWARDS.uploadMedia + XP_REWARDS.receiveKudo,
      u2: XP_REWARDS.addAudioMarker + XP_REWARDS.giveKudo,
    });
  });

  it("berechnet XP-Abzug beim Löschen eines Bausteins inkl. Versionen, Kommentaren und Kudos", () => {
    const deductions = calculateSectionDeletionXp(
      {
        sections: [
          {
            id: "sec1",
            songId: "s1",
            sectionType: "chorus",
            label: "Refrain",
            content: "v2",
            position: 0,
            updatedBy: "u2",
            updatedAt: "2026-01-01T00:00:00Z",
          },
          {
            id: "sec2",
            songId: "s1",
            sectionType: "verse",
            label: "Seed-Strophe ohne v1",
            content: "seed",
            position: 1,
            updatedBy: "u3",
            updatedAt: "2026-01-01T00:00:00Z",
          },
        ],
        versions: [
          {
            id: "v1",
            sectionId: "sec1",
            songId: "s1",
            versionNumber: 1,
            content: "v1",
            changeNote: "Start",
            createdBy: "u1",
            createdAt: "2026-01-01T00:00:00Z",
          },
          {
            id: "v2",
            sectionId: "sec1",
            songId: "s1",
            versionNumber: 2,
            content: "v2",
            changeNote: "Edit",
            createdBy: "u2",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        comments: [
          {
            id: "c1",
            songId: "s1",
            sectionId: "sec1",
            authorId: "u3",
            body: "Cool!",
            isSuggestion: false,
            accepted: false,
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        kudos: [
          {
            id: "k1",
            songId: "s1",
            targetType: "section",
            targetId: "sec1",
            kind: "fire_line",
            fromUserId: "u3",
            toUserId: "u2",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
      },
      "sec1"
    );

    expect(deductions).toEqual({
      u1: XP_REWARDS.addSection,
      u2: XP_REWARDS.editSection + XP_REWARDS.receiveKudo,
      u3: XP_REWARDS.addCommentOrSuggestion + XP_REWARDS.giveKudo,
    });

    // Fallback ohne v1-Snapshot nutzt updatedBy
    expect(
      calculateSectionDeletionXp(
        {
          sections: [
            {
              id: "sec2",
              songId: "s1",
              sectionType: "verse",
              label: "Seed",
              content: "seed",
              position: 1,
              updatedBy: "u3",
              updatedAt: "2026-01-01T00:00:00Z",
            },
          ],
          versions: [],
          comments: [],
          kudos: [],
        },
        "sec2"
      )
    ).toEqual({ u3: XP_REWARDS.addSection });
  });

  it("berechnet XP-Abzug beim Löschen eines Songs über alle abhängigen Einträge", () => {
    const deductions = calculateSongDeletionXp(
      {
        songs: [
          {
            id: "s1",
            title: "Test",
            idea: "",
            status: "spark",
            genres: [],
            vibes: [],
            musicalKey: "",
            bpm: null,
            notes: "",
            createdBy: "u1",
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
          },
        ],
        sections: [
          {
            id: "sec1",
            songId: "s1",
            sectionType: "verse",
            label: "S1",
            content: "Text",
            position: 0,
            updatedBy: "u1",
            updatedAt: "2026-01-01T00:00:00Z",
          },
        ],
        versions: [
          {
            id: "v1",
            sectionId: "sec1",
            songId: "s1",
            versionNumber: 1,
            content: "Text",
            changeNote: "",
            createdBy: "u1",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        comments: [
          {
            id: "c1",
            songId: "s1",
            sectionId: null,
            authorId: "u2",
            body: "Feedback",
            isSuggestion: false,
            accepted: false,
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        media: [
          {
            id: "m1",
            songId: "s1",
            sectionId: null,
            title: "Riff",
            fileType: "audio",
            mimeType: "audio/mp3",
            url: "",
            instruments: [],
            uploadedBy: "u2",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        audioMarkers: [
          {
            id: "am1",
            mediaId: "m1",
            songId: "s1",
            timestampSeconds: 5,
            comment: "Nice",
            authorId: "u1",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        quests: [
          {
            id: "q1",
            songId: "s1",
            title: "Offene Quest",
            description: "",
            xpReward: 40,
            status: "open",
            createdBy: "u1",
            createdAt: "2026-01-01T00:00:00Z",
          },
          {
            id: "q2",
            songId: "s1",
            title: "Erledigte Quest",
            description: "",
            xpReward: 35,
            status: "completed",
            createdBy: "u1",
            completedBy: "u2",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
        kudos: [
          {
            id: "k1",
            songId: "s1",
            targetType: "section",
            targetId: "sec1",
            kind: "goosebumps",
            fromUserId: "u2",
            toUserId: "u1",
            createdAt: "2026-01-01T00:00:00Z",
          },
        ],
      },
      "s1"
    );

    expect(deductions).toEqual({
      u1:
        XP_REWARDS.createSong +
        XP_REWARDS.addSection +
        XP_REWARDS.addAudioMarker +
        XP_REWARDS.receiveKudo,
      u2:
        XP_REWARDS.addCommentOrSuggestion +
        XP_REWARDS.uploadMedia +
        35 + // erledigte Quest (offene Quest q1 wird nicht abgezogen!)
        XP_REWARDS.giveKudo,
    });
  });
});
