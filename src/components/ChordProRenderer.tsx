"use client";

import React from "react";
import { hasChordProMarkup, parseChordProLine } from "@/lib/chordpro";

interface ChordProRendererProps {
  content: string;
  transpose: number;
}

export function ChordProRenderer({ content, transpose }: ChordProRendererProps) {
  if (!content.trim()) {
    return (
      <p className="text-sm italic text-stone-400 dark:text-zinc-500">
        Noch kein Text – klicke auf „Bearbeiten“, um loszulegen oder ein Fragment zu ergänzen.
      </p>
    );
  }

  const lines = content.split("\n");
  const containsChords = hasChordProMarkup(content);

  if (!containsChords) {
    return (
      <div className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-stone-800 dark:text-zinc-200">
        {content}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 font-sans">
      {lines.map((line, lineIdx) => {
        if (!line.trim()) {
          return <div key={lineIdx} className="h-3" />;
        }
        const tokens = parseChordProLine(line, transpose);
        return (
          <div key={lineIdx} className="flex flex-wrap items-end leading-tight">
            {tokens.map((tok, idx) => (
              <span key={idx} className="inline-flex flex-col mr-0.5">
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 min-h-[1rem] select-none pr-1.5">
                  {tok.chord ?? ""}
                </span>
                <span className="text-sm sm:text-base text-stone-800 dark:text-zinc-100 whitespace-pre">
                  {tok.lyric || (tok.chord ? "  " : "")}
                </span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
