-- ============================================================================
-- #Hashtag SongLab - Migration 002: Backup & Restore (max. 5 Backups, Admin-only)
-- ============================================================================

-- 1. Metadaten-Tabelle für gespeicherte Backups
create table if not exists public.backups (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  label text not null default 'Manuelles Backup',
  format_version text not null default '1.0.0',
  schema_version integer not null default 1,
  size_bytes bigint not null default 0,
  stats jsonb not null default '{}'::jsonb,
  storage_path text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.backups enable row level security;

create policy "Nur Admins lesen Backups"
  on public.backups for select to authenticated
  using (public.is_admin());

create policy "Nur Admins erstellen Backups"
  on public.backups for insert to authenticated
  with check (public.is_admin());

create policy "Nur Admins löschen Backups"
  on public.backups for delete to authenticated
  using (public.is_admin());

-- 2. Privater Storage-Bucket für Backup-ZIPs (nicht öffentlich!)
insert into storage.buckets (id, name, public)
values ('song-backups', 'song-backups', false)
on conflict (id) do nothing;

create policy "Nur Admins laden Backups hoch"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'song-backups' and public.is_admin());

create policy "Nur Admins lesen Backup-Dateien"
  on storage.objects for select to authenticated
  using (bucket_id = 'song-backups' and public.is_admin());

create policy "Nur Admins löschen Backup-Dateien"
  on storage.objects for delete to authenticated
  using (bucket_id = 'song-backups' and public.is_admin());
