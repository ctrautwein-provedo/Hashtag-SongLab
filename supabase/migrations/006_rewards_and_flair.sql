-- ============================================================================
-- #Hashtag SongLab - Migration 006: Proberaum-Gutscheine, Profil-Flair & Band-EP
-- ============================================================================

-- 1. Profil-Flair (App-Themes, Titel, Avatar-Rahmen, Extra-Kudos, flair xpSpent)
alter table public.profiles
  add column if not exists flair_state jsonb not null default '{}'::jsonb;

-- 2. Band-EP Titel & Cover-Stil
alter table public.band_settings
  add column if not exists ep_title text not null default 'Stötteritz Sessions';

alter table public.band_settings
  add column if not exists ep_cover_style text not null default 'vinyl_amber';

-- 3. Erweiterte Kudo-Reaktionen in public.kudos erlauben
alter table public.kudos
  drop constraint if exists kudos_kind_check;

alter table public.kudos
  add constraint kudos_kind_check
  check (kind in ('fire_line', 'fat_groove', 'goosebumps', 'danceable', 'earworm', 'brass_power'));

-- 4. Proberaum-Belohnungen (Gutscheine, konfigurierbar durch Admins)
create table if not exists public.band_rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  emoji text not null default '🎟️',
  xp_cost integer not null default 50,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.band_rewards enable row level security;

create policy "Bandmitglieder lesen Belohnungen"
  on public.band_rewards for select to authenticated
  using (true);

create policy "Admins erstellen Belohnungen"
  on public.band_rewards for insert to authenticated
  with check (public.is_admin());

create policy "Admins bearbeiten Belohnungen"
  on public.band_rewards for update to authenticated
  using (public.is_admin());

create policy "Admins löschen Belohnungen"
  on public.band_rewards for delete to authenticated
  using (public.is_admin());

-- Standard-Gutscheine für die Probe vorbefüllen
insert into public.band_rewards (id, title, description, emoji, xp_cost, active)
values
  ('11111111-1111-4111-8111-111111111001', 'Warmup-Song wählen', 'Du suchst den Aufwärm-Song für die nächste Probe aus.', '🎵', 50, true),
  ('11111111-1111-4111-8111-111111111002', 'Style-Challenge in der Probe', 'Ein Refrain wird einmal zum Spaß als Reggae, Walzer oder Punk angespielt.', '🎭', 75, true),
  ('11111111-1111-4111-8111-111111111003', 'Setlist-Reihenfolge bestimmen', 'Du bestimmst, in welcher Reihenfolge wir bei der Probe spielen.', '📋', 80, true),
  ('11111111-1111-4111-8111-111111111004', '5 Min. Instrumenten-Tausch', 'Alle tauschen 5 Minuten lang die Instrumente für eine Jam-Runde.', '🎸', 100, true),
  ('11111111-1111-4111-8111-111111111005', 'Waffel- oder Eis-Runde bei der Probe', 'Gemeinsame süße Pause für die ganze Band!', '🧇', 150, true)
on conflict (id) do nothing;

-- 5. Eingelöste Proberaum-Gutscheine
create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  reward_id uuid references public.band_rewards(id) on delete set null,
  reward_title text not null,
  reward_emoji text not null default '🎟️',
  xp_cost integer not null,
  redeemed_by uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'fulfilled')),
  note text not null default '',
  fulfilled_by uuid references public.profiles(id) on delete set null,
  fulfilled_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.reward_redemptions enable row level security;

create policy "Bandmitglieder lesen Einlösungen"
  on public.reward_redemptions for select to authenticated
  using (true);

create policy "Bandmitglieder lösen Belohnungen ein"
  on public.reward_redemptions for insert to authenticated
  with check (auth.uid() = redeemed_by);

create policy "Admins haken Einlösungen ab"
  on public.reward_redemptions for update to authenticated
  using (public.is_admin());

create policy "Admins löschen Einlösungen"
  on public.reward_redemptions for delete to authenticated
  using (public.is_admin());
