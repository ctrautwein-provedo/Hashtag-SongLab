import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import {
  CURRENT_SCHEMA_VERSION,
  MAX_STORED_BACKUPS,
} from "@/lib/backup/types";

const ROOT = path.resolve(__dirname, "../..");
const SRC_DIR = path.join(ROOT, "src");
const MIGRATIONS_DIR = path.join(ROOT, "supabase", "migrations");

function collectFiles(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") continue;
      results.push(...collectFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function extractImports(content: string): string[] {
  const matches: string[] = [];
  const regex =
    /(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(content)) !== null) {
    const spec = m[1] || m[2];
    if (spec) matches.push(spec);
  }
  return matches;
}

function rel(filePath: string): string {
  return path.relative(ROOT, filePath).replace(/\\/g, "/");
}

describe("Architektur-Unit-Tests (#Hashtag SongLab)", () => {
  // ==========================================================================
  // 1. Schichtentrennung & Abhängigkeitsrichtung
  // ==========================================================================
  describe("Schichtentrennung (Layering)", () => {
    it("src/types/** bleibt rein und importiert nicht aus lib, context, components oder app", () => {
      const files = collectFiles(path.join(SRC_DIR, "types"), [".ts", ".tsx"]);
      expect(files.length).toBeGreaterThan(0);

      for (const file of files) {
        const imports = extractImports(fs.readFileSync(file, "utf-8"));
        const forbidden = imports.filter(
          (imp) =>
            imp.startsWith("@/lib") ||
            imp.startsWith("@/context") ||
            imp.startsWith("@/components") ||
            imp.startsWith("@/app")
        );
        expect(
          forbidden,
          `${rel(file)} hat unerlaubte Schicht-Imports: ${forbidden.join(", ")}`
        ).toEqual([]);
      }
    });

    it("src/lib/** bleibt UI-frei und importiert nicht aus components, context oder app", () => {
      const files = collectFiles(path.join(SRC_DIR, "lib"), [".ts", ".tsx"]);
      expect(files.length).toBeGreaterThan(0);

      for (const file of files) {
        const imports = extractImports(fs.readFileSync(file, "utf-8"));
        const forbidden = imports.filter(
          (imp) =>
            imp.startsWith("@/components") ||
            imp.startsWith("@/context") ||
            imp.startsWith("@/app")
        );
        expect(
          forbidden,
          `${rel(file)} darf keine UI-/Context-Schicht importieren: ${forbidden.join(", ")}`
        ).toEqual([]);
      }
    });

    it("src/app/api/** bleibt rein serverseitig (keine components oder context Imports)", () => {
      const files = collectFiles(path.join(SRC_DIR, "app", "api"), [
        ".ts",
        ".tsx",
      ]);
      expect(files.length).toBeGreaterThan(0);

      for (const file of files) {
        const imports = extractImports(fs.readFileSync(file, "utf-8"));
        const forbidden = imports.filter(
          (imp) =>
            imp.startsWith("@/components") || imp.startsWith("@/context")
        );
        expect(
          forbidden,
          `API-Route ${rel(file)} importiert Client-Code: ${forbidden.join(", ")}`
        ).toEqual([]);
      }
    });

    it("enthält keine zirkulären Imports innerhalb von src/lib/**", () => {
      const files = collectFiles(path.join(SRC_DIR, "lib"), [".ts", ".tsx"]);
      const graph = new Map<string, string[]>();

      for (const file of files) {
        const key = rel(file).replace(/\.tsx?$/, "");
        const imports = extractImports(fs.readFileSync(file, "utf-8"))
          .filter((imp) => imp.startsWith("@/lib/"))
          .map((imp) => imp.replace(/^@\//, "src/").replace(/\.tsx?$/, ""));
        graph.set(key, imports);
      }

      const visited = new Set<string>();
      const inStack = new Set<string>();
      const cycles: string[] = [];

      const dfs = (node: string, trail: string[]) => {
        if (inStack.has(node)) {
          cycles.push([...trail, node].join(" -> "));
          return;
        }
        if (visited.has(node)) return;
        visited.add(node);
        inStack.add(node);
        for (const next of graph.get(node) ?? []) {
          if (graph.has(next)) dfs(next, [...trail, node]);
        }
        inStack.delete(node);
      };

      for (const node of graph.keys()) {
        dfs(node, []);
      }

      expect(cycles, `Zirkuläre Imports gefunden: ${cycles.join("; ")}`).toEqual(
        []
      );
    });
  });

  // ==========================================================================
  // 2. Next.js App Router & Sicherheits-Invarianten
  // ==========================================================================
  describe("Next.js & Sicherheits-Invarianten", () => {
    it("jede Datei in components/ oder context/ mit React Hooks oder Browser-APIs trägt 'use client'", () => {
      const files = [
        ...collectFiles(path.join(SRC_DIR, "components"), [".ts", ".tsx"]),
        ...collectFiles(path.join(SRC_DIR, "context"), [".ts", ".tsx"]),
      ];

      const clientApiPattern =
        /\b(useState|useEffect|useContext|useRef|useMemo|useCallback|localStorage|indexedDB|navigator\.mediaDevices)\b/;

      for (const file of files) {
        const content = fs.readFileSync(file, "utf-8");
        if (clientApiPattern.test(content)) {
          const firstLine = content.trimStart().split("\n")[0].trim();
          expect(
            firstLine === '"use client";' || firstLine === "'use client';",
            `${rel(file)} nutzt Client-Hooks/Browser-APIs, aber es fehlt "use client" am Dateianfang.`
          ).toBe(true);
        }
      }
    });

    it("enthält kein unsicheres dangerouslySetInnerHTML, eval() oder new Function() in src/**", () => {
      const files = collectFiles(SRC_DIR, [".ts", ".tsx"]);
      const unsafePatterns = [
        { name: "dangerouslySetInnerHTML", regex: /\bdangerouslySetInnerHTML\b/ },
        { name: "eval()", regex: /\beval\s*\(/ },
        { name: "new Function()", regex: /\bnew\s+Function\s*\(/ },
      ];

      for (const file of files) {
        const content = fs.readFileSync(file, "utf-8");
        for (const p of unsafePatterns) {
          expect(
            p.regex.test(content),
            `Unsicheres Konstrukt '${p.name}' gefunden in ${rel(file)}`
          ).toBe(false);
        }
      }
    });

    it("erzeugt in SongLabContext.tsx reine UUIDs ohne Präfix (PostgreSQL-Kompatibilität)", () => {
      const ctxPath = path.join(SRC_DIR, "context", "SongLabContext.tsx");
      const content = fs.readFileSync(ctxPath, "utf-8");
      expect(content).not.toMatch(/\$\{prefix\}-\$\{crypto\.randomUUID\(\)\}/);
    });
  });

  // ==========================================================================
  // 3. Supabase SQL & RLS-Invarianten
  // ==========================================================================
  describe("Supabase SQL & Row-Level-Security", () => {
    it("jede per 'create table' angelegte Tabelle hat 'enable row level security' und mindestens eine Policy", () => {
      const sqlFiles = collectFiles(MIGRATIONS_DIR, [".sql"]).sort();
      expect(sqlFiles.length).toBeGreaterThan(0);

      const combinedSql = sqlFiles
        .map((f) => fs.readFileSync(f, "utf-8"))
        .join("\n")
        .toLowerCase();

      const tableRegex = /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/g;
      const tables = new Set<string>();
      let m: RegExpExecArray | null;
      while ((m = tableRegex.exec(combinedSql)) !== null) {
        tables.add(m[1]);
      }

      expect(tables.size).toBeGreaterThan(0);

      for (const table of tables) {
        const rlsRegex = new RegExp(
          `alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`
        );
        expect(
          rlsRegex.test(combinedSql),
          `Tabelle public.${table} hat kein 'enable row level security'!`
        ).toBe(true);

        const policyRegex = new RegExp(
          `create\\s+policy\\s+"[^"]+"\\s+on\\s+public\\.${table}\\b`
        );
        expect(
          policyRegex.test(combinedSql),
          `Tabelle public.${table} hat keine RLS-Policy!`
        ).toBe(true);
      }
    });

    it("alle Backup-Policies (public.backups & song-backups) erzwingen Admin-Rechte (public.is_admin())", () => {
      const backupSqlPath = path.join(MIGRATIONS_DIR, "002_backups.sql");
      const sql = fs.readFileSync(backupSqlPath, "utf-8").toLowerCase();

      const policyStatements = sql.match(/create\s+policy[\s\S]*?;/g) ?? [];
      expect(policyStatements.length).toBeGreaterThanOrEqual(6);

      for (const stmt of policyStatements) {
        expect(
          stmt.includes("public.is_admin()"),
          `Backup-Policy ohne Admin-Check gefunden: ${stmt}`
        ).toBe(true);
      }
    });
  });

  // ==========================================================================
  // 4. Backup-Konfigurations-Invarianten
  // ==========================================================================
  describe("Backup-Invarianten", () => {
    it("hält das Limit von exakt 5 gespeicherten Backups und eine gültige Schema-Version ein", () => {
      expect(MAX_STORED_BACKUPS).toBe(5);
      expect(Number.isInteger(CURRENT_SCHEMA_VERSION)).toBe(true);
      expect(CURRENT_SCHEMA_VERSION).toBeGreaterThanOrEqual(1);
    });
  });
});
