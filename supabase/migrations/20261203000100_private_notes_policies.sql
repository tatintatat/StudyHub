-- Step 2 of 2 — run this AFTER step 1 has finished.
-- Private notes are readable by their author only.

drop policy if exists "notes read" on public.notes;
create policy "notes read" on public.notes for select to authenticated
  using (
    (status = 'verified' and (visibility = 'community' or (visibility = 'department' and department_id = public.current_department())))
    or author_id = auth.uid()
    or (public.is_moderator() and visibility <> 'private')
  );

-- Files attached to a private note follow the same rule.
drop policy if exists "note files read" on storage.objects;
create policy "note files read" on storage.objects for select to authenticated
  using (
    bucket_id = 'note-files'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.notes n
        where n.file_path = name
          and (
            n.author_id = auth.uid()
            or (n.status = 'verified' and (n.visibility = 'community' or (n.visibility = 'department' and n.department_id = public.current_department())))
            or (public.is_moderator() and n.visibility <> 'private')
          )
      )
    )
  );

-- View / download counters must not touch someone else's private note.
create or replace function public.record_note_download(target_note uuid)
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  next_count integer;
begin
  update public.notes n
     set downloads = downloads + 1
   where n.id = target_note
     and (
       n.author_id = auth.uid()
       or (n.visibility <> 'private' and (n.status = 'verified' or public.is_moderator()))
     )
  returning n.downloads into next_count;
  return coalesce(next_count, 0);
end;
$$;

create or replace function public.record_note_view(target_note uuid)
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  next_count integer;
begin
  update public.notes n
     set views = views + 1
   where n.id = target_note
     and (
       n.author_id = auth.uid()
       or (n.visibility <> 'private' and (n.status = 'verified' or public.is_moderator()))
     )
  returning n.views into next_count;
  return coalesce(next_count, 0);
end;
$$;
