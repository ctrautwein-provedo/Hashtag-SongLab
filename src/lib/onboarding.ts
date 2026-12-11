import type { OnboardingState, OnboardingStatus } from "@/types/songlab";

export interface HelpWizardStep {
  id: string;
  emoji: string;
  badge: string;
  title: string;
  subtitle: string;
  highlights: { title: string; text: string }[];
  tip: string;
}

/**
 * 6 knackige Schritte für alle Bandmitglieder (bewusst ohne das Farm-Spiel).
 */
export const HELP_WIZARD_STEPS: HelpWizardStep[] = [
  {
    id: "welcome",
    emoji: "🎸",
    badge: "Willkommen",
    title: "Willkommen im #Hashtag SongLab!",
    subtitle:
      "Hier schreiben wir unsere Songs gemeinsam – egal ob du eine komplette Strophe, eine kurze Gesangsmelodie oder einfach eine gute Idee hast.",
    highlights: [
      {
        title: "Kein Druck, nur Teamarbeit",
        text: "Auch ein einzelner Satz, ein Akkord-Einfall oder eine 10-Sekunden-Sprachmemo ist ein super Startpunkt.",
      },
      {
        title: "Jederzeit pausierbar",
        text: "Du kannst diese Einführung jederzeit abbrechen und später über das ?-Symbol oben rechts genau hier weitermachen.",
      },
    ],
    tip: "Tipp: Trag in deinem Profil deine Instrumente ein, damit alle wissen, wer Klarinette, Viola, Gitarre, Keys, Bass, Drums oder Gesang beisteuert.",
  },
  {
    id: "board",
    emoji: "📋",
    badge: "Übersicht",
    title: "Das Song-Board & die 4 Phasen",
    subtitle:
      "Auf der Startseite siehst du sofort, an welchen Songs die Band gerade arbeitet und wie weit sie sind.",
    highlights: [
      {
        title: "💡 Funke → ✍️ Im Bau → 🎸 Probenreif → 🎤 Live-Ready",
        text: "Filtere nach Status oder suche nach Titel, Genre und Stimmung, um schnell den passenden Song zu finden.",
      },
      {
        title: "Was ist neu? & Band-Link teilen",
        text: "Rechts siehst du die neuesten Aktivitäten der Band. In jedem Song kannst du mit 1 Klick einen Link für eure Bandgruppe kopieren.",
      },
    ],
    tip: "Tipp: Schau zuerst in die offenen Band-Quests rechts auf dem Board – dort wird gerade konkret Hilfe gesucht!",
  },
  {
    id: "create-song",
    emoji: "💡",
    badge: "Neue Idee",
    title: "Eine neue Song-Idee starten",
    subtitle:
      "Klicke auf „Neue Song-Idee starten“, um einen Funken mit der ganzen Band zu teilen.",
    highlights: [
      {
        title: "Formatierbare Beschreibung & Notizen",
        text: "Nutze die Toolbar für Fett, Kursiv, Listen, Checklisten, Zitate oder Links zu Referenz-Songs.",
      },
      {
        title: "Musikstil, Stimmung, Tonart & BPM",
        text: "Mit Tags wie Pop, FolkRock, tanzbar oder intim wissen alle sofort, wie sich der Song anfühlen soll.",
      },
    ],
    tip: "Tipp: Den gesamten Steckbrief (inkl. Genre & Stimmung) kannst du später im Song jederzeit über das Stift-Symbol anpassen.",
  },
  {
    id: "lyrics-chordpro",
    emoji: "✍️",
    badge: "Text & Akkorde",
    title: "Bausteine, Versionierung & ChordPro",
    subtitle:
      "Songs bestehen aus verschiebbaren Bausteinen: Intro, Strophe, Pre-Chorus, Refrain, Bridge, Outro & Instrumental.",
    highlights: [
      {
        title: "Sicher versioniert + Text-Alternativen",
        text: "Jede Änderung speichert automatisch eine neue Version mit farblichem Diff & 1-Klick-Wiederherstellen. Oder schlage erst eine Text-Alternative als Kommentar vor!",
      },
      {
        title: "Optionales ChordPro & Transponieren",
        text: "Schreibe einfach normalen Text – oder setze Akkorde in eckige Klammern wie [G]Hallo [D]Welt. Mit einem Klick lässt sich alles transponieren (inkl. 🎷 Klarinette in B +2).",
      },
    ],
    tip: "Tipp: Niemand muss Angst haben, etwas kaputtzumachen – ältere Textversionen lassen sich jederzeit wiederherstellen.",
  },
  {
    id: "media-hub",
    emoji: "🎙️",
    badge: "Musik & Noten",
    title: "Musik-Ideen, Sprachmemo & Noten",
    subtitle:
      "Im Tab „Musik-Ideen & Noten“ sammelt ihr alle musikalischen Bausteine direkt am Song.",
    highlights: [
      {
        title: "Direkt im Browser aufnehmen oder hochladen",
        text: "Nimm eine Gesangs- oder Instrumenten-Idee direkt per Mikrofon auf oder lade MP3/M4A/WAV, PDF, Text und MusicXML hoch.",
      },
      {
        title: "Wellenform-Marker & Noten-Viewer",
        text: "Pinne Zeitstempel-Kommentare direkt an bestimmte Sekunden im Audio (z. B. „bei 0:24 genial!“) und schau dir MusicXML-Noten ohne Zusatzprogramm an.",
      },
    ],
    tip: "Tipp: Ordne deine Datei einem Song-Teil (z. B. Refrain) und deinen Instrumenten zu, damit die Band sie sofort einordnen kann.",
  },
  {
    id: "quests-kudos",
    emoji: "🏆",
    badge: "Gemeinsam wachsen",
    title: "Quests, Kudos & Album-Credits",
    subtitle:
      "Zusammenarbeit wird belohnt – kooperativ und ohne Konkurrenzdruck.",
    highlights: [
      {
        title: "Band-Quests & Kudos",
        text: "Pinne offene Hilferufe („Gesucht: 2. Strophe“) und verteile Wertschätzung mit 🔥 Starke Zeile, 🎸 Fetter Groove oder 🎻 Gänsehaut.",
      },
      {
        title: "Band-Level, Abzeichen & Album-Credits",
        text: "Jeder Beitrag füllt das gemeinsame Band-Level, schaltet charmante Abzeichen frei und trägt dich automatisch in die Song-Credits ein.",
      },
    ],
    tip: "Viel Spaß beim Songwriting – es gibt hier übrigens noch das ein oder andere Extra in der App zu entdecken 😉",
  },
];

