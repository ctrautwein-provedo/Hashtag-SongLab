import { describe, it, expect } from "vitest";
import JSZip from "jszip";
import { createInitialDemoState } from "@/lib/demo-data";
import { createBackupZip, inspectBackupZip } from "@/lib/backup/archive";

describe("Backup ZIP-Archiv & Dateistruktur-Resilienz", () => {
  it("erstellt ein vollständiges ZIP-Backup und verifiziert SHA-256 beim Restore", async () => {
    const state = createInitialDemoState();
    const admin = state.profiles[0];

    const { blob, filename, manifest } = await createBackupZip(
      state,
      admin,
      "demo",
      "Test-Backup"
    );

    expect(filename).toMatch(/^hashtag-songlab-backup-.*\.zip$/);
    expect(manifest.stats.songs).toBe(state.songs.length);
    expect(Object.keys(manifest.fileIndex).length).toBe(state.media.length);

    const preview = await inspectBackupZip(blob, filename, admin.id);
    expect(preview.integrityVerified).toBe(true);
    expect(preview.warnings).toHaveLength(0);
    expect(preview.migratedState.songs).toHaveLength(state.songs.length);
    expect(Object.keys(preview.resolvedFiles)).toHaveLength(state.media.length);
  });

  it("erkennt manipulierte database.json über die SHA-256-Prüfsumme", async () => {
    const state = createInitialDemoState();
    const admin = state.profiles[0];
    const { blob, filename } = await createBackupZip(state, admin, "demo");

    // ZIP manipulieren ohne manifest.json anzupassen
    const zip = await JSZip.loadAsync(blob);
    const dbText = await zip.file("database.json")!.async("string");
    zip.file("database.json", dbText.replace("Lichter über Stötteritz", "Manipuliert"));
    const tamperedBlob = await zip.generateAsync({ type: "blob" });

    const preview = await inspectBackupZip(tamperedBlob, filename, admin.id);
    expect(preview.integrityVerified).toBe(false);
    expect(preview.warnings.some((w) => w.includes("SHA-256"))).toBe(true);
  });

  it("findet Dateien im ZIP auch bei geänderter Ordnerstruktur und fehlendem Manifest", async () => {
    const zip = new JSZip();
    const db = {
      profiles: [{ id: "u1", displayName: "Admin", email: "a@b.de", role: "admin" }],
      songs: [{ id: "s1", title: "Test-Song", createdBy: "u1" }],
      media: [
        {
          id: "media-xyz-99",
          songId: "s1",
          sectionId: null,
          title: "Notenblatt",
          fileType: "text",
          mimeType: "text/plain",
          url: "",
          instruments: ["Klarinette"],
          uploadedBy: "u1",
        },
      ],
    };

    zip.file("database.json", JSON.stringify(db));
    // Absichtlich völlig anderer Ordnerpfad und kein manifest.json!
    zip.file("old_storage_v0/media-xyz-99_notizen.txt", "Klarinette spielt in B!");
    const legacyBlob = await zip.generateAsync({ type: "blob" });

    const preview = await inspectBackupZip(legacyBlob, "legacy.zip", "u1");
    expect(preview.resolvedFiles["media-xyz-99"]).toBeDefined();
    expect(preview.migratedState.media[0].textContent).toBe(
      "Klarinette spielt in B!"
    );
    expect(preview.warnings.some((w) => w.includes("manifest.json fehlt"))).toBe(
      true
    );
  });
});
