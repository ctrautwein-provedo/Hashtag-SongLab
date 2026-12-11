"use client";

import React, { useEffect, useRef, useState } from "react";

interface MusicXmlViewerProps {
  xmlContent: string;
}

export function MusicXmlViewer({ xmlContent }: MusicXmlViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!containerRef.current || !xmlContent) return;
    let cancelled = false;

    const renderScore = async () => {
      setLoading(true);
      setError(null);
      try {
        const { OpenSheetMusicDisplay } = await import("opensheetmusicdisplay");
        if (cancelled || !containerRef.current) return;
        containerRef.current.innerHTML = "";
        const osmd = new OpenSheetMusicDisplay(containerRef.current, {
          autoResize: true,
          drawTitle: true,
          drawPartNames: true,
          backend: "svg",
        });
        await osmd.load(xmlContent);
        if (cancelled) return;
        osmd.render();
      } catch (err) {
        console.error("MusicXML render error:", err);
        if (!cancelled) {
          setError(
            "MusicXML konnte nicht gerendert werden – du kannst den XML-Quelltext unten herunterladen."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void renderScore();
    return () => {
      cancelled = true;
    };
  }, [xmlContent]);

  return (
    <div className="rounded-xl bg-white text-zinc-900 p-4 border border-stone-200 dark:border-zinc-700 overflow-x-auto">
      {loading && (
        <div className="text-xs text-stone-500 py-4 text-center">
          Notenblatt wird gerendert…
        </div>
      )}
      {error && <div className="text-xs text-rose-600 py-2">{error}</div>}
      <div ref={containerRef} className="min-w-[300px]" />
    </div>
  );
}
