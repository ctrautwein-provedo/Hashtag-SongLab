-- ============================================================================
-- #Hashtag SongLab - Migration 005: Interaktiver Hilfe-Wizard (Onboarding)
-- Synchronisiert den Wizard-Fortschritt (aktueller Schritt, pausiert, fertig)
-- geräteübergreifend direkt am Benutzerprofil.
-- ============================================================================

alter table public.profiles
  add column if not exists onboarding_state jsonb not null default '{"status":"not_started","currentStep":0}'::jsonb;
