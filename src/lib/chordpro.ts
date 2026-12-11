const SHARP_SCALE = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

const FLAT_TO_SHARP: Record<string, string> = {
  Db: "C#",
  Eb: "D#",
  Gb: "F#",
  Ab: "G#",
  Bb: "A#",
  H: "B",
};

const FLAT_SCALE = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
];

function transposeNote(note: string, semitones: number, preferFlats = false): string {
  const normalized = FLAT_TO_SHARP[note] ?? note;
  const idx = SHARP_SCALE.indexOf(normalized);
  if (idx === -1) return note;
  const nextIdx = ((idx + semitones) % 12 + 12) % 12;
  return preferFlats ? FLAT_SCALE[nextIdx] : SHARP_SCALE[nextIdx];
}

export function transposeChord(chord: string, semitones: number): string {
  if (semitones === 0) return chord;
  const preferFlats = chord.includes("b") && !chord.includes("#");
  // Unterstützt Akkorde wie Am7, F#m, G/B, Bbmaj7, Dsus4
  return chord.replace(/^([A-GH][#b]?)([^/]*)(\/([A-GH][#b]?))?$/, (_, root, quality, _slash, bass) => {
    const newRoot = transposeNote(root, semitones, preferFlats);
    const newBass = bass ? `/${transposeNote(bass, semitones, preferFlats)}` : "";
    return `${newRoot}${quality ?? ""}${newBass}`;
  });
}

export interface ChordToken {
  chord?: string;
  lyric: string;
}

export function hasChordProMarkup(text: string): boolean {
  return /\[[A-GH][#b]?[^\]]*\]/.test(text);
}

/**
 * Parst eine einzelne Zeile im ChordPro-Format (z. B. "[G]Wir stehen [D]hier im [Em]Licht")
 * in Tokens, die sauber mit Akkord über dem Text gerendert werden können.
 */
export function parseChordProLine(line: string, semitones = 0): ChordToken[] {
  const regex = /\[([^\]]+)\]/g;
  const tokens: ChordToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      const precedingText = line.slice(lastIndex, match.index);
      if (tokens.length === 0) {
        tokens.push({ lyric: precedingText });
      } else {
        tokens[tokens.length - 1].lyric += precedingText;
      }
    }
    tokens.push({
      chord: transposeChord(match[1].trim(), semitones),
      lyric: "",
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    const remaining = line.slice(lastIndex);
    if (tokens.length === 0) {
      tokens.push({ lyric: remaining });
    } else {
      tokens[tokens.length - 1].lyric += remaining;
    }
  }

  if (tokens.length === 0) {
    tokens.push({ lyric: "" });
  }

  return tokens;
}
