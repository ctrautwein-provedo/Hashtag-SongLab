import { describe, it, expect } from "vitest";
import { stripMarkdown } from "@/lib/markdown";

describe("stripMarkdown", () => {
  it("entfernt Überschriften, Fett/Kursiv, Listen, Zitate und behält Link-Texte", () => {
    const md = [
      "## Leitidee",
      "Ein **ehrlicher** und *hoffnungsvoller* Song.",
      "> Wir machen Lichter an",
      "- [x] Strophe 1 fertig",
      "- Klarinette im Refrain",
      "Referenz: [Revolverheld Live](https://example.com/video)",
    ].join("\n");

    const plain = stripMarkdown(md);
    expect(plain).not.toContain("##");
    expect(plain).not.toContain("**");
    expect(plain).not.toContain("https://");
    expect(plain).toContain("Leitidee");
    expect(plain).toContain("ehrlicher");
    expect(plain).toContain("hoffnungsvoller");
    expect(plain).toContain("Revolverheld Live");
  });

  it("gibt bei leerem String einen leeren String zurück", () => {
    expect(stripMarkdown("")).toBe("");
  });
});
