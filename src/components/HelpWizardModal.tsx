"use client";

import React, { useEffect } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  Lightbulb,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import {
  completeOnboarding,
  goToNextStep,
  goToPrevStep,
  HELP_WIZARD_STEPS,
  normalizeOnboardingState,
  pauseOnboarding,
  restartOnboarding,
  TOTAL_WIZARD_STEPS,
} from "@/lib/onboarding";

export function HelpWizardModal() {
  const {
    currentUser,
    helpWizardOpen,
    closeHelpWizard,
    updateOnboardingState,
    pushToast,
  } = useSongLab();

  const onboarding = normalizeOnboardingState(currentUser?.onboardingState);
  const stepIndex = onboarding.currentStep;
  const step = HELP_WIZARD_STEPS[stepIndex] ?? HELP_WIZARD_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOTAL_WIZARD_STEPS - 1;
  const progressPercent = Math.round(
    ((stepIndex + 1) / TOTAL_WIZARD_STEPS) * 100
  );

  const handlePause = async () => {
    await updateOnboardingState(pauseOnboarding(stepIndex));
    closeHelpWizard();
    pushToast(
      "Hilfe-Tour pausiert",
      `Du kannst jederzeit über das ?-Symbol bei Schritt ${stepIndex + 1}/${TOTAL_WIZARD_STEPS} weitermachen.`
    );
  };

  const handleNext = async () => {
    if (isLast) {
      await updateOnboardingState(completeOnboarding());
      closeHelpWizard();
      pushToast("Einführung abgeschlossen! 🎉", "Viel Spaß beim Songwriting!");
      return;
    }
    await updateOnboardingState(goToNextStep(onboarding));
  };

  const handlePrev = async () => {
    if (isFirst) return;
    await updateOnboardingState(goToPrevStep(onboarding));
  };

  const handleRestart = async () => {
    await updateOnboardingState(restartOnboarding());
  };

  const handleJumpTo = async (idx: number) => {
    await updateOnboardingState(pauseOnboarding(idx));
  };

  // Tastatur-Navigation (Esc = Pausieren, Pfeile = Blättern)
  useEffect(() => {
    if (!helpWizardOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        void handlePause();
      } else if (e.key === "ArrowRight") {
        void handleNext();
      } else if (e.key === "ArrowLeft" && !isFirst) {
        void handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!helpWizardOpen || !currentUser) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Hilfe-Wizard"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl p-6 space-y-5">
        {/* Kopfzeile + Fortschritt */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-semibold">
              <span>{step.emoji}</span>
              <span>
                Schritt {stepIndex + 1} von {TOTAL_WIZARD_STEPS} · {step.badge}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handlePause()}
              title="Später weitermachen (Esc)"
              className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="h-1.5 rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Inhalt */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              {step.title}
            </h2>
            <p className="text-sm text-stone-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
              {step.subtitle}
            </p>
          </div>

          <div className="space-y-2.5">
            {step.highlights.map((h) => (
              <div
                key={h.title}
                className="rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-stone-50/80 dark:bg-zinc-950/70 p-3.5"
              >
                <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                  {h.title}
                </div>
                <p className="text-xs text-stone-600 dark:text-zinc-400 mt-1 leading-relaxed">
                  {h.text}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{step.tip}</span>
          </div>
        </div>

        {/* Klickbare Schritt-Indikatoren */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {HELP_WIZARD_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => void handleJumpTo(idx)}
              aria-label={`Zu Schritt ${idx + 1}: ${s.badge}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === stepIndex
                  ? "w-6 bg-amber-500"
                  : idx < stepIndex
                    ? "w-2 bg-amber-500/50"
                    : "w-2 bg-stone-300 dark:bg-zinc-700"
              }`}
            />
          ))}
        </div>

        {/* Fußzeile: Aktionen */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-stone-200 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handlePause()}
              className="px-3 py-2 rounded-xl text-xs font-medium text-stone-500 hover:text-stone-800 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 transition cursor-pointer"
            >
              Später weitermachen
            </button>
            {!isFirst && (
              <button
                type="button"
                onClick={() => void handleRestart()}
                title="Von vorne beginnen"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium text-stone-500 hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Neu starten
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => void handlePrev()}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-zinc-800 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Zurück
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleNext()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 text-xs font-bold shadow-md shadow-amber-500/20 transition cursor-pointer"
            >
              {isLast ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Tour abschließen
                </>
              ) : (
                <>
                  Weiter
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
