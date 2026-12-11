import { describe, it, expect } from "vitest";
import {
  completeOnboarding,
  createInitialOnboardingState,
  goToNextStep,
  goToPrevStep,
  HELP_WIZARD_STEPS,
  normalizeOnboardingState,
  pauseOnboarding,
  restartOnboarding,
  shouldAutoStartOnboarding,
  TOTAL_WIZARD_STEPS,
} from "@/lib/onboarding";

describe("Hilfe-Wizard (Onboarding-Logik)", () => {
  it("hat genau 6 Schritte und erwähnt die SoundFarm bewusst nicht", () => {
    expect(TOTAL_WIZARD_STEPS).toBe(6);
    const fullText = JSON.stringify(HELP_WIZARD_STEPS).toLowerCase();
    expect(fullText).not.toContain("soundfarm");
    expect(fullText).not.toContain("farm");
  });

  it("startet automatisch nur für neue Benutzer (not_started)", () => {
    const initial = createInitialOnboardingState();
    expect(shouldAutoStartOnboarding(initial)).toBe(true);
    expect(shouldAutoStartOnboarding(pauseOnboarding(2))).toBe(false);
    expect(shouldAutoStartOnboarding(completeOnboarding())).toBe(false);
  });

  it("unterstützt Vor, Zurück, Pausieren, Fortsetzen, Abschließen und Neustarten", () => {
    let state = createInitialOnboardingState();
    state = goToNextStep(state);
    expect(state).toEqual({ status: "paused", currentStep: 1 });

    state = goToNextStep(state);
    expect(state.currentStep).toBe(2);

    // Pausieren merkt sich exakten Schritt
    const paused = pauseOnboarding(state.currentStep);
    expect(paused).toEqual({ status: "paused", currentStep: 2 });

    // Zurück
    expect(goToPrevStep(paused).currentStep).toBe(1);
    expect(goToPrevStep({ status: "paused", currentStep: 0 }).currentStep).toBe(0);

    // Am letzten Schritt führt Weiter zum Abschluss
    const done = goToNextStep({
      status: "paused",
      currentStep: TOTAL_WIZARD_STEPS - 1,
    });
    expect(done).toEqual({
      status: "completed",
      currentStep: TOTAL_WIZARD_STEPS - 1,
    });

    // Neustart setzt auf Schritt 0 zurück
    expect(restartOnboarding()).toEqual({ status: "paused", currentStep: 0 });
  });

  it("normalisiert fehlerhafte oder fehlende Onboarding-Daten defensiv", () => {
    expect(normalizeOnboardingState(undefined)).toEqual({
      status: "not_started",
      currentStep: 0,
    });
    expect(
      normalizeOnboardingState({ status: "paused", current_step: 99 })
    ).toEqual({
      status: "paused",
      currentStep: TOTAL_WIZARD_STEPS - 1,
    });
    expect(
      normalizeOnboardingState({ status: "invalid", currentStep: -5 })
    ).toEqual({
      status: "not_started",
      currentStep: 0,
    });
  });
});
