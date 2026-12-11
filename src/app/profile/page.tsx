"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Bell,
  HelpCircle,
  KeyRound,
  Play,
  RotateCcw,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { BADGES, BAND_INSTRUMENTS, getBandLevel } from "@/lib/gamification";
import {
  normalizeOnboardingState,
  TOTAL_WIZARD_STEPS,
} from "@/lib/onboarding";
import { getAvatarFrameClass, normalizeFlairState } from "@/lib/rewards";
import { BackupManager } from "@/components/BackupManager";
import type { BadgeId } from "@/types/songlab";

export default function ProfilePage() {
  const {
    state,
    currentUser,
    isDemoMode,
    updateProfile,
    deleteMember,
    updateInviteCode,
    resetDemoData,
    openHelpWizard,
  } = useSongLab();

  const [displayName, setDisplayName] = useState(currentUser?.displayName ?? "");
  const [instruments, setInstruments] = useState<string[]>(
    currentUser?.instruments ?? []
  );
  const [emailNotifications, setEmailNotifications] = useState<boolean>(
    currentUser?.emailNotifications ?? true
  );
  const [inviteCode, setInviteCode] = useState(state.settings.inviteCode);

  if (!currentUser) return null;

  const totalBandXp = state.profiles.reduce((s, p) => s + p.xp, 0);
  const bandLevel = getBandLevel(totalBandXp);

  const toggleInstrument = (inst: string) => {
    setInstruments((prev) =>
      prev.includes(inst) ? prev.filter((x) => x !== inst) : [...prev, inst]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile(currentUser.id, {
      displayName: displayName.trim() || currentUser.displayName,
      instruments,
      emailNotifications,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-amber-500 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Zurück zum Song-Board
        </Link>
        {isDemoMode && (
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-zinc-800 text-xs font-medium hover:border-amber-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Demo-Daten zurücksetzen
          </button>
        )}
      </div>

      {/* Profil-Formular */}
      <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-2xl text-white text-xl font-bold flex items-center justify-center shadow-lg ${getAvatarFrameClass(normalizeFlairState(currentUser.flairState).activeFrame)}`}
              style={{ backgroundColor: currentUser.avatarColor }}
            >
              {currentUser.displayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                {currentUser.displayName}
                {currentUser.role === "admin" && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-semibold">
                    Admin
                  </span>
                )}
              </h1>
              {normalizeFlairState(currentUser.flairState).activeTitle && (
                <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  ✨ {normalizeFlairState(currentUser.flairState).activeTitle}
                </div>
              )}
              <p className="text-sm text-stone-500 dark:text-zinc-400">
                {currentUser.email} ·{" "}
                <strong className="text-amber-600 dark:text-amber-400">
                  {currentUser.xp} XP
                </strong>
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-stone-500 dark:text-zinc-400">
            <div>Band-Level {bandLevel.level}: {bandLevel.title}</div>
            <div className="font-semibold text-stone-700 dark:text-zinc-200">
              {totalBandXp} gemeinsame Band-XP
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1.5">
              Anzeigename
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full max-w-md px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-2">
              Deine Instrumente / Rollen
            </label>
            <div className="flex flex-wrap gap-2">
              {BAND_INSTRUMENTS.map((inst) => {
                const active = instruments.includes(inst);
                return (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => toggleInstrument(inst)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                      active
                        ? "bg-amber-500 text-zinc-950 border-amber-500"
                        : "bg-stone-50 dark:bg-zinc-950 border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300"
                    }`}
                  >
                    {inst}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-3 p-3.5 rounded-2xl border border-stone-200 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-950/70 cursor-pointer">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="w-4 h-4 accent-amber-500"
            />
            <div className="flex items-center gap-2 text-sm">
              <Bell className="w-4 h-4 text-amber-500" />
              <span>
                <strong>E-Mail-Benachrichtigungen</strong> erhalten bei neuen Songs,
                Kommentaren, Quests und Änderungen
              </span>
            </div>
          </label>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition cursor-pointer"
          >
            Änderungen speichern
          </button>
        </form>
      </div>

      {/* Hilfe & Einführung */}
      <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Hilfe & App-Einführung</h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
              {(() => {
                const ob = normalizeOnboardingState(currentUser.onboardingState);
                if (ob.status === "paused") {
                  return `Pausiert bei Schritt ${ob.currentStep + 1} von ${TOTAL_WIZARD_STEPS} – mach jederzeit weiter!`;
                }
                if (ob.status === "completed") {
                  return "Du hast die Einführung abgeschlossen. Du kannst sie jederzeit noch einmal starten.";
                }
                return "Lerne alle Funktionen von #Hashtag SongLab in 6 kurzen Schritten kennen.";
              })()}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {normalizeOnboardingState(currentUser.onboardingState).status ===
            "paused" && (
            <button
              type="button"
              onClick={() => void openHelpWizard(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Tour fortsetzen
            </button>
          )}
          <button
            type="button"
            onClick={() => void openHelpWizard(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 hover:border-amber-500 text-xs font-semibold transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Tour neu starten
          </button>
        </div>
      </div>

      {/* Gesammelte Badges */}
      <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-amber-500" />
          <h2 className="text-lg font-bold">Deine Abzeichen</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(BADGES) as BadgeId[]).map((id) => {
            const def = BADGES[id];
            const unlocked = currentUser.badges.includes(id);
            return (
              <div
                key={id}
                className={`rounded-2xl border p-3.5 transition ${
                  unlocked
                    ? "border-amber-500/40 bg-amber-500/10"
                    : "border-stone-200 dark:border-zinc-800 opacity-50 grayscale"
                }`}
              >
                <div className="text-2xl mb-1">{def.emoji}</div>
                <div className="text-sm font-bold">{def.name}</div>
                <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                  {def.description}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Band-Mitglieder & Admin-Bereich */}
      <div className="rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-sky-500" />
          <h2 className="text-lg font-bold">
            Bandmitglieder ({state.profiles.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {state.profiles.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200/80 dark:border-zinc-800 p-3.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl text-white text-xs font-bold flex items-center justify-center shrink-0 ${getAvatarFrameClass(normalizeFlairState(member.flairState).activeFrame)}`}
                  style={{ backgroundColor: member.avatarColor }}
                >
                  {member.displayName.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate flex items-center gap-1.5">
                    {member.displayName}
                    {member.role === "admin" && (
                      <Shield className="w-3.5 h-3.5 text-amber-500" />
                    )}
                  </div>
                  {normalizeFlairState(member.flairState).activeTitle && (
                    <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 truncate">
                      {normalizeFlairState(member.flairState).activeTitle}
                    </div>
                  )}
                  <div className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                    {member.instruments.join(", ") || "Bandmitglied"}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 flex flex-col items-end gap-1">
                <div className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  {member.xp} XP
                </div>
                {currentUser.role === "admin" && member.id !== currentUser.id && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void updateProfile(member.id, {
                          role: member.role === "admin" ? "member" : "admin",
                        })
                      }
                      className="text-[11px] text-stone-500 hover:text-amber-500 underline cursor-pointer"
                    >
                      {member.role === "admin" ? "Zu Mitglied" : "Zu Admin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          confirm(
                            `Bandmitglied „${member.displayName}“ wirklich löschen? Bestehende Songs und Beiträge bleiben erhalten.`
                          )
                        ) {
                          void deleteMember(member.id);
                        }
                      }}
                      title={`${member.displayName} löschen`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Löschen
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {currentUser.role === "admin" && (
          <div className="pt-4 border-t border-stone-200 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-sm font-bold mb-2">
              <KeyRound className="w-4 h-4 text-amber-500" />
              Admin: Band-Einladungscode verwalten
            </div>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mb-3">
              Diesen Code brauchen neue Bandmitglieder bei der Registrierung.
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => void updateInviteCode(inviteCode)}
                className="px-4 py-2 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold cursor-pointer"
              >
                Code aktualisieren
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Admin: Backup & Restore */}
      <BackupManager />
    </div>
  );
}
