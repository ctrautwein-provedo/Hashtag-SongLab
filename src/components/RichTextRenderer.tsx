"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Entfernt Markdown-Syntax für saubere, einzeilige/mehrzeilige Klartext-Vorschauen
 * (z. B. auf den Song-Cards im Dashboard).
 */
export function stripMarkdown(text: string): string {
  if (!text) return "";
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*+]\s+\[[ xX]\]\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/~~(.*?)~~/g, "$1")
    .replace(/\n{2,}/g, " · ")
    .replace(/\n/g, " ")
    .trim();
}

interface RichTextRendererProps {
  content: string;
  compact?: boolean;
  className?: string;
}

export function RichTextRenderer({
  content,
  compact = false,
  className = "",
}: RichTextRendererProps) {
  if (!content.trim()) return null;

  return (
    <div
      className={`${compact ? "text-xs" : "text-sm"} text-stone-700 dark:text-zinc-300 leading-relaxed space-y-2 ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h3 className="text-base font-bold text-stone-900 dark:text-zinc-100 mt-2">
              {children}
            </h3>
          ),
          h2: ({ children }) => (
            <h4 className="text-sm font-bold text-stone-900 dark:text-zinc-100 mt-2">
              {children}
            </h4>
          ),
          h3: ({ children }) => (
            <h5 className="text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-zinc-200 mt-2">
              {children}
            </h5>
          ),
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-snug">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-3 border-amber-500 pl-3 py-0.5 italic text-stone-600 dark:text-zinc-400 bg-amber-500/5 rounded-r-lg">
              {children}
            </blockquote>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-stone-900 dark:text-white">
              {children}
            </strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          code: ({ children }) => (
            <code className="px-1.5 py-0.5 rounded bg-stone-200/70 dark:bg-zinc-800 font-mono text-[0.85em]">
              {children}
            </code>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-600 dark:text-amber-400 underline underline-offset-2 hover:text-amber-500 break-all"
            >
              {children}
            </a>
          ),
          hr: () => (
            <hr className="border-stone-200 dark:border-zinc-800 my-2" />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
