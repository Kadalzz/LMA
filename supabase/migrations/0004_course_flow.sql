create type public.quiz_kind as enum ('quiz', 'pre_test', 'post_test');
create type public.request_status as enum ('pending', 'approved', 'rejected');

alter table public.quizzes add column kind public.quiz_kind not null default 'quiz';
create unique index quizzes_one_test_per_course on public.quizzes (course_id, kind) where kind <> 'quiz';

alter table public.courses
  add column start_date date,
  add column end_date date,
  add column requires_approval boolean not null default false,
  add constraint courses_date_order check (start_date is null or end_date is null or end_date >= start_date);

create table public.enrollment_requests (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  course_id     uuid not null references public.courses (id) on delete cascade,
  status        public.request_status not null default 'pending',
  requested_at  timestamptz not null default now(),
  decided_at    timestamptz,
  decided_by    uuid references public.profiles (id) on delete set null,
  unique (user_id, course_id)
);
create index on public.enrollment_requests (course_id, status);

create table public.course_reviews (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  course_id   uuid not null references public.courses (id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, course_id)
);
create index on public.course_reviews (course_id, created_at desc);
create trigger course_reviews_updated_at before update on public.course_reviews
  for each row execute function public.set_updated_at();

create table public.course_feedback (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  course_id         uuid not null references public.courses (id) on delete cascade,
  material_score    smallint not null check (material_score between 1 and 5),
  instructor_score  smallint not null check (instructor_score between 1 and 5),
  suggestion        text,
  created_at        timestamptz not null default now(),
  unique (user_id, course_id)
);
create index on public.course_feedback (course_id, created_at desc);

create or replace function public.course_requires_approval(p_course uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select requires_approval from courses where id = p_course), false)
$$;

create or replace function public.has_completed(p_course uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from enrollments where user_id = auth.uid() and course_id = p_course and status = 'completed')
$$;

