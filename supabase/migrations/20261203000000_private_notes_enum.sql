-- Step 1 of 2 — run this file FIRST, on its own.
-- Adds "private": a note only its author can see (not the community,
-- not the department, not moderators).
alter type public.note_visibility add value if not exists 'private';
