"use client";

import React, { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Heading2,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Link as LinkIcon,
  Eye,
  Edit3,
} from "lucide-react";
import { RichTextRenderer } from "@/components/RichTextRenderer";

interface RichTextEditorProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  compact?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  rows = 4,
  compact = false,
}: RichTextEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");

  const applyWrap = (before: string, after: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${fallbackText}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallbackText;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length
      );
    });
  };

  const applyLinePrefix = (prefix: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${value.endsWith("\n") || !value ? "" : "\n"}${prefix}${fallbackText}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallbackText;
    const prefixed = selected
      .split("\n")
      .map((line) => `${prefix}${line}`)
      .join("\n");
    const needsLeadingNewline = start > 0 && value[start - 1] !== "\n";
    const insert = `${needsLeadingNewline ? "\n" : ""}${prefixed}`;
    const next = `${value.slice(0, start)}${insert}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + insert.length, start + insert.length);
    });
  };

  return (
    <div className="rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 overflow-hidden focus-within:ring-2 focus-within:ring-amber-500">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1 px-2 py-1.5 border-b border-stone-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80">
        <div className="flex flex-wrap items-center gap-0.5">
          <button
            type="button"
            disabled={tab === "preview"}
            onClick={() => applyWrap("**", "**", "fetter Text")}
            title="Fett (**Text**)"
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={tab === "preview"}
            onClick={() => applyWrap("*", "*", "kursiver Text")}
            title="Kursiv (*Text*)"
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={tab === "preview"}
            onClick={() => applyLinePrefix("## ", "Überschrift")}
            title="Überschrift"
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <span className="w-px h-4 bg-stone-200 dark:bg-zinc-800 mx-1" />
          <button
            type="button"
            disabled={tab === "preview"}
            onClick={() => applyLinePrefix("- ", "Punkt")}
            title="Aufzählung"
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={tab === "preview"}
            onClick={() => applyLinePrefix("1. ", "Erster Punkt")}
            title="Nummerierte Liste"
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={tab === "preview"}
            onClick={() => applyLinePrefix("- [ ] ", "Aufgabe")}
            title="Checkliste"
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={tab === "preview"}
            onClick={() => applyLinePrefix("> ", "Zitat / Leitgedanke")}
            title="Zitat"
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={tab === "preview"}
            onClick={() => applyWrap("[", "](https://)", "Link-Text")}
            title="Link einfügen"
            className="p-1.5 rounded-lg hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            <LinkIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="inline-flex rounded-lg bg-stone-100 dark:bg-zinc-800 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setTab("write")}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition cursor-pointer ${
              tab === "write"
                ? "bg-white dark:bg-zinc-900 text-stone-900 dark:text-white shadow-sm"
                : "text-stone-500 dark:text-zinc-400"
            }`}
          >
            <Edit3 className="w-3 h-3" />
            Schreiben
          </button>
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition cursor-pointer ${
              tab === "preview"
                ? "bg-white dark:bg-zinc-900 text-stone-900 dark:text-white shadow-sm"
                : "text-stone-500 dark:text-zinc-400"
            }`}
          >
            <Eye className="w-3 h-3" />
            Vorschau
          </button>
        </div>
      </div>

      {/* Schreib- oder Vorschau-Bereich */}
      {tab === "write" ? (
        <textarea
          ref={textareaRef}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full px-3.5 py-2.5 bg-transparent ${compact ? "text-xs" : "text-sm"} focus:outline-none resize-y`}
        />
      ) : (
        <div className="px-3.5 py-2.5 min-h-[88px]">
          {value.trim() ? (
            <RichTextRenderer content={value} compact={compact} />
          ) : (
            <p className="text-xs italic text-stone-400 dark:text-zinc-500">
              Noch kein Text für die Vorschau.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