create or replace function public.quiz_is_open(p_quiz uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case q.kind
    when 'quiz' then true
    when 'pre_test' then
      exists (select 1 from enrollments e where e.course_id = q.course_id and e.user_id = auth.uid())
      and not exists (select 1 from quiz_attempts a where a.quiz_id = q.id and a.user_id = auth.uid() and a.submitted_at is not null)
    else
      exists (select 1 from enrollments e where e.course_id = q.course_id and e.user_id = auth.uid())
      and not exists (
        select 1 from lessons l join modules m on m.id = l.module_id
        where m.course_id = q.course_id
          and not exists (select 1 from lesson_progress p where p.lesson_id = l.id and p.user_id = auth.uid())
      )
  end
  from quizzes q where q.id = p_quiz
$$;

create or replace function public.protect_enrollment()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and (new.user_id, new.course_id) is distinct from (old.user_id, old.course_id) then
    raise exception 'Enrollment owner and course cannot be changed';
  end if;
  if current_user = 'authenticated' and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.status := 'not_started';
      new.progress_percent := 0;
      new.completed_at := null;
    else
      new.status := old.status;
      new.progress_percent := old.progress_percent;
      new.completed_at := old.completed_at;
    end if;
  end if;
  return new;
end $$;

create trigger enrollments_protect before insert or update on public.enrollments
  for each row execute function public.protect_enrollment();

create or replace function public.protect_attempt()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and (new.user_id, new.quiz_id) is distinct from (old.user_id, old.quiz_id) then
    raise exception 'Attempt owner and quiz cannot be changed';
  end if;
  if current_user = 'authenticated' and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.submitted_at := null;
      new.started_at := now();
    else
      new.submitted_at := old.submitted_at;
      new.started_at := old.started_at;
    end if;
  end if;
  return new;
end $$;

create trigger quiz_attempts_protect before insert or update on public.quiz_attempts
  for each row execute function public.protect_attempt();

create or replace function public.protect_request_keys()
returns trigger language plpgsql as $$
begin
  if (new.user_id, new.course_id) is distinct from (old.user_id, old.course_id) then
    raise exception 'Request owner and course cannot be changed';
  end if;
  return new;
end $$;

create trigger enrollment_requests_protect before update on public.enrollment_requests
  for each row execute function public.protect_request_keys();

create or replace function public.pre_test_done(p_lesson uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (
    select 1
    from lessons l
    join modules m on m.id = l.module_id
    join quizzes q on q.course_id = m.course_id and q.kind = 'pre_test' and q.is_published
    where l.id = p_lesson
      and exists (select 1 from quiz_questions x where x.quiz_id = q.id)
      and not exists (select 1 from quiz_attempts a where a.quiz_id = q.id and a.user_id = auth.uid() and a.submitted_at is not null)
      and not exists (
        select 1 from lesson_progress p
        join lessons pl on pl.id = p.lesson_id
        join modules pm on pm.id = pl.module_id
        where pm.course_id = m.course_id and p.user_id = auth.uid()
      )
  )
$$;

create or replace function public.refresh_enrollment_progress(p_user uuid, p_course uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_total integer;
  v_done integer;
  v_pct numeric;
  v_test uuid;
begin
  select count(*) into v_total
  from lessons l join modules m on m.id = l.module_id
  where m.course_id = p_course;

  select count(*) into v_done
  from lesson_progress lp
  join lessons l on l.id = lp.lesson_id
  join modules m on m.id = l.module_id
  where m.course_id = p_course and lp.user_id = p_user;

  select q.id into v_test
  from quizzes q
  where q.course_id = p_course and q.kind = 'post_test' and q.is_published
    and exists (select 1 from quiz_questions x where x.quiz_id = q.id)
    and not exists (select 1 from certificates c where c.user_id = p_user and c.course_id = p_course);

  if v_test is not null then
    v_total := v_total + 1;
    if exists (select 1 from quiz_attempts a where a.quiz_id = v_test and a.user_id = p_user and a.passed) then
      v_done := v_done + 1;
    end if;
  end if;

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

revoke execute on function public.refresh_enrollment_progress(uuid, uuid) from public, anon, authenticated;

create or replace function public.on_post_test_submitted()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_quiz quizzes;
begin
  if new.passed and old.submitted_at is null and new.submitted_at is not null then
    select * into v_quiz from quizzes where id = new.quiz_id;
    if v_quiz.kind = 'post_test' then
      perform refresh_enrollment_progress(new.user_id, v_quiz.course_id);
    end if;
  end if;
  return null;
end $$;

create trigger quiz_attempts_post_test after update on public.quiz_attempts
  for each row execute function public.on_post_test_submitted();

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
      where q.course_id = new.course_id and q.kind <> 'pre_test' and qa.user_id = new.user_id and qa.submitted_at is not null
      group by qa.quiz_id
    ) s;

    insert into certificates (user_id, course_id, final_score)
    values (new.user_id, new.course_id, coalesce(v_score, 100))
    on conflict (user_id, course_id) do nothing;
  end if;
  return new;
end $$;

create or replace function public.on_enrollment_request_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_course courses;
  v_name text;
begin
  select * into v_course from courses where id = new.course_id;

  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    select full_name into v_name from profiles where id = new.user_id;
    perform notify(p.id, 'Permintaan masuk course', v_name || ' meminta akses ke "' || v_course.title || '".',
      '/admin/courses/' || new.course_id || '/requests')
    from profiles p
    where p.is_active and (p.role = 'admin' or p.id = v_course.instructor_id);
  elsif tg_op = 'UPDATE' and new.status = 'approved' and old.status is distinct from 'approved' then
    insert into enrollments (user_id, course_id) values (new.user_id, new.course_id)
    on conflict (user_id, course_id) do nothing;
    perform notify(new.user_id, 'Permintaan disetujui', 'Kamu sudah terdaftar di "' || v_course.title || '".',
      '/courses/' || v_course.slug);
  elsif tg_op = 'UPDATE' and new.status = 'rejected' and old.status is distinct from 'rejected' then
    perform notify(new.user_id, 'Permintaan ditolak', 'Permintaan akses ke "' || v_course.title || '" ditolak.',
      '/courses/' || v_course.slug);
  end if;
  return null;
end $$;

create trigger enrollment_requests_change after insert or update on public.enrollment_requests
  for each row execute function public.on_enrollment_request_change();

create or replace function public.clear_enrollment_request()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    delete from enrollment_requests where user_id = new.user_id and course_id = new.course_id and status = 'pending';
    if exists (
      select 1 from lesson_progress p
      join lessons l on l.id = p.lesson_id
      join modules m on m.id = l.module_id
      where m.course_id = new.course_id and p.user_id = new.user_id
    ) then
      perform refresh_enrollment_progress(new.user_id, new.course_id);
    end if;
  else
    delete from enrollment_requests where user_id = old.user_id and course_id = old.course_id;
  end if;
  return null;
end $$;

create trigger enrollments_clear_request after insert or delete on public.enrollments
  for each row execute function public.clear_enrollment_request();

alter table public.enrollment_requests enable row level security;
alter table public.course_reviews enable row level security;
alter table public.course_feedback enable row level security;

create policy "enrollments: approval required" on public.enrollments as restrictive for insert to authenticated
  with check (public.is_staff() or not public.course_requires_approval(course_id));

create policy "quiz_attempts: test must be open" on public.quiz_attempts as restrictive for insert to authenticated
  with check (public.is_staff() or public.quiz_is_open(quiz_id));

create policy "lesson_progress: pre-test first" on public.lesson_progress as restrictive for insert to authenticated
  with check (public.is_staff() or public.pre_test_done(lesson_id));

create policy "requests: own read" on public.enrollment_requests for select to authenticated
  using (user_id = auth.uid());
create policy "requests: own insert" on public.enrollment_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and decided_at is null and decided_by is null and public.course_requires_approval(course_id));
create policy "requests: own resubmit" on public.enrollment_requests for update to authenticated
  using (user_id = auth.uid() and status = 'rejected')
  with check (user_id = auth.uid() and status = 'pending' and decided_at is null and decided_by is null);
create policy "requests: own cancel" on public.enrollment_requests for delete to authenticated
  using (user_id = auth.uid() and status = 'pending');
create policy "requests: staff manage" on public.enrollment_requests for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "reviews: read" on public.course_reviews for select to authenticated using (true);
create policy "reviews: own insert" on public.course_reviews for insert to authenticated
  with check (user_id = auth.uid() and public.has_completed(course_id));
create policy "reviews: own update" on public.course_reviews for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.has_completed(course_id));
create policy "reviews: own delete" on public.course_reviews for delete to authenticated
  using (user_id = auth.uid());
