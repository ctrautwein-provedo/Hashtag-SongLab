import { describe, it, expect } from "vitest";
import {
  hasChordProMarkup,
  parseChordProLine,
  transposeChord,
} from "@/lib/chordpro";

describe("ChordPro Parser & Transposer", () => {
  it("erkennt ChordPro-Akkorde im Text und unterscheidet reinen Text", () => {
    expect(hasChordProMarkup("Nur normaler Songtext ohne Akkorde")).toBe(false);
    expect(hasChordProMarkup("[G]Wir stehen [D]hier im [Em]Licht")).toBe(true);
    expect(hasChordProMarkup("[F#m7]Refrain [Cadd9]")).toBe(true);
  });

  it("transponiert Dur-, Moll-, Sept- und Slash-Akkorde korrekt", () => {
    // Klarinette in B: +2 Halbtöne
    expect(transposeChord("G", 2)).toBe("A");
    expect(transposeChord("D/F#", 2)).toBe("E/G#");
    expect(transposeChord("Em7", 2)).toBe("F#m7");
    expect(transposeChord("Cadd9", 2)).toBe("Dadd9");

    // Negative Transponierung und Oktav-Umbruch
    expect(transposeChord("C", -1)).toBe("B");
    expect(transposeChord("A", 3)).toBe("C");

    // Flats bleiben bevorzugt Flats
    expect(transposeChord("Bb", 2)).toBe("C");
    expect(transposeChord("Eb", -2)).toBe("Db");

    // Deutsche H-Notation wird unterstützt
    expect(transposeChord("H", 1)).toBe("C");

    // 0 Halbtöne lässt Akkord unverändert
    expect(transposeChord("G#m7/B", 0)).toBe("G#m7/B");
  });

  it("parst gemischte ChordPro-Zeilen sauber in Tokens", () => {
    const tokens = parseChordProLine("Hey [G]Lichter über [D/F#]Stötteritz", 2);
    expect(tokens).toEqual([
      { lyric: "Hey " },
      { chord: "A", lyric: "Lichter über " },
      { chord: "E/G#", lyric: "Stötteritz" },
    ]);
  });

  it("parst reine Textzeilen und leere Zeilen ohne Fehler", () => {
    expect(parseChordProLine("Einfache Zeile", 0)).toEqual([
      { lyric: "Einfache Zeile" },
    ]);
    expect(parseChordProLine("", 0)).toEqual([{ lyric: "" }]);
  });
});
