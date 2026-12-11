"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Music2,
  Sun,
  Moon,
  User,
  LogOut,
  Sparkles,
  X,
  LayoutGrid,
  Tractor,
  HelpCircle,
  Trophy,
} from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { useTheme } from "@/context/ThemeContext";
import { AuthGate } from "@/components/AuthGate";
import { HelpWizardModal } from "@/components/HelpWizardModal";
import { normalizeOnboardingState } from "@/lib/onboarding";
import { getAvatarFrameClass, normalizeFlairState } from "@/lib/rewards";

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    currentUser,
    isDemoMode,
    isLoading,
    toasts,
    dismissToast,
    loginDemoUser,
    logout,
    openHelpWizard,
  } = useSongLab();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();

  const flair = normalizeFlairState(currentUser?.flairState);

  useEffect(() => {
    if (!currentUser) {
      delete document.documentElement.dataset.studioTheme;
      return;
    }
    document.documentElement.dataset.studioTheme = flair.activeTheme;
  }, [currentUser, flair.activeTheme]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-stone-500 dark:text-zinc-400">
        <div className="flex items-center gap-3">
          <Music2 className="w-5 h-5 animate-pulse text-amber-500" />
          <span>#Hashtag SongLab wird geladen…</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthGate />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Topbar */}
      <header className="sticky top-0 z-40 border-b border-stone-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20 group-hover:scale-105 transition">
                <Music2 className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <div className="font-bold text-base tracking-tight">
                  #Hashtag <span className="text-amber-500">SongLab</span>
                </div>
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 hidden sm:block">
                  Gemeindeband Marienkirche Leipzig
                </div>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1 ml-2">
              <Link
                href="/"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  pathname === "/"
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                Song-Board
              </Link>
              <Link
                href="/farm"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  pathname === "/farm"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
                }`}
              >
                <Tractor className="w-4 h-4" />
                SoundFarm
              </Link>
              <Link
                href="/rewards"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  pathname === "/rewards"
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
                }`}
              >
                <Trophy className="w-4 h-4" />
                Belohnungen
              </Link>
              <Link
                href="/profile"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  pathname === "/profile"
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "text-stone-600 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
                }`}
              >
                <User className="w-4 h-4" />
                Profil & Band
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Demo-Benutzerwechsler zum einfachen Ausprobieren der Band-Kollaboration */}
            {isDemoMode && (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-stone-500 dark:text-zinc-400">Demo:</span>
                <select
                  aria-label="Demo-Bandmitglied wechseln"
                  value={currentUser.id}
                  onChange={(e) => loginDemoUser(e.target.value)}
                  className="bg-transparent font-semibold text-amber-700 dark:text-amber-300 focus:outline-none cursor-pointer"
                >
                  {state.profiles.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      className="bg-white dark:bg-zinc-900 text-stone-900 dark:text-zinc-100"
                    >
                      {p.displayName} ({p.instruments[0] || p.role})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Link
              href="/farm"
              title="SoundFarm öffnen"
              className={`md:hidden p-2 rounded-xl border transition ${
                pathname === "/farm"
                  ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300"
              }`}
            >
              <Tractor className="w-4 h-4" />
            </Link>
            <Link
              href="/rewards"
              title="Belohnungen & Flair öffnen"
              className={`md:hidden p-2 rounded-xl border transition ${
                pathname === "/rewards"
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  : "border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300"
              }`}
            >
              <Trophy className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() => void openHelpWizard(false)}
              title="Hilfe-Tour öffnen / fortsetzen"
              aria-label="Hilfe-Tour öffnen"
              className="relative p-2 rounded-xl border border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300 hover:border-amber-500/60 hover:bg-stone-100 dark:hover:bg-zinc-900 transition cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              {normalizeOnboardingState(currentUser.onboardingState).status ===
                "paused" && (
                <span
                  title="Hilfe-Tour pausiert – klicke zum Fortsetzen"
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white dark:ring-zinc-950"
                />
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Farbschema umschalten"
              className="p-2 rounded-xl border border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-900 transition cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-stone-700" />
              )}
            </button>

            <Link
              href="/profile"
              className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-stone-200 dark:border-zinc-800 hover:border-amber-500/50 transition"
            >
              <span
                className={`w-7 h-7 rounded-lg text-white text-xs font-bold flex items-center justify-center ${getAvatarFrameClass(flair.activeFrame)}`}
                style={{ backgroundColor: currentUser.avatarColor }}
              >
                {currentUser.displayName.slice(0, 2).toUpperCase()}
              </span>
              <span className="hidden sm:flex flex-col leading-tight">
                <span className="text-xs font-semibold">
                  {currentUser.displayName}
                </span>
                {flair.activeTitle && (
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                    {flair.activeTitle}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                {currentUser.xp} XP
              </span>
            </Link>

            <button
              type="button"
              onClick={() => void logout()}
              title="Abmelden"
              className="p-2 rounded-xl text-stone-500 hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {children}
      </main>

      <HelpWizardModal />

      {/* Toast-Benachrichtigungen (XP, Badges, Aktionen) */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-white dark:bg-zinc-900 shadow-xl p-3.5"
          >
            <div>
              <div className="text-sm font-semibold">{t.title}</div>
              {t.description && (
                <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                  {t.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-stone-400 hover:text-stone-600 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