create policy "reviews: staff delete" on public.course_reviews for delete to authenticated
  using (public.is_staff());

create policy "feedback: own read" on public.course_feedback for select to authenticated
  using (user_id = auth.uid());
create policy "feedback: own insert" on public.course_feedback for insert to authenticated
  with check (user_id = auth.uid() and public.has_completed(course_id));
create policy "feedback: own update" on public.course_feedback for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.has_completed(course_id));
create policy "feedback: staff read" on public.course_feedback for select to authenticated
  using (public.is_staff());

create or replace function public.get_quiz_review(p_attempt uuid)
returns table (question_id uuid, correct_option integer)
language sql stable security definer set search_path = public as $$
  select k.question_id, k.correct_option
  from quiz_attempts a
  join quizzes z on z.id = a.quiz_id
  join quiz_questions q on q.quiz_id = a.quiz_id
  join quiz_answer_keys k on k.question_id = q.id
  where a.id = p_attempt
    and a.submitted_at is not null
    and (public.is_staff() or (a.user_id = auth.uid() and (z.kind = 'quiz' or (z.kind = 'post_test' and a.passed))))
$$;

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
  if v_quiz.kind = 'pre_test' and exists (
    select 1 from quiz_attempts where quiz_id = v_quiz.id and user_id = v_attempt.user_id and submitted_at is not null
  ) then
    raise exception 'Pre-test already submitted';
  end if;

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
