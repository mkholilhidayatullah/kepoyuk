-- ============================================================================
-- KepoYuk — Skema Supabase: Login Google + Koin Kepo server-side + Leaderboard
-- ============================================================================
-- Cara pakai: buka Supabase Dashboard → SQL Editor → tempel SELURUH file ini
-- → Run. Aman dijalankan ulang (idempotent sebisa mungkin: pakai IF NOT EXISTS
-- dan CREATE OR REPLACE; policy dibuat ulang dengan DROP POLICY IF EXISTS).
--
-- Prinsip keamanan:
--   * Saldo koin (profiles.coins) TIDAK bisa diubah langsung oleh klien.
--     Satu-satunya jalan mengubahnya adalah RPC award_event() (security
--     definer) yang menegakkan aturan ekonomi di server.
--   * Tabel completions TIDAK menerima INSERT langsung dari klien — semua
--     baris ditulis oleh award_event(). Klien hanya boleh MEMBACA miliknya.
--   * Tamu (anon) hanya boleh membaca leaderboard (display_name, avatar,
--     coins lewat policy select publik di profiles).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabel profiles
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url   text,
  coins        integer not null default 0 check (coins >= 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is 'Profil pemain KepoYuk; coins hanya berubah lewat RPC award_event().';

-- ----------------------------------------------------------------------------
-- 2. Tabel completions (buku besar perolehan koin)
-- ----------------------------------------------------------------------------
create table if not exists public.completions (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  quiz_id    text not null,
  kind       text not null check (kind in ('complete_first', 'complete_repeat', 'share')),
  coins      integer not null check (coins >= 0),
  created_at timestamptz not null default now()
);

comment on table public.completions is 'Satu baris per event koin yang dibayar server. Ditulis HANYA oleh award_event().';

-- Satu 'complete_first' per (user, kuis) — selamanya.
create unique index if not exists completions_first_once
  on public.completions (user_id, quiz_id)
  where kind = 'complete_first';

-- Satu 'share' berbayar per (user, kuis) — selamanya.
create unique index if not exists completions_share_once
  on public.completions (user_id, quiz_id)
  where kind = 'share';

-- Indeks bantu untuk hitungan pengulangan harian & riwayat per user.
create index if not exists completions_user_quiz_idx
  on public.completions (user_id, quiz_id, kind, created_at);

-- ----------------------------------------------------------------------------
-- 3. Trigger updated_at untuk profiles
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Trigger: buat baris profiles otomatis saat user auth baru mendaftar
--    (nama & avatar diambil dari metadata akun Google)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      nullif(split_part(coalesce(new.email, ''), '@', 1), '')
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 5. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.completions enable row level security;

-- profiles: boleh DIBACA semua orang (dasar leaderboard publik).
drop policy if exists profiles_select_all on public.profiles;
create policy profiles_select_all
  on public.profiles
  for select
  to anon, authenticated
  using (true);

-- profiles: pemilik boleh UPDATE barisnya sendiri, tetapi izin kolom di bawah
-- membatasi kolom yang boleh diubah hanya display_name & avatar_url —
-- kolom coins TIDAK diberikan ke klien sama sekali.
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- completions: pemilik boleh MEMBACA riwayatnya sendiri.
drop policy if exists completions_select_own on public.completions;
create policy completions_select_own
  on public.completions
  for select
  to authenticated
  using (auth.uid() = user_id);

-- completions: TIDAK ada policy INSERT/UPDATE/DELETE untuk klien.
-- Penulisan hanya lewat award_event() (security definer, melewati RLS
-- secara terkendali). Ini disengaja: kalau klien boleh insert langsung,
-- mereka bisa menulis baris palsu dan mengacaukan aturan anti-farming.

-- ----------------------------------------------------------------------------
-- 6. Izin (grants) — kunci kolom coins dari klien
-- ----------------------------------------------------------------------------
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to anon, authenticated;
-- Hanya dua kolom ini yang boleh diubah pemilik lewat policy di atas:
grant update (display_name, avatar_url) on table public.profiles to authenticated;
-- INSERT profiles hanya oleh trigger handle_new_user(); DELETE tidak untuk klien.

revoke all on table public.completions from anon, authenticated;
grant select on table public.completions to authenticated;
-- INSERT/UPDATE/DELETE completions: tidak diberikan ke klien sama sekali.

-- ----------------------------------------------------------------------------
-- 7. RPC award_event — satu-satunya jalan mendapat koin saat login
-- ----------------------------------------------------------------------------
-- Aturan ekonomi (sama seperti mesin lokal coins.js, ditegakkan di server):
--   complete_first  : +10, hanya jika user BELUM pernah menyelesaikan kuis
--                     itu (belum ada baris complete_first/complete_repeat).
--   complete_repeat : +2, hanya jika kuis itu sudah pernah diselesaikan,
--                     maksimum 3 pengulangan berbayar per kuis per hari
--                     (hari menurut zona waktu Asia/Jakarta).
--   share           : +5, hanya sekali per kuis selamanya.
-- Event yang tidak memenuhi syarat TIDAK error: fungsi mengembalikan saldo
-- saat ini tanpa memberi koin (klien menampilkan saldo server apa adanya).
-- Mengembalikan: saldo koin terbaru (integer).
-- ----------------------------------------------------------------------------
create or replace function public.award_event(p_quiz_id text, p_kind text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user    uuid := auth.uid();
  v_amount  integer;
  v_balance integer;
  v_repeats integer;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- Validasi input: jenis event harus dikenal.
  if p_kind is null or p_kind not in ('complete_first', 'complete_repeat', 'share') then
    raise exception 'invalid_kind' using errcode = '22023';
  end if;

  -- Validasi input: id kuis hanya boleh huruf kecil, angka, dan strip.
  if p_quiz_id is null
     or length(p_quiz_id) = 0
     or length(p_quiz_id) > 80
     or p_quiz_id !~ '^[a-z0-9-]+$' then
    raise exception 'invalid_quiz_id' using errcode = '22023';
  end if;

  -- Kunci per-pengguna selama transaksi ini: cegah race condition dari
  -- dua tab/perangkat yang menyelesaikan kuis di detik yang sama.
  perform pg_advisory_xact_lock(hashtext(v_user::text)::bigint);

  -- Jaring pengaman: pastikan baris profil ada (mis. user lama yang
  -- mendaftar sebelum trigger dipasang).
  insert into public.profiles (id, display_name, avatar_url)
  values (
    v_user,
    coalesce(
      auth.jwt() -> 'user_metadata' ->> 'full_name',
      auth.jwt() -> 'user_metadata' ->> 'name'
    ),
    coalesce(
      auth.jwt() -> 'user_metadata' ->> 'avatar_url',
      auth.jwt() -> 'user_metadata' ->> 'picture'
    )
  )
  on conflict (id) do nothing;

  select coins into v_balance from public.profiles where id = v_user;

  if p_kind = 'complete_first' then
    if exists (
      select 1 from public.completions
      where user_id = v_user and quiz_id = p_quiz_id
        and kind in ('complete_first', 'complete_repeat')
    ) then
      return v_balance;  -- sudah pernah selesai: tidak ada koin baru
    end if;
    v_amount := 10;

  elsif p_kind = 'complete_repeat' then
    if not exists (
      select 1 from public.completions
      where user_id = v_user and quiz_id = p_quiz_id
        and kind = 'complete_first'
    ) then
      return v_balance;  -- belum pernah selesai: pengulangan tidak dibayar
    end if;
    select count(*) into v_repeats
    from public.completions
    where user_id = v_user and quiz_id = p_quiz_id
      and kind = 'complete_repeat'
      and (created_at at time zone 'Asia/Jakarta')::date
          = (now() at time zone 'Asia/Jakarta')::date;
    if v_repeats >= 3 then
      return v_balance;  -- batas 3 pengulangan berbayar per kuis per hari
    end if;
    v_amount := 2;

  else  -- p_kind = 'share'
    if exists (
      select 1 from public.completions
      where user_id = v_user and quiz_id = p_quiz_id
        and kind = 'share'
    ) then
      return v_balance;  -- bonus share hanya sekali per kuis
    end if;
    v_amount := 5;
  end if;

  -- Tulis buku besar + naikkan saldo secara atomik (satu transaksi).
  insert into public.completions (user_id, quiz_id, kind, coins)
  values (v_user, p_quiz_id, p_kind, v_amount);

  update public.profiles
     set coins = coins + v_amount
   where id = v_user
  returning coins into v_balance;

  return v_balance;
end;
$$;

comment on function public.award_event(text, text) is
  'Beri koin untuk event kuis (complete_first/complete_repeat/share) dengan aturan anti-farming di server. Mengembalikan saldo terbaru.';

revoke all on function public.award_event(text, text) from public, anon;
grant execute on function public.award_event(text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 8. RPC leaderboard — peringkat global publik
-- ----------------------------------------------------------------------------
-- Mengembalikan p_limit pemain teratas berdasarkan koin.
-- Boleh dipanggil tamu (anon) maupun user login: isinya hanya nama tampilan,
-- avatar, dan koin — data yang memang dipajang publik.
-- ----------------------------------------------------------------------------
create or replace function public.leaderboard(p_limit integer default 20)
returns table (display_name text, avatar_url text, coins integer)
language sql
security definer
set search_path = public
stable
as $$
  select p.display_name, p.avatar_url, p.coins
  from public.profiles p
  order by p.coins desc, p.created_at asc
  limit least(greatest(coalesce(p_limit, 20), 1), 100);
$$;

comment on function public.leaderboard(integer) is
  'Papan skor global KepoYuk: pemain dengan Koin Kepo terbanyak.';

revoke all on function public.leaderboard(integer) from public;
grant execute on function public.leaderboard(integer) to anon, authenticated;

-- ============================================================================
-- Selesai. Langkah berikutnya ada di INTEGRATION-NOTES.md (langkah 3 dst.).
-- ============================================================================
