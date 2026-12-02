-- StudyHub merge: personal subject folders, flashcards, messaging, focus sessions.
-- Realtime (presence + message inserts) is delivered by Supabase Realtime.

-- ── Personal subject folders ────────────────────────────────────────────────
create table if not exists public.study_subjects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  color text not null default '#BFE0FF',
  catalog_subject_id uuid references public.subjects(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, name)
);
create index if not exists study_subjects_owner_idx on public.study_subjects(owner_id);

-- ── Flashcards: subject_id is NOT NULL, so a card can never exist without a folder
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.study_subjects(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  front text not null check (char_length(btrim(front)) between 1 and 600),
  back text not null check (char_length(btrim(back)) between 1 and 1200),
  mastered boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists flashcards_subject_idx on public.flashcards(subject_id, created_at desc);
create index if not exists flashcards_owner_idx on public.flashcards(owner_id);

-- A card's owner must always match its folder's owner.
create or replace function public.flashcards_enforce_owner()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.study_subjects s where s.id = new.subject_id and s.owner_id = new.owner_id) then
    raise exception 'Flashcard must belong to one of your subjects';
  end if;
  return new;
end $$;
drop trigger if exists flashcards_owner_check on public.flashcards;
create trigger flashcards_owner_check before insert or update of subject_id, owner_id on public.flashcards
  for each row execute function public.flashcards_enforce_owner();

drop trigger if exists study_subjects_updated_at on public.study_subjects;
create trigger study_subjects_updated_at before update on public.study_subjects
  for each row execute function public.set_updated_at();

-- ── Focus timer sessions ────────────────────────────────────────────────────
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.study_subjects(id) on delete set null,
  minutes integer not null check (minutes between 1 and 600),
  created_at timestamptz not null default now()
);
create index if not exists study_sessions_user_idx on public.study_sessions(user_id, created_at desc);

-- ── Direct messages ─────────────────────────────────────────────────────────
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> receiver_id)
);
create index if not exists messages_receiver_idx on public.messages(receiver_id, read_at, created_at desc);
create index if not exists messages_pair_idx on public.messages(sender_id, receiver_id, created_at desc);

-- Receivers may only stamp read_at; message content is immutable.
create or replace function public.messages_guard_update()
returns trigger language plpgsql as $$
begin
  if new.sender_id <> old.sender_id or new.receiver_id <> old.receiver_id
     or new.body <> old.body or new.created_at <> old.created_at then
    raise exception 'Messages cannot be edited';
  end if;
  return new;
end $$;
drop trigger if exists messages_guard on public.messages;
create trigger messages_guard before update on public.messages
  for each row execute function public.messages_guard_update();

create or replace function public.mark_conversation_read(partner uuid)
returns void language sql security invoker set search_path = public as $$
  update public.messages set read_at = now()
  where receiver_id = auth.uid() and sender_id = partner and read_at is null;
$$;

-- ── RLS ─────────────────────────────────────────────────────────────────────
alter table public.study_subjects enable row level security;
alter table public.flashcards enable row level security;
alter table public.study_sessions enable row level security;
alter table public.messages enable row level security;

drop policy if exists "study_subjects own" on public.study_subjects;
create policy "study_subjects own" on public.study_subjects for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "flashcards own" on public.flashcards;
create policy "flashcards own" on public.flashcards for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "study_sessions own" on public.study_sessions;
create policy "study_sessions own" on public.study_sessions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "messages read own" on public.messages;
create policy "messages read own" on public.messages for select to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid());
drop policy if exists "messages send" on public.messages;
create policy "messages send" on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and read_at is null);
drop policy if exists "messages mark read" on public.messages;
create policy "messages mark read" on public.messages for update to authenticated
  using (receiver_id = auth.uid()) with check (receiver_id = auth.uid());
drop policy if exists "messages delete own" on public.messages;
create policy "messages delete own" on public.messages for delete to authenticated
  using (sender_id = auth.uid());

-- ── Realtime: new messages are pushed to clients (RLS still applies) ───────
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; when undefined_object then null; end $$;
alter table public.messages replica identity full;

-- ── API access (needed when the project was created with "Grant API access to new tables automatically" OFF)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
