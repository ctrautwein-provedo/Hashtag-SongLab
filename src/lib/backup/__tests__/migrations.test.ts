import { describe, it, expect } from "vitest";
import { migrateAndNormalizeBackupData } from "@/lib/backup/migrations";

describe("Backup Schema-Migration & Defensive Normalisierung", () => {
  const FALLBACK_ADMIN = "admin-uuid-1234";

  it("normalisiert snake_case-Felder, ignoriert unbekannte Alt-Spalten und ergänzt Defaults", () => {
    const legacySqlDump = {
      band_settings: {
        band_name: "#Hashtag",
        invite_code: "ALT-CODE",
        deprecated_column: "wird-ignoriert",
      },
      profiles: [
        {
          id: "u1",
          display_name: "Lisa",
          email: "lisa@example.de",
          role: "admin",
          // instruments, xp, badges fehlen komplett im alten Backup!
          old_unused_field: 42,
        },
      ],
      songs: [
        {
          id: "s1",
          title: "Alter Song",
          description: "Beschreibung aus altem Feldname",
          status: "unknown_status_from_future",
          musical_key: "G-Dur",
          created_by: "u1",
        },
      ],
      song_sections: [
        {
          id: "sec1",
          song_id: "s1",
          section_type: "chorus",
          label: "Refrain",
          content: "[G]Hallo Welt",
          updated_by: "deleted-user-id",
        },
      ],
    };

    const res = migrateAndNormalizeBackupData(legacySqlDump, 1, FALLBACK_ADMIN);

    expect(res.state.settings.inviteCode).toBe("ALT-CODE");
    expect(res.state.profiles[0].displayName).toBe("Lisa");
    expect(res.state.profiles[0].instruments).toEqual([]);
    expect(res.state.profiles[0].xp).toBe(0);

    // Ungültiger Status fällt sicher auf "spark" zurück, altes "description"-Feld wird übernommen
    expect(res.state.songs[0].idea).toBe("Beschreibung aus altem Feldname");
    expect(res.state.songs[0].status).toBe("spark");
    expect(res.state.songs[0].musicalKey).toBe("G-Dur");

    // Gelöschte User-ID wird sicher auf den Fallback-Admin gemappt
    expect(res.state.sections[0].updatedBy).toBe(FALLBACK_ADMIN);
    // Fehlende Tabellen (quests, kudos, media) werden als leere Arrays initialisiert
    expect(res.state.quests).toEqual([]);
    expect(res.state.media).toEqual([]);
  });

  it("bereinigt verwaiste Foreign-Key-Einträge und meldet eine Warnung", () => {
    const brokenBackup = {
      profiles: [],
      songs: [{ id: "song-valid", title: "Gültiger Song", createdBy: "x" }],
      sections: [
        { id: "sec-ok", songId: "song-valid", sectionType: "verse", label: "S1" },
        { id: "sec-orphan", songId: "song-does-not-exist", sectionType: "verse", label: "Waise" },
      ],
      versions: [
        { id: "ver-orphan", songId: "song-valid", sectionId: "sec-missing", content: "alt" },
      ],
      comments: [
        { id: "com-detached", songId: "song-valid", sectionId: "sec-missing", body: "Kommentar bleibt am Song" },
      ],
    };

    const res = migrateAndNormalizeBackupData(brokenBackup, 1, FALLBACK_ADMIN);

    expect(res.state.sections).toHaveLength(1);
    expect(res.state.sections[0].id).toBe("sec-ok");
    expect(res.state.versions).toHaveLength(0);
    // Kommentar mit fehlender sectionId bleibt erhalten, sectionId wird auf null gesetzt
    expect(res.state.comments).toHaveLength(1);
    expect(res.state.comments[0].sectionId).toBeNull();
    expect(res.warnings.some((w) => w.includes("verwaiste Datensätze"))).toBe(true);
  });

  it("warnt sauber bei einer neueren Schema-Version statt abzustürzen", () => {
    const futureBackup = { songs: [] };
    const res = migrateAndNormalizeBackupData(futureBackup, 99, FALLBACK_ADMIN);
    expect(res.warnings.some((w) => w.includes("neueren Schema-Version"))).toBe(true);
  });
});
