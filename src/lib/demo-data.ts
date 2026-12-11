import type { SongLabState } from "@/types/songlab";
import { DEFAULT_BAND_REWARDS } from "@/lib/rewards";

// Kleines, gültiges MusicXML-Beispiel (Klarinetten-/Viola-Melodie in G-Dur) für den direkten Browser-Notenviewer
export const SAMPLE_MUSICXML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="3.1">
  <work><work-title>Lichter über Stötteritz (Melodie-Idee)</work-title></work>
  <part-list>
    <score-part id="P1"><part-name>Klarinette / Viola</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>2</divisions>
        <key><fifths>1</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <clef><sign>G</sign><line>2</line></clef>
      </attributes>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note>
      <note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note>
      <note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><type>quarter</type></note>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><type>quarter</type></note>
    </measure>
    <measure number="2">
      <note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>half</type></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note>
    </measure>
    <measure number="3">
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note>
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note>
      <note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>2</duration><type>quarter</type></note>
    </measure>
    <measure number="4">
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>8</duration><type>whole</type></note>
    </measure>
  </part>
</score-partwise>`;

export function createInitialDemoState(): SongLabState {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  return {
    settings: {
      bandName: "#Hashtag",
      inviteCode:
        process.env.NEXT_PUBLIC_DEFAULT_INVITE_CODE || "HASHTAG-LEIPZIG",
      epTitle: "Stötteritz Sessions",
      epCoverStyle: "vinyl_amber",
    },
    profiles: [
      {
        id: "user-admin",
        displayName: "Christian",
        email: "christian@hashtag-band.de",
        role: "admin",
        instruments: ["E-Gitarre", "Songwriting / Text"],
        avatarColor: "#f59e0b",
        xp: 185,
        badges: ["spark_starter", "team_player", "wordsmith"],
        emailNotifications: true,
        onboardingState: { status: "completed", currentStep: 5 },
        farmState: {
          xpSpent: 55,
          barnLevel: 1,
          hasStage: false,
          tiles: {
            "1-1": { itemId: "chicken", placedAt: hoursAgo(20) },
            "2-3": { itemId: "sheep", placedAt: hoursAgo(12) },
          },
        },
        flairState: {
          xpSpent: 50,
          unlockedThemes: ["studio_amber"],
          activeTheme: "studio_amber",
          unlockedTitles: [],
          activeTitle: null,
          unlockedFrames: ["none"],
          activeFrame: "none",
          unlockedKudos: [],
        },
        createdAt: hoursAgo(240),
      },
      {
        id: "user-lisa",
        displayName: "Lisa",
        email: "lisa@hashtag-band.de",
        role: "admin",
        instruments: ["Gesang", "Keyboard / Piano", "Songwriting / Text"],
        avatarColor: "#ec4899",
        xp: 210,
        badges: ["spark_starter", "bridge_builder", "wordsmith", "polish_pro"],
        emailNotifications: true,
        onboardingState: { status: "completed", currentStep: 5 },
        farmState: {
          xpSpent: 150,
          barnLevel: 2,
          hasStage: false,
          tiles: {
            "1-2": { itemId: "cow", placedAt: hoursAgo(15) },
            "3-1": { itemId: "flowers", placedAt: hoursAgo(10) },
          },
        },
        flairState: {
          xpSpent: 30,
          unlockedThemes: ["studio_amber"],
          activeTheme: "studio_amber",
          unlockedTitles: ["Refrain-Architekt"],
          activeTitle: "Refrain-Architekt",
          unlockedFrames: ["none"],
          activeFrame: "none",
          unlockedKudos: [],
        },
        createdAt: hoursAgo(238),
      },
      {
        id: "user-mia",
        displayName: "Mia",
        email: "mia@hashtag-band.de",
        role: "member",
        instruments: ["Klarinette", "Gesang"],
        avatarColor: "#06b6d4",
        xp: 120,
        badges: ["sheet_wizard", "team_player"],
        emailNotifications: true,
        onboardingState: { status: "paused", currentStep: 2 },
        createdAt: hoursAgo(200),
      },
      {
        id: "user-jonas",
        displayName: "Jonas",
        email: "jonas@hashtag-band.de",
        role: "member",
        instruments: ["Schlagzeug", "Bass"],
        avatarColor: "#10b981",
        xp: 95,
        badges: ["voice_memo_hero", "polish_pro"],
        emailNotifications: false,
        onboardingState: { status: "completed", currentStep: 5 },
        createdAt: hoursAgo(190),
      },
      {
        id: "user-hannah",
        displayName: "Hannah",
        email: "hannah@hashtag-band.de",
        role: "member",
        instruments: ["Viola"],
        avatarColor: "#8b5cf6",
        xp: 80,
        badges: ["team_player"],
        emailNotifications: true,
        onboardingState: { status: "not_started", currentStep: 0 },
        createdAt: hoursAgo(180),
      },
    ],
    songs: [
      {
        id: "song-1",
        title: "Lichter über Stötteritz",
        idea: "Ein ehrlicher, hoffnungsvoller Pop-Rock-Song über Gemeinschaft, Zweifel und den Moment, wenn es abends hell wird. Startet ganz intim mit Piano & Viola und geht im Refrain richtig auf.",
        status: "in_progress",
        genres: ["Pop", "Indie-Rock"],
        vibes: ["hoffnungsvoll", "intim", "druckvoll"],
        musicalKey: "G-Dur",
        bpm: 118,
        notes:
          "Referenz-Feeling: Revolverheld trifft moderne Gemeindeband. Im 2. Refrain könnten Klarinette und Viola zusammen die Gegenmelodie spielen!",
        createdBy: "user-lisa",
        createdAt: hoursAgo(72),
        updatedAt: hoursAgo(3),
      },
      {
        id: "song-2",
        title: "Laut genug für morgen",
        idea: "Tanzbarer FolkRock-Opener fürs Sommerkonzert! Treibender Beat, akustische Gitarre, Mitsing-Refrain für alle.",
        status: "rehearsal_ready",
        genres: ["FolkRock", "Pop"],
        vibes: ["tanzbar", "sommerlich", "ehrlich"],
        musicalKey: "D-Dur",
        bpm: 128,
        notes:
          "Für die nächste Probe: Intro 4 Takte nur Drums + Akustik-Gitarre, dann voller Einsatz.",
        createdBy: "user-admin",
        createdAt: hoursAgo(120),
        updatedAt: hoursAgo(12),
      },
      {
        id: "song-3",
        title: "Zwischen den Zeilen (Arbeitstitel)",
        idea: "Nur ein erster Funke: Eine ruhige Ballade über das Zuhören, wenn Worte mal nicht reichen.",
        status: "spark",
        genres: ["Ballade", "Akustik"],
        vibes: ["nachdenklich", "intim"],
        musicalKey: "Em",
        bpm: 76,
        notes: "Braucht noch Strophen und eine erste Melodie-Idee!",
        createdBy: "user-mia",
        createdAt: hoursAgo(20),
        updatedAt: hoursAgo(18),
      },
    ],
    sections: [
      {
        id: "sec-1",
        songId: "song-1",
        sectionType: "intro",
        label: "Intro",
        content: "[G]  [D/F#]  [Em7]  [Cadd9]\n(Ruhiges Piano, Viola setzt im 3. Takt ein)",
        position: 0,
        updatedBy: "user-lisa",
        updatedAt: hoursAgo(70),
      },
      {
        id: "sec-2",
        songId: "song-1",
        sectionType: "verse",
        label: "Strophe 1",
        content:
          "[G]Die Straßen leer, der Kopf noch [D]voll von gestern,\n[Em]wir suchen Halt im grauen [C]Alltagslärm.\n[G]Doch in den Fenstern brennen [D]kleine Lichter,\n[Em]sie holen uns zurück, gar [C]nicht so fern.",
        position: 1,
        updatedBy: "user-admin",
        updatedAt: hoursAgo(24),
      },
      {
        id: "sec-3",
        songId: "song-1",
        sectionType: "chorus",
        label: "Refrain",
        content:
          "[G]Wir machen Lichter an, [D]über Stötteritz,\n[Em]wenn keiner weiterweiß, [C]teilen wir das Stück.\n[G]Nicht perfekt, doch echt, [D]und laut genug zum Glauben,\n[Em]dass wir zusammen [C]mehr sind als wir sehen.",
        position: 2,
        updatedBy: "user-lisa",
        updatedAt: hoursAgo(10),
      },
      {
        id: "sec-4",
        songId: "song-1",
        sectionType: "bridge",
        label: "Bridge",
        content:
          "[Am]Und wenn der Wind sich dreht, [Em]bleiben wir stehen,\n[C]weil wir einander [D]nicht verloren gehen.",
        position: 3,
        updatedBy: "user-lisa",
        updatedAt: hoursAgo(4),
      },
      {
        id: "sec-5",
        songId: "song-2",
        sectionType: "verse",
        label: "Strophe 1",
        content:
          "[D]Kabel raus, die Türen auf, der [A]Sommer ruft uns zu,\n[Bm]wir lassen alle Zweifel [G]einfach mal in Ruh.",
        position: 0,
        updatedBy: "user-admin",
        updatedAt: hoursAgo(48),
      },
      {
        id: "sec-6",
        songId: "song-2",
        sectionType: "chorus",
        label: "Refrain",
        content:
          "[D]Wir sind laut genug für [A]morgen, hell genug für [Bm]heut,\n[G]jeder Ton ein Zeichen, das die [A]Herzen neu erfreut!",
        position: 1,
        updatedBy: "user-admin",
        updatedAt: hoursAgo(30),
      },
      {
        id: "sec-7",
        songId: "song-3",
        sectionType: "chorus",
        label: "Refrain (Fragment)",
        content:
          "[Em]Zwischen den Zeilen liegt [C]mehr als ein Wort,\n[G]manchmal trägt Stille uns [D]einfach mit fort...",
        position: 0,
        updatedBy: "user-mia",
        updatedAt: hoursAgo(18),
      },
    ],
    versions: [
      {
        id: "ver-1",
        sectionId: "sec-2",
        songId: "song-1",
        versionNumber: 1,
        content:
          "[G]Die Straßen leer, der Kopf noch [D]schwer von gestern,\n[Em]wir laufen stumm durch diesen [C]Alltagslärm.\n[G]Doch irgendwo da brennen [D]kleine Lichter,\n[Em]sie zeigen uns den Weg, gar [C]nicht so fern.",
        changeNote: "Erster Entwurf für Strophe 1",
        createdBy: "user-lisa",
        createdAt: hoursAgo(70),
      },
      {
        id: "ver-2",
        sectionId: "sec-2",
        songId: "song-1",
        versionNumber: 2,
        content:
          "[G]Die Straßen leer, der Kopf noch [D]voll von gestern,\n[Em]wir suchen Halt im grauen [C]Alltagslärm.\n[G]Doch in den Fenstern brennen [D]kleine Lichter,\n[Em]sie holen uns zurück, gar [C]nicht so fern.",
        changeNote: "Bildhafter gemacht ('in den Fenstern') & runder zum Singen",
        createdBy: "user-admin",
        createdAt: hoursAgo(24),
      },
      {
        id: "ver-3",
        sectionId: "sec-3",
        songId: "song-1",
        versionNumber: 1,
        content:
          "[G]Wir machen Lichter an, [D]über Stötteritz,\n[Em]wenn keiner weiterweiß, [C]teilen wir das Stück.\n[G]Nicht perfekt, doch echt, [D]und laut genug zum Glauben,\n[Em]dass wir zusammen [C]mehr sind als wir sehen.",
        changeNote: "Refrain-Entwurf",
        createdBy: "user-lisa",
        createdAt: hoursAgo(10),
      },
    ],
    comments: [
      {
        id: "com-1",
        songId: "song-1",
        sectionId: "sec-3",
        authorId: "user-hannah",
        body: "Mega starker Refrain! Ich könnte ab der 3. Zeile mit der Viola eine hohe Liegestimme spielen.",
        isSuggestion: false,
        accepted: false,
        createdAt: hoursAgo(6),
      },
      {
        id: "com-2",
        songId: "song-1",
        sectionId: "sec-4",
        authorId: "user-mia",
        body: "Vorschlag für etwas mehr Spannung am Ende der Bridge vor dem letzten Refrain:",
        isSuggestion: true,
        suggestedContent:
          "[Am]Und wenn der Wind sich dreht, [Em]bleiben wir stehen,\n[C]wir halten fest, bis wir [D]den Morgen sehen!",
        accepted: false,
        createdAt: hoursAgo(3),
      },
    ],
    media: [
      {
        id: "media-1",
        songId: "song-1",
        sectionId: "sec-3",
        title: "Klarinetten- & Viola-Gegenmelodie (Noten)",
        fileType: "musicxml",
        mimeType: "application/vnd.recordare.musicxml+xml",
        url: "",
        textContent: SAMPLE_MUSICXML,
        instruments: ["Klarinette", "Viola"],
        uploadedBy: "user-mia",
        createdAt: hoursAgo(8),
      },
      {
        id: "media-2",
        songId: "song-1",
        sectionId: "sec-1",
        title: "Arrangement-Notizen für die Probe",
        fileType: "text",
        mimeType: "text/plain",
        url: "",
        textContent:
          "Dynamik-Idee:\n- Intro: Piano + Viola ganz leise\n- Strophe 1: Nur Gesang, Piano, leichtes Hi-Hat\n- Refrain 1: Alle rein, E-Gitarre mit offenen Akkorden\n- Bridge: Halftime-Groove auf den Toms, dann Steigerung!",
        instruments: ["Schlagzeug", "Keyboard / Piano", "Viola"],
        uploadedBy: "user-jonas",
        createdAt: hoursAgo(5),
      },
    ],
    audioMarkers: [],
    quests: [
      {
        id: "quest-1",
        songId: "song-1",
        title: "Gesucht: 2. Strophe schreiben",
        description:
          "Wir haben Strophe 1 & Refrain, aber noch keine 2. Strophe. Gerne auch erstmal nur 2 Zeilen als Fragment!",
        xpReward: 40,
        instrumentTag: "Songwriting / Text",
        status: "open",
        createdBy: "user-lisa",
        createdAt: hoursAgo(14),
      },
      {
        id: "quest-2",
        songId: "song-1",
        title: "Groove-Idee für den Übergang in die Bridge",
        description:
          "Eine kurze Handy-Sprachmemo vom Schlagzeug oder Bass würde total helfen.",
        xpReward: 30,
        instrumentTag: "Schlagzeug",
        status: "open",
        createdBy: "user-admin",
        createdAt: hoursAgo(9),
      },
      {
        id: "quest-3",
        songId: "song-3",
        title: "Erste Strophe für 'Zwischen den Zeilen'",
        description: "Wer hat Lust, auf Mias Refrain-Fragment aufzubauen?",
        xpReward: 35,
        instrumentTag: "Songwriting / Text",
        status: "open",
        createdBy: "user-mia",
        createdAt: hoursAgo(18),
      },
    ],
    kudos: [
      {
        id: "kudo-1",
        songId: "song-1",
        targetType: "section",
        targetId: "sec-3",
        kind: "goosebumps",
        fromUserId: "user-hannah",
        toUserId: "user-lisa",
        createdAt: hoursAgo(6),
      },
      {
        id: "kudo-2",
        songId: "song-1",
        targetType: "section",
        targetId: "sec-2",
        kind: "fire_line",
        fromUserId: "user-lisa",
        toUserId: "user-admin",
        createdAt: hoursAgo(20),
      },
    ],
    activities: [
      {
        id: "act-1",
        songId: "song-1",
        actorId: "user-mia",
        actionType: "suggestion",
        summary: "hat einen Textvorschlag für die Bridge in „Lichter über Stötteritz“ gemacht",
        xpAwarded: 10,
        createdAt: hoursAgo(3),
      },
      {
        id: "act-2",
        songId: "song-1",
        actorId: "user-jonas",
        actionType: "media",
        summary: "hat Arrangement-Notizen zu „Lichter über Stötteritz“ hinzugefügt",
        xpAwarded: 25,
        createdAt: hoursAgo(5),
      },
      {
        id: "act-3",
        songId: "song-1",
        actorId: "user-mia",
        actionType: "media",
        summary: "hat Klarinetten- & Viola-Noten (MusicXML) hochgeladen",
        xpAwarded: 25,
        createdAt: hoursAgo(8),
      },
      {
        id: "act-4",
        songId: "song-3",
        actorId: "user-mia",
        actionType: "song_created",
        summary: "hat eine neue Song-Idee gestartet: „Zwischen den Zeilen“",
        xpAwarded: 40,
        createdAt: hoursAgo(20),
      },
    ],
    bandRewards: DEFAULT_BAND_REWARDS.map((r) => ({ ...r })),
    rewardRedemptions: [
      {
        id: "red-1",
        rewardId: DEFAULT_BAND_REWARDS[0].id,
        rewardTitle: DEFAULT_BAND_REWARDS[0].title,
        rewardEmoji: DEFAULT_BAND_REWARDS[0].emoji,
        xpCost: DEFAULT_BAND_REWARDS[0].xpCost,
        redeemedBy: "user-admin",
        status: "pending",
        note: "Für die nächste Probe: Ein frischer Pop-Rock-Track zum Warmwerden!",
        createdAt: hoursAgo(6),
      },
    ],
  };
}