export const TOTAL_WIZARD_STEPS = HELP_WIZARD_STEPS.length;

export function createInitialOnboardingState(): OnboardingState {
  return {
    status: "not_started",
    currentStep: 0,
  };
}

export function normalizeOnboardingState(raw: unknown): OnboardingState {
  if (!raw || typeof raw !== "object") {
    return createInitialOnboardingState();
  }
  const obj = raw as Record<string, unknown>;
  const rawStatus = obj.status;
  const status: OnboardingStatus =
    rawStatus === "paused" || rawStatus === "completed"
      ? rawStatus
      : "not_started";
  const rawStep = obj.currentStep ?? obj.current_step;
  const parsedStep =
    typeof rawStep === "number" && Number.isFinite(rawStep)
      ? Math.floor(rawStep)
      : 0;
  const currentStep = Math.max(
    0,
    Math.min(TOTAL_WIZARD_STEPS - 1, parsedStep)
  );
  return { status, currentStep };
}

export function shouldAutoStartOnboarding(state: OnboardingState): boolean {
  return state.status === "not_started";
}

export function goToNextStep(state: OnboardingState): OnboardingState {
  if (state.currentStep >= TOTAL_WIZARD_STEPS - 1) {
    return { status: "completed", currentStep: TOTAL_WIZARD_STEPS - 1 };
  }
  return {
    status: state.status === "completed" ? "completed" : "paused",
    currentStep: state.currentStep + 1,
  };
}

export function goToPrevStep(state: OnboardingState): OnboardingState {
  return {
    ...state,
    currentStep: Math.max(0, state.currentStep - 1),
  };
}

export function pauseOnboarding(step: number): OnboardingState {
  return {
    status: "paused",
    currentStep: Math.max(0, Math.min(TOTAL_WIZARD_STEPS - 1, step)),
  };
}

export function completeOnboarding(): OnboardingState {
  return {
    status: "completed",
    currentStep: TOTAL_WIZARD_STEPS - 1,
  };
}

export function restartOnboarding(): OnboardingState {
  return {
    status: "paused",
    currentStep: 0,
  };
}
