import { describe, it, expect } from "vitest";
import {
  buyAndPlaceItem,
  buyBarnStage,
  countFarmAnimals,
  createEmptyFarmState,
  getAvailableFarmXp,
  getBandMilestoneAnimals,
  getMaxAnimals,
  getNewlyUnlockedBandAnimals,
  getNextLockedBandAnimal,
  normalizeFarmState,
  sellTileItem,
  upgradeBarn,
} from "@/lib/farm";

describe("#Hashtag SoundFarm Spiellogik", () => {
  it("berechnet verfügbare Farm-XP ohne Gesamt-XP zu verändern", () => {
    const farm = createEmptyFarmState();
    expect(getAvailableFarmXp(100, farm)).toBe(100);

    const buy = buyAndPlaceItem(100, farm, "chicken", "0-0");
    expect(buy.ok).toBe(true);
    expect(buy.nextState!.xpSpent).toBe(20);
    expect(getAvailableFarmXp(100, buy.nextState!)).toBe(80);
  });

  it("verhindert Kauf bei zu wenig XP, belegtem Feld oder zu niedriger Stall-Stufe", () => {
    const farm = createEmptyFarmState();

    // Zu wenig XP
    const poor = buyAndPlaceItem(10, farm, "chicken", "0-0");
    expect(poor.ok).toBe(false);

    // Klarinetten-Kuh braucht Stall-Stufe 2
    const locked = buyAndPlaceItem(200, farm, "cow", "0-0");
    expect(locked.ok).toBe(false);
    expect(locked.error).toContain("Stall-Stufe 2");

    // Belegtes Feld
    const first = buyAndPlaceItem(200, farm, "chicken", "1-1");
    const duplicate = buyAndPlaceItem(200, first.nextState!, "sheep", "1-1");
    expect(duplicate.ok).toBe(false);
  });

  it("respektiert das Tier-Limit pro Stall-Stufe und schaltet es per Upgrade frei", () => {
    let farm = createEmptyFarmState();
    expect(getMaxAnimals(farm)).toBe(4);

    // 4 Hühner kaufen -> Stall voll
    for (let i = 0; i < 4; i++) {
      const res = buyAndPlaceItem(500, farm, "chicken", `0-${i}`);
      expect(res.ok).toBe(true);
      farm = res.nextState!;
    }
    expect(countFarmAnimals(farm)).toBe(4);

    // 5. Tier wird blockiert, Deko bleibt aber erlaubt!
    expect(buyAndPlaceItem(500, farm, "sheep", "1-0").ok).toBe(false);
    expect(buyAndPlaceItem(500, farm, "flowers", "1-0").ok).toBe(true);

    // Stall auf Stufe 2 upgraden -> jetzt Platz für 8 Tiere & Klarinetten-Kuh
    const up = upgradeBarn(500, farm);
    expect(up.ok).toBe(true);
    expect(up.nextState!.barnLevel).toBe(2);
    expect(getMaxAnimals(up.nextState!)).toBe(8);

    const cow = buyAndPlaceItem(500, up.nextState!, "cow", "1-1");
    expect(cow.ok).toBe(true);
  });

  it("erstattet beim Entfernen 50% der XP zurück und unterstützt Scheunen-Bühne", () => {
    const farm = createEmptyFarmState();
    const bought = buyAndPlaceItem(300, farm, "pig", "2-2").nextState!; // 50 XP
    const sold = sellTileItem(bought, "2-2");
    expect(sold.ok).toBe(true);
    expect(sold.nextState!.xpSpent).toBe(25); // 25 XP zurückerstattet
    expect(sold.nextState!.tiles["2-2"]).toBeUndefined();

    const stage = buyBarnStage(300, sold.nextState!);
    expect(stage.ok).toBe(true);
    expect(stage.nextState!.hasStage).toBe(true);
  });

  it("normalisiert unbekannte oder leere Alt-Daten defensiv zu einer gültigen Farm", () => {
    const normalized = normalizeFarmState({
      barnLevel: 99,
      xpSpent: -10,
      tiles: {
        "0-0": { itemId: "chicken" },
        "0-1": { itemId: "non_existent_unicorn" },
      },
    });
    expect(normalized.barnLevel).toBe(1);
    expect(normalized.xpSpent).toBe(0);
    expect(Object.keys(normalized.tiles)).toEqual(["0-0"]);
  });

  it("sperrt Band-Meilenstein-Tiere unterhalb von minBandXp und gibt sie danach frei", () => {
    const farm = createEmptyFarmState();

    // Groove-Alpaka braucht 400 Band-XP -> bei 350 Band-XP gesperrt
    const blocked = buyAndPlaceItem(100, farm, "alpaca", "0-0", 350);
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toContain("Band-XP");

    // Ab 400 Band-XP freigeschaltet und ab Stall-Stufe 1 kaufbar
    const unlocked = buyAndPlaceItem(100, farm, "alpaca", "0-0", 400);
    expect(unlocked.ok).toBe(true);
    expect(unlocked.nextState!.tiles["0-0"].itemId).toBe("alpaca");
    expect(unlocked.nextState!.xpSpent).toBe(45);

    // #Hashtag-Einhorn braucht 2500 Band-XP
    expect(buyAndPlaceItem(300, farm, "unicorn", "0-1", 2499).ok).toBe(false);
    expect(buyAndPlaceItem(300, farm, "unicorn", "0-1", 2500).ok).toBe(true);
  });

  it("ermittelt neu freigeschaltete Tiere exakt beim Überschreiten der Band-Meilensteine", () => {
    expect(
      getNewlyUnlockedBandAnimals(380, 410).map((a) => a.id)
    ).toEqual(["alpaca"]);
    expect(getNewlyUnlockedBandAnimals(400, 450)).toEqual([]);
    expect(
      getNewlyUnlockedBandAnimals(350, 850).map((a) => a.id)
    ).toEqual(["alpaca", "owl"]);
    expect(
      getNewlyUnlockedBandAnimals(2400, 2500).map((a) => a.id)
    ).toEqual(["unicorn"]);
  });

  it("liefert jeweils das nächste noch gesperrte Band-Meilenstein-Tier", () => {
    expect(getBandMilestoneAnimals().map((a) => a.id)).toEqual([
      "alpaca",
      "owl",
      "flamingo",
      "lion",
      "unicorn",
    ]);
    expect(getNextLockedBandAnimal(0)?.id).toBe("alpaca");
    expect(getNextLockedBandAnimal(400)?.id).toBe("owl");
    expect(getNextLockedBandAnimal(800)?.id).toBe("flamingo");
    expect(getNextLockedBandAnimal(1500)?.id).toBe("lion");
    expect(getNextLockedBandAnimal(2000)?.id).toBe("unicorn");
    expect(getNextLockedBandAnimal(2500)).toBeNull();
  });
});
