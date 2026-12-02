-- StudyHub blue theme: move department note colours from warm sticky-note tones to the cool palette.
update public.departments set color = case id
  when 'as'     then '#D6DDFF'
  when 'bus'    then '#BFE0FF'
  when 'cs'     then '#A7E8FF'
  when 'ccje'   then '#C7D2FE'
  when 'eng'    then '#B8F0E0'
  when 'cit'    then '#9FE8F0'
  when 'cihtm'  then '#BAE6FD'
  when 'edu'    then '#E0D4FF'
  else color end;

-- Profiles still using the old default yellow avatar get the new theme cyan.
update public.profiles set avatar_color = '#4DD8FF' where upper(avatar_color) in ('#FFD84D', '#FFD34D');
alter table public.profiles alter column avatar_color set default '#4DD8FF';
