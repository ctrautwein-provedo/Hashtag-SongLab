-- ============================================================================
-- #Hashtag SongLab - Migration 004: #Hashtag SoundFarm (XP-Farmspiel)
-- Speichert den persönlichen Farm-Zustand pro Bandmitglied direkt im Profil.
-- Nutzt automatisch die bestehenden RLS-Policies auf public.profiles.
-- ============================================================================

alter table public.profiles
  add column if not exists farm_state jsonb not null default '{}'::jsonb;
