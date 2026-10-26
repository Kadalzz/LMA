create type public.announcement_category as enum ('news', 'maintenance', 'achievement');

alter table public.announcements
  add column category public.announcement_category not null default 'news';

update public.announcements set category = 'maintenance' where title ilike '%maintenance%';
update public.announcements set category = 'achievement' where title ilike 'congrats%';
