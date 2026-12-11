"use client";

import React, { useState } from "react";
import { Music2, KeyRound, Sparkles, UserPlus, LogIn } from "lucide-react";
import { useSongLab } from "@/context/SongLabContext";
import { BAND_INSTRUMENTS } from "@/lib/gamification";

export function AuthGate() {
  const { state, isDemoMode, loginDemoUser, loginWithEmail, registerMember } =
    useSongLab();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [instruments, setInstruments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleInstrument = (inst: string) => {
    setInstruments((prev) =>
      prev.includes(inst) ? prev.filter((i) => i !== inst) : [...prev, inst]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        const res = await loginWithEmail(email, password);
        if (res.error) setError(res.error);
      } else {
        if (!displayName.trim()) {
          setError("Bitte gib deinen Namen ein.");
          return;
        }
        const res = await registerMember({
          displayName,
          email,
          password,
          inviteCode,
          instruments,
        });
        if (res.error) {
          setError(res.error);
        } else if (res.info) {
          setInfo(res.info);
          setMode("login");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-amber-50 via-stone-50 to-orange-50 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
      <div className="w-full max-w-lg rounded-3xl border border-stone-200/80 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl shadow-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/25">
            <Music2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              #Hashtag <span className="text-amber-500">SongLab</span>
            </h1>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              Geschlossener Songwriting-Bereich der Gemeindeband Leipzig-Stötteritz
            </p>
          </div>
        </div>

        {isDemoMode && (
          <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300 mb-2">
              <Sparkles className="w-4 h-4" />
              Schnellstart im Demo-Modus (Bandmitglied wählen)
            </div>
            <div className="flex flex-wrap gap-2">
              {state.profiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => loginDemoUser(p.id)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 hover:border-amber-500 transition cursor-pointer"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: p.avatarColor }}
                  />
                  {p.displayName}
                  {p.role === "admin" && (
                    <span className="text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Admin
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-stone-100 dark:bg-zinc-800 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              mode === "login"
                ? "bg-white dark:bg-zinc-900 shadow-sm text-stone-900 dark:text-white"
                : "text-stone-500 dark:text-zinc-400"
            }`}
          >
            <LogIn className="w-4 h-4" />
            Anmelden
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              mode === "register"
                ? "bg-white dark:bg-zinc-900 shadow-sm text-stone-900 dark:text-white"
                : "text-stone-500 dark:text-zinc-400"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Mit Code beitreten
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1.5">
                  Band-Einladungscode
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder={
                      isDemoMode
                        ? `z. B. ${state.settings.inviteCode}`
                        : "Einladungscode aus der Bandgruppe"
                    }
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1.5">
                  Dein Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="z. B. Lukas"
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1.5">
              E-Mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@beispiel.de"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-1.5">
              Passwort
            </label>
            <input
              type="password"
              required={!isDemoMode}
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mindestens 6 Zeichen"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-zinc-400 mb-2">
                Was spielst / machst du in der Band?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {BAND_INSTRUMENTS.map((inst) => {
                  const active = instruments.includes(inst);
                  return (
                    <button
                      key={inst}
                      type="button"
                      onClick={() => toggleInstrument(inst)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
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
          )}

          {info && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs p-3">
              {info}
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-zinc-950 font-semibold text-sm shadow-lg shadow-amber-500/20 transition disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Einen Moment..."
              : mode === "login"
                ? "Ins SongLab einloggen"
                : "Account erstellen & loslegen"}
          </button>
        </form>
      </div>
    </div>
  );
}
