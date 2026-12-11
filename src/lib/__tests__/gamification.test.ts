import { describe, it, expect } from "vitest";
import {
  BADGES,
  getBandLevel,
  KUDO_META,
  SECTION_TYPE_META,
  SONG_STATUS_META,
} from "@/lib/gamification";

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
    expect(Object.keys(KUDO_META)).toEqual([
      "fire_line",
      "fat_groove",
      "goosebumps",
    ]);
  });
});
