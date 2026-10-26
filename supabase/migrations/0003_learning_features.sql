create table public.calendar_events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  title        text not null,
  description  text,
  type         text not null default 'other' check (type in ('other', 'discussion', 'webinar')),
  starts_at    timestamptz not null,
  ends_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index on public.calendar_events (user_id, starts_at);

create table public.discussion_bookmarks (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  discussion_id  uuid not null references public.discussions (id) on delete cascade,
  created_at     timestamptz not null default now(),
  primary key (user_id, discussion_id)
);

alter table public.calendar_events enable row level security;
alter table public.discussion_bookmarks enable row level security;

create policy "calendar_events: own" on public.calendar_events for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "bookmarks: own" on public.discussion_bookmarks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.refresh_enrollment_progress(p_user uuid, p_course uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_total integer;
  v_done integer;
  v_pct numeric;
begin
  select count(*) into v_total
  from lessons l join modules m on m.id = l.module_id
  where m.course_id = p_course;

  select count(*) into v_done
  from lesson_progress lp
  join lessons l on l.id = lp.lesson_id
  join modules m on m.id = l.module_id
  where m.course_id = p_course and lp.user_id = p_user;

  v_pct := case when v_total = 0 then 0 else round(v_done * 100.0 / v_total, 2) end;

  update enrollments set
    progress_percent = least(v_pct, 100),
    status = case when v_pct >= 100 then 'completed'::enrollment_status
                  when v_pct > 0 then 'in_progress'::enrollment_status
                  else 'not_started'::enrollment_status end,
    completed_at = case when v_pct >= 100 then coalesce(completed_at, now()) else null end,
    last_accessed_at = now()
  where user_id = p_user and course_id = p_course;
end $$;

create or replace function public.on_lesson_progress_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_row lesson_progress;
  v_course uuid;
begin
  v_row := coalesce(new, old);
  select m.course_id into v_course
  from lessons l join modules m on m.id = l.module_id
  where l.id = v_row.lesson_id;
  if v_course is not null then
    perform refresh_enrollment_progress(v_row.user_id, v_course);
  end if;
  return null;
end $$;

create trigger lesson_progress_refresh after insert or delete on public.lesson_progress
  for each row execute function public.on_lesson_progress_change();

create or replace function public.refresh_course_duration()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_module uuid;
  v_course uuid;
begin
  v_module := coalesce(new.module_id, old.module_id);
  select course_id into v_course from modules where id = v_module;
  update courses set duration_minutes = coalesce((
    select sum(l.duration_minutes) from lessons l join modules m on m.id = l.module_id where m.course_id = v_course
  ), 0) where id = v_course;
  return null;
end $$;

create trigger lessons_refresh_duration after insert or update or delete on public.lessons
  for each row execute function public.refresh_course_duration();

create or replace function public.issue_certificate_on_completion()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_score numeric;
begin
  if new.status = 'completed' and old.status is distinct from 'completed'
     and coalesce((select (value ->> 'certificate_enabled')::boolean from app_settings where key = 'defaults'), true) then
    select round(avg(best), 2) into v_score from (
      select max(qa.score) as best
      from quiz_attempts qa join quizzes q on q.id = qa.quiz_id
      where q.course_id = new.course_id and qa.user_id = new.user_id and qa.submitted_at is not null
      group by qa.quiz_id
    ) s;

    insert into certificates (user_id, course_id, final_score)
    values (new.user_id, new.course_id, coalesce(v_score, 100))
    on conflict (user_id, course_id) do nothing;
  end if;
  return new;
end $$;

create trigger enrollments_issue_certificate after update on public.enrollments
  for each row execute function public.issue_certificate_on_completion();

create or replace function public.submit_quiz(p_attempt uuid, p_answers jsonb)
returns public.quiz_attempts language plpgsql security definer set search_path = public as $$
declare
  v_attempt quiz_attempts;
  v_quiz quizzes;
  v_total integer;
  v_earned integer;
  v_score numeric;
begin
  select * into v_attempt from quiz_attempts where id = p_attempt and user_id = auth.uid();
  if v_attempt.id is null then
    raise exception 'Attempt not found';
  end if;
  if v_attempt.submitted_at is not null then
    return v_attempt;
  end if;

  select * into v_quiz from quizzes where id = v_attempt.quiz_id;

  select coalesce(sum(q.points), 0),
         coalesce(sum(case when (p_answers ->> q.id::text)::int = k.correct_option then q.points else 0 end), 0)
  into v_total, v_earned
  from quiz_questions q
  left join quiz_answer_keys k on k.question_id = q.id
  where q.quiz_id = v_attempt.quiz_id;

  v_score := case when v_total = 0 then 0 else round(v_earned * 100.0 / v_total, 2) end;

  update quiz_attempts set
    answers = coalesce(p_answers, '{}'::jsonb),
    score = v_score,
    passed = v_score >= v_quiz.passing_score,
    submitted_at = now()
  where id = p_attempt
  returning * into v_attempt;

  return v_attempt;
end $$;

create or replace function public.get_quiz_review(p_attempt uuid)
returns table (question_id uuid, correct_option integer)
language sql stable security definer set search_path = public as $$
  select k.question_id, k.correct_option
  from quiz_attempts a
  join quiz_questions q on q.quiz_id = a.quiz_id
  join quiz_answer_keys k on k.question_id = q.id
  where a.id = p_attempt
    and a.submitted_at is not null
    and (a.user_id = auth.uid() or public.is_staff())
$$;

create or replace function public.live_session_counts()
returns table (session_id uuid, registered bigint)
language sql stable security definer set search_path = public as $$
  select session_id, count(*) from live_session_registrations group by session_id
$$;

create or replace function public.course_enrollment_counts()
returns table (course_id uuid, enrolled bigint)
language sql stable security definer set search_path = public as $$
  select course_id, count(*) from enrollments group by course_id
$$;

create or replace function public.increment_discussion_view(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update discussions set view_count = view_count + 1 where id = p_id
$$;

create or replace function public.increment_resource_download(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update resources set download_count = download_count + 1 where id = p_id
$$;

create or replace function public.increment_article_view(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update help_articles set view_count = view_count + 1 where id = p_id
$$;

create or replace function public.verify_certificate(p_no text)
returns table (certificate_no text, full_name text, course_title text, issued_at timestamptz, final_score numeric)
language sql stable security definer set search_path = public as $$
  select c.certificate_no, p.full_name, co.title, c.issued_at, c.final_score
  from certificates c
  join profiles p on p.id = c.user_id
  join courses co on co.id = c.course_id
  where c.certificate_no = p_no
$$;

grant execute on function public.verify_certificate(text) to anon, authenticated;

create or replace function public.notify(p_user uuid, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into notifications (user_id, title, body, link) values (p_user, p_title, p_body, p_link)
$$;

create or replace function public.on_submission_graded()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_title text;
begin
  if new.status = 'graded' and old.status is distinct from 'graded' then
    select title into v_title from assignments where id = new.assignment_id;
    perform notify(new.user_id, 'Assignment graded',
      v_title || ' — score ' || coalesce(new.score::text, '-'), '/assignments/' || new.assignment_id);
  end if;
  return new;
end $$;

create trigger submissions_notify_graded after update on public.assignment_submissions
  for each row execute function public.on_submission_graded();

create or replace function public.on_certificate_issued()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_title text;
begin
  select title into v_title from courses where id = new.course_id;
  perform notify(new.user_id, 'Certificate issued', 'Congratulations! You completed ' || v_title || '.',
    '/certificates/' || new.id);
  return new;
end $$;

create trigger certificates_notify after insert on public.certificates
  for each row execute function public.on_certificate_issued();

create or replace function public.on_discussion_reply()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_author uuid;
  v_title text;
begin
  select author_id, title into v_author, v_title from discussions where id = new.discussion_id;
  if v_author is not null and v_author <> new.author_id then
    perform notify(v_author, 'New reply', 'Someone replied to "' || v_title || '".',
      '/discussion/' || new.discussion_id);
  end if;
  return new;
end $$;

create trigger discussion_replies_notify after insert on public.discussion_replies
  for each row execute function public.on_discussion_reply();

create or replace function public.on_announcement_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, title, body, link)
  select id, new.title, new.body, '/dashboard' from profiles where is_active;
  return new;
end $$;

create trigger announcements_notify after insert on public.announcements
  for each row execute function public.on_announcement_created();

create or replace function public.on_ticket_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    perform notify(new.user_id, 'Support ticket updated',
      new.subject || ' is now ' || replace(new.status::text, '_', ' ') || '.', '/help/tickets');
  end if;
  return new;
end $$;

create trigger support_tickets_notify after update on public.support_tickets
  for each row execute function public.on_ticket_status_change();

create policy "avatars: read" on storage.objects for select to authenticated
  using (bucket_id = 'avatars');

insert into public.app_settings (key, value) values
  ('email_notifications', '{"new_enrollment":true,"assignment_due":true,"quiz_result":true,"certificate":true,"announcement":true}'),
  ('defaults', '{"course_visibility":"private","enrollment_type":"self","certificate_enabled":true,"course_category":"general-skills","user_role":"learner"}')
on conflict (key) do nothing;

insert into storage.buckets (id, name, public) values ('thumbnails', 'thumbnails', true)
on conflict (id) do nothing;

create policy "thumbnails: read" on storage.objects for select to authenticated
  using (bucket_id = 'thumbnails');
create policy "thumbnails: staff manage" on storage.objects for all to authenticated
  using (bucket_id = 'thumbnails' and public.is_staff())
  with check (bucket_id = 'thumbnails' and public.is_staff());
