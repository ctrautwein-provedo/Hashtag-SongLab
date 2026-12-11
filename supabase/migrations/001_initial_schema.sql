-- ============================================================================
-- #Hashtag SongLab - Initiales Supabase-Datenbankschema
-- Auszuführen im Supabase SQL Editor (Projektregion empfohlen: EU Frankfurt)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Band-Einstellungen (z. B. Einladungscode, Band-Name)
create table if not exists public.band_settings (
  id integer primary key default 1 check (id = 1),
  band_name text not null default '#Hashtag',
  invite_code text not null default 'HASHTAG-LEIPZIG',
  updated_at timestamptz not null default now()
);

insert into public.band_settings (id, band_name, invite_code)
values (1, '#Hashtag', 'HASHTAG-LEIPZIG')
on conflict (id) do nothing;

-- 2. Benutzerprofile (verknüpft mit auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  instruments text[] not null default '{}',
  avatar_color text not null default '#f59e0b',
  xp integer not null default 0,
  badges text[] not null default '{}',
  email_notifications boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Songs
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  idea text not null default '',
  status text not null default 'spark' check (status in ('spark', 'in_progress', 'rehearsal_ready', 'live_ready')),
  genres text[] not null default '{}',
  vibes text[] not null default '{}',
  musical_key text not null default '',
  bpm integer,
  notes text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Song-Bausteine (Intro, Strophe, Refrain, Bridge, Outro, Instrumental)
create table if not exists public.song_sections (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  section_type text not null check (section_type in ('intro', 'verse', 'pre_chorus', 'chorus', 'bridge', 'outro', 'instrumental')),
  label text not null,
  content text not null default '',
  position integer not null default 0,
  updated_by uuid not null references public.profiles(id) on delete restrict,
  updated_at timestamptz not null default now()
);

-- 5. Text-Versionierung (Snapshots pro Baustein)
create table if not exists public.section_versions (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.song_sections(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  version_number integer not null,
  content text not null,
  change_note text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

-- 6. Kommentare & Text-Alternativen pro Baustein (oder allgemein am Song)
create table if not exists public.section_comments (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  section_id uuid references public.song_sections(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null,
  is_suggestion boolean not null default false,
  suggested_content text,
  accepted boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Musik-Ideen & Medien-Uploads (Audio, PDF, Text, MusicXML)
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  section_id uuid references public.song_sections(id) on delete set null,
  title text not null,
  file_type text not null check (file_type in ('audio', 'pdf', 'text', 'musicxml')),
  mime_type text not null,
  storage_path text not null,
  public_url text not null,
  text_content text,
  instruments text[] not null default '{}',
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

-- 8. Audio-Zeitstempel-Kommentare (SoundCloud-Stil)
create table if not exists public.audio_markers (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null references public.media_assets(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  timestamp_seconds double precision not null,
  comment text not null,
  author_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

-- 9. Offene Quests / Hilferufe am Song
create table if not exists public.song_quests (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  title text not null,
  description text not null default '',
  xp_reward integer not null default 30,
  instrument_tag text,
  status text not null default 'open' check (status in ('open', 'completed')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  completed_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 10. Kudos / Props (Wertschätzung)
create table if not exists public.kudos (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  target_type text not null check (target_type in ('song', 'section', 'media', 'comment')),
  target_id uuid not null,
  kind text not null check (kind in ('fire_line', 'fat_groove', 'goosebumps')),
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (target_type, target_id, kind, from_user_id)
);

-- 11. Aktivitäts-Feed
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  song_id uuid references public.songs(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  action_type text not null,
  summary text not null,
  xp_awarded integer not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security (RLS): Nur eingeloggte Bandmitglieder haben Zugriff
-- ============================================================================
alter table public.band_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.songs enable row level security;
alter table public.song_sections enable row level security;
alter table public.section_versions enable row level security;
alter table public.section_comments enable row level security;
alter table public.media_assets enable row level security;
alter table public.audio_markers enable row level security;
alter table public.song_quests enable row level security;
alter table public.kudos enable row level security;
alter table public.activities enable row level security;

-- Hilfsfunktion: Ist aktueller Nutzer Admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Einladungscode prüfen (auch vor dem Login bei Registrierung aufrufbar)
create or replace function public.verify_invite_code(code_input text)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.band_settings
    where id = 1 and upper(trim(invite_code)) = upper(trim(code_input))
  );
$$;

-- Policies für band_settings
create policy "Bandmitglieder lesen Einstellungen"
  on public.band_settings for select to authenticated using (true);
create policy "Admins ändern Einstellungen"
  on public.band_settings for update to authenticated using (public.is_admin());

-- Policies für profiles
create policy "Bandmitglieder sehen alle Profile"
  on public.profiles for select to authenticated using (true);
create policy "Nutzer erstellen eigenes Profil"
  on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Nutzer oder Admins bearbeiten Profile"
  on public.profiles for update to authenticated using (auth.uid() = id or public.is_admin());
create policy "Admins löschen andere Profile"
  on public.profiles for delete to authenticated using (public.is_admin() and id <> auth.uid());

-- Policies für Songs & alle kollaborativen Tabellen (alle Bandmitglieder gleichberechtigt, Löschen von Songs nur Ersteller/Admin)
create policy "Bandmitglieder lesen Songs" on public.songs for select to authenticated using (true);
create policy "Bandmitglieder erstellen Songs" on public.songs for insert to authenticated with check (auth.uid() = created_by);
create policy "Bandmitglieder bearbeiten Songs" on public.songs for update to authenticated using (true);
create policy "Ersteller oder Admin löscht Songs" on public.songs for delete to authenticated using (auth.uid() = created_by or public.is_admin());

create policy "Bandmitglieder nutzen Bausteine" on public.song_sections for all to authenticated using (true) with check (true);
create policy "Bandmitglieder nutzen Versionen" on public.section_versions for all to authenticated using (true) with check (true);
create policy "Bandmitglieder nutzen Kommentare" on public.section_comments for all to authenticated using (true) with check (true);
create policy "Bandmitglieder nutzen Medien" on public.media_assets for all to authenticated using (true) with check (true);
create policy "Bandmitglieder nutzen Audio-Marker" on public.audio_markers for all to authenticated using (true) with check (true);
create policy "Bandmitglieder nutzen Quests" on public.song_quests for all to authenticated using (true) with check (true);
create policy "Bandmitglieder nutzen Kudos" on public.kudos for all to authenticated using (true) with check (true);
create policy "Bandmitglieder nutzen Aktivitäten" on public.activities for all to authenticated using (true) with check (true);

-- ============================================================================
-- Storage Bucket für Musik-Dateien (Audio, PDF, Text, MusicXML)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('song-media', 'song-media', true)
on conflict (id) do nothing;

create policy "Bandmitglieder laden Medien hoch"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'song-media');

create policy "Medien lesbar"
  on storage.objects for select to authenticated
  using (bucket_id = 'song-media');

create policy "Admins oder Uploader löschen Medien"
  on storage.objects for delete to authenticated
  using (bucket_id = 'song-media' and (auth.uid() = owner or public.is_admin()));
