"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play, Pause, MessageCirclePlus, Clock } from "lucide-react";
import type WaveSurfer from "wavesurfer.js";
import { useSongLab } from "@/context/SongLabContext";

interface WaveformPlayerProps {
  mediaId: string;
  songId: string;
  audioUrl: string;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export function WaveformPlayer({
  mediaId,
  songId,
  audioUrl,
}: WaveformPlayerProps) {
  const { state, getProfileById, addAudioMarker } = useSongLab();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [markerComment, setMarkerComment] = useState("");
  const [fallbackMode, setFallbackMode] = useState(false);

  const markers = state.audioMarkers
    .filter((m) => m.mediaId === mediaId)
    .sort((a, b) => a.timestampSeconds - b.timestampSeconds);

  useEffect(() => {
    if (!containerRef.current || !audioUrl) return;
    let active = true;
    let ws: WaveSurfer | null = null;

    const init = async () => {
      try {
        const WaveSurferLib = (await import("wavesurfer.js")).default;
        if (!active || !containerRef.current) return;
        ws = WaveSurferLib.create({
          container: containerRef.current,
          waveColor: "#a8a29e",
          progressColor: "#f59e0b",
          cursorColor: "#fb923c",
          barWidth: 3,
          barGap: 2,
          barRadius: 3,
          height: 64,
          url: audioUrl,
        });
        wsRef.current = ws;

        ws.on("ready", () => {
          if (active && ws) setDuration(ws.getDuration());
        });
        ws.on("timeupdate", (t) => {
          if (active) setCurrentTime(t);
        });
        ws.on("play", () => active && setIsPlaying(true));
        ws.on("pause", () => active && setIsPlaying(false));
        ws.on("finish", () => active && setIsPlaying(false));
        ws.on("error", () => active && setFallbackMode(true));
      } catch {
        if (active) setFallbackMode(true);
      }
    };

    void init();

    return () => {
      active = false;
      ws?.destroy();
      wsRef.current = null;
    };
  }, [audioUrl]);

  const togglePlay = () => {
    wsRef.current?.playPause();
  };

  const seekTo = (sec: number) => {
    if (wsRef.current && duration > 0) {
      wsRef.current.setTime(sec);
      wsRef.current.play();
    }
  };

  const handleAddMarker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!markerComment.trim()) return;
    await addAudioMarker(mediaId, songId, currentTime, markerComment);
    setMarkerComment("");
  };

  return (
    <div className="space-y-3">
      {fallbackMode ? (
        <audio controls src={audioUrl} className="w-full" />
      ) : (
        <div className="rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 p-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              className="w-10 h-10 rounded-full bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center shrink-0 shadow-md cursor-pointer"
              aria-label={isPlaying ? "Pause" : "Abspielen"}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>
            <div className="flex-1 min-w-0">
              <div ref={containerRef} className="w-full" />
            </div>
            <div className="text-xs font-mono text-stone-500 dark:text-zinc-400 shrink-0">
              {formatTime(currentTime)} / {formatTime(duration)}
            </div>
          </div>
        </div>
      )}

      {/* Zeitstempel-Kommentar hinzufügen */}
      <form onSubmit={handleAddMarker} className="flex flex-col sm:flex-row gap-2">
        <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-mono font-bold shrink-0">
          <Clock className="w-3.5 h-3.5" />
          bei {formatTime(currentTime)}
        </div>
        <input
          type="text"
          value={markerComment}
          onChange={(e) => setMarkerComment(e.target.value)}
          placeholder="Zeitstempel-Kommentar (z. B. 'Hier könnte die Klarinette einsetzen!')"
          className="flex-1 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-xs"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
        >
          <MessageCirclePlus className="w-3.5 h-3.5" />
          Pinnen (+10 XP)
        </button>
      </form>

      {/* Liste der gepinnten Zeitstempel */}
      {markers.length > 0 && (
        <div className="space-y-1.5">
          {markers.map((m) => {
            const author = getProfileById(m.authorId);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => seekTo(m.timestampSeconds)}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl bg-stone-50 dark:bg-zinc-950 hover:bg-amber-500/10 border border-stone-200/70 dark:border-zinc-800 text-xs transition cursor-pointer"
              >
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 font-mono font-bold shrink-0">
                  {formatTime(m.timestampSeconds)}
                </span>
                <span className="font-semibold shrink-0">
                  {author?.displayName ?? "Band"}:
                </span>
                <span className="text-stone-600 dark:text-zinc-300 truncate">
                  {m.comment}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
