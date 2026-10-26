create extension if not exists "pgcrypto";

create type public.user_role         as enum ('learner', 'instructor', 'admin');
create type public.course_level      as enum ('beginner', 'intermediate', 'advanced', 'all_level');
create type public.course_type       as enum ('self_paced', 'live_session', 'blended', 'workshop');
create type public.course_status     as enum ('draft', 'published', 'archived');
create type public.enrollment_status as enum ('not_started', 'in_progress', 'completed');
create type public.lesson_type       as enum ('video', 'pdf', 'text', 'file');
create type public.work_type         as enum ('individual', 'group');
create type public.submission_status as enum ('in_progress', 'submitted', 'graded');
create type public.discussion_type   as enum ('question', 'discussion', 'resource', 'feedback');
create type public.ticket_status     as enum ('open', 'in_progress', 'resolved', 'closed');
create type public.path_level        as enum ('basic', 'intermediate', 'advanced');

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text not null,
  avatar_url  text,
  role        public.user_role not null default 'learner',
  department  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.get_my_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean language sql stable as $$
  select coalesce(public.get_my_role() = 'admin', false)
$$;

create or replace function public.is_staff()
returns boolean language sql stable as $$
  select coalesce(public.get_my_role() in ('admin', 'instructor'), false)
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.protect_profile_fields()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and (new.role is distinct from old.role or new.is_active is distinct from old.is_active) then
    raise exception 'Only administrators can change role or active status';
  end if;
  return new;
end $$;

create trigger profiles_protect_fields before update on public.profiles
  for each row execute function public.protect_profile_fields();

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  color       text not null default 'blue',
  created_at  timestamptz not null default now()
);

create table public.courses (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  slug              text not null unique,
  description       text,
  thumbnail_url     text,
  category_id       uuid references public.categories (id) on delete set null,
  instructor_id     uuid references public.profiles (id) on delete set null,
  level             public.course_level not null default 'beginner',
  type              public.course_type not null default 'self_paced',
  status            public.course_status not null default 'draft',
  duration_minutes  integer not null default 0,
  language          text not null default 'id',
  is_featured       boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index on public.courses (category_id);
create index on public.courses (instructor_id);
create index on public.courses (status);
create trigger courses_updated_at before update on public.courses
  for each row execute function public.set_updated_at();

create table public.modules (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references public.courses (id) on delete cascade,
  title        text not null,
  description  text,
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);
create index on public.modules (course_id, position);

create table public.lessons (
  id                uuid primary key default gen_random_uuid(),
  module_id         uuid not null references public.modules (id) on delete cascade,
  title             text not null,
  type              public.lesson_type not null default 'video',
  content_url       text,
  body              text,
  duration_minutes  integer not null default 0,
  position          integer not null default 0,
  created_at        timestamptz not null default now()
);
create index on public.lessons (module_id, position);

create table public.enrollments (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  course_id         uuid not null references public.courses (id) on delete cascade,
  status            public.enrollment_status not null default 'not_started',
  progress_percent  numeric(5, 2) not null default 0 check (progress_percent between 0 and 100),
  is_favorite       boolean not null default false,
  enrolled_at       timestamptz not null default now(),
  last_accessed_at  timestamptz,
  completed_at      timestamptz,
  unique (user_id, course_id)
);
create index on public.enrollments (course_id);

create table public.lesson_progress (
  user_id       uuid not null references public.profiles (id) on delete cascade,
  lesson_id     uuid not null references public.lessons (id) on delete cascade,
  completed_at  timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.learning_paths (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  slug           text not null unique,
  description    text,
  thumbnail_url  text,
  category_id    uuid references public.categories (id) on delete set null,
  is_published   boolean not null default false,
  created_at     timestamptz not null default now()
);

create table public.learning_path_courses (
  path_id    uuid not null references public.learning_paths (id) on delete cascade,
  course_id  uuid not null references public.courses (id) on delete cascade,
  level      public.path_level not null default 'basic',
  position   integer not null default 0,
  primary key (path_id, course_id)
);

create table public.live_sessions (
  id             uuid primary key default gen_random_uuid(),
  course_id      uuid references public.courses (id) on delete set null,
  category_id    uuid references public.categories (id) on delete set null,
  instructor_id  uuid references public.profiles (id) on delete set null,
  title          text not null,
  description    text,
  level          public.course_level not null default 'all_level',
  thumbnail_url  text,
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  meeting_url    text,
  recording_url  text,
  capacity       integer,
  created_at     timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index on public.live_sessions (starts_at);

create table public.live_session_registrations (
  session_id     uuid not null references public.live_sessions (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  registered_at  timestamptz not null default now(),
  attended       boolean not null default false,
  primary key (session_id, user_id)
);

create table public.assignments (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references public.courses (id) on delete cascade,
  title        text not null,
  description  text,
  type         public.work_type not null default 'individual',
  due_at       timestamptz,
  max_score    integer not null default 100,
  created_at   timestamptz not null default now()
);
create index on public.assignments (course_id, due_at);

create table public.assignment_submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  file_url       text,
  note           text,
  status         public.submission_status not null default 'in_progress',
  score          numeric(5, 2),
  feedback       text,
  submitted_at   timestamptz,
  graded_at      timestamptz,
  graded_by      uuid references public.profiles (id) on delete set null,
  unique (assignment_id, user_id)
);

create table public.quizzes (
  id                  uuid primary key default gen_random_uuid(),
  course_id           uuid not null references public.courses (id) on delete cascade,
  title               text not null,
  description         text,
  time_limit_minutes  integer not null default 30,
  passing_score       integer not null default 70,
  due_at              timestamptz,
  is_published        boolean not null default true,
  created_at          timestamptz not null default now()
);
create index on public.quizzes (course_id, due_at);

create table public.quiz_questions (
  id        uuid primary key default gen_random_uuid(),
  quiz_id   uuid not null references public.quizzes (id) on delete cascade,
  question  text not null,
  options   jsonb not null default '[]',
  points    integer not null default 1,
  position  integer not null default 0
);
create index on public.quiz_questions (quiz_id, position);

create table public.quiz_answer_keys (
  question_id     uuid primary key references public.quiz_questions (id) on delete cascade,
  correct_option  integer not null
);

create table public.quiz_attempts (
  id            uuid primary key default gen_random_uuid(),
  quiz_id       uuid not null references public.quizzes (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  answers       jsonb not null default '{}',
  score         numeric(5, 2),
  passed        boolean,
  started_at    timestamptz not null default now(),
  submitted_at  timestamptz
);
create index on public.quiz_attempts (user_id, quiz_id);

create table public.certificates (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  course_id       uuid not null references public.courses (id) on delete cascade,
  certificate_no  text not null unique
                  default ('LMA-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 8))),
  final_score     numeric(5, 2),
  issued_at       timestamptz not null default now(),
  unique (user_id, course_id)
);

create table public.discussions (
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid references public.courses (id) on delete set null,
  author_id    uuid not null references public.profiles (id) on delete cascade,
  title        text not null,
  body         text not null,
  type         public.discussion_type not null default 'discussion',
  tags         text[] not null default '{}',
  is_resolved  boolean not null default false,
  view_count   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.discussions (created_at desc);
create trigger discussions_updated_at before update on public.discussions
  for each row execute function public.set_updated_at();

create table public.discussion_replies (
  id             uuid primary key default gen_random_uuid(),
  discussion_id  uuid not null references public.discussions (id) on delete cascade,
  author_id      uuid not null references public.profiles (id) on delete cascade,
  body           text not null,
  created_at     timestamptz not null default now()
);
create index on public.discussion_replies (discussion_id, created_at);

create table public.resources (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  description     text,
  category        text not null,
  file_type       text,
  file_url        text not null,
  size_bytes      bigint,
  course_id       uuid references public.courses (id) on delete set null,
  uploaded_by     uuid references public.profiles (id) on delete set null,
  tags            text[] not null default '{}',
  download_count  integer not null default 0,
  created_at      timestamptz not null default now()
);

create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  title       text not null,
  body        text,
  link        text,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index on public.notifications (user_id, is_read);

create table public.help_articles (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  slug        text not null unique,
  category    text not null,
  body        text not null,
  view_count  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  subject     text not null,
  body        text not null,
  category    text,
  status      public.ticket_status not null default 'open',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger support_tickets_updated_at before update on public.support_tickets
  for each row execute function public.set_updated_at();

create table public.app_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

alter table public.profiles                   enable row level security;
alter table public.categories                 enable row level security;
alter table public.courses                    enable row level security;
alter table public.modules                    enable row level security;
alter table public.lessons                    enable row level security;
alter table public.enrollments                enable row level security;
alter table public.lesson_progress            enable row level security;
alter table public.learning_paths             enable row level security;
alter table public.learning_path_courses      enable row level security;
alter table public.live_sessions              enable row level security;
alter table public.live_session_registrations enable row level security;
alter table public.assignments                enable row level security;
alter table public.assignment_submissions     enable row level security;
alter table public.quizzes                    enable row level security;
alter table public.quiz_questions             enable row level security;
alter table public.quiz_answer_keys           enable row level security;
alter table public.quiz_attempts              enable row level security;
alter table public.certificates               enable row level security;
alter table public.discussions                enable row level security;
alter table public.discussion_replies         enable row level security;
alter table public.resources                  enable row level security;
alter table public.announcements              enable row level security;
alter table public.notifications              enable row level security;
alter table public.help_articles              enable row level security;
alter table public.support_tickets            enable row level security;
alter table public.app_settings               enable row level security;

create policy "profiles: read by signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles: admin manage" on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "categories: read" on public.categories for select to authenticated using (true);
create policy "categories: staff manage" on public.categories for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "courses: read published" on public.courses for select to authenticated
  using (status = 'published' or public.is_staff());
create policy "courses: staff manage" on public.courses for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "modules: read" on public.modules for select to authenticated
  using (exists (select 1 from public.courses c where c.id = course_id));
create policy "modules: staff manage" on public.modules for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "lessons: read" on public.lessons for select to authenticated
  using (exists (select 1 from public.modules m where m.id = module_id));
create policy "lessons: staff manage" on public.lessons for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "learning_paths: read" on public.learning_paths for select to authenticated
  using (is_published or public.is_staff());
create policy "learning_paths: staff manage" on public.learning_paths for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "learning_path_courses: read" on public.learning_path_courses for select to authenticated using (true);
create policy "learning_path_courses: staff manage" on public.learning_path_courses for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "live_sessions: read" on public.live_sessions for select to authenticated using (true);
create policy "live_sessions: staff manage" on public.live_sessions for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "assignments: read" on public.assignments for select to authenticated using (true);
create policy "assignments: staff manage" on public.assignments for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "quizzes: read" on public.quizzes for select to authenticated
  using (is_published or public.is_staff());
create policy "quizzes: staff manage" on public.quizzes for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "quiz_questions: read" on public.quiz_questions for select to authenticated using (true);
create policy "quiz_questions: staff manage" on public.quiz_questions for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "quiz_answer_keys: staff only" on public.quiz_answer_keys for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "resources: read" on public.resources for select to authenticated using (true);
create policy "resources: staff manage" on public.resources for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "announcements: read" on public.announcements for select to authenticated using (true);
create policy "announcements: staff manage" on public.announcements for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "help_articles: read" on public.help_articles for select to authenticated using (true);
create policy "help_articles: staff manage" on public.help_articles for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "app_settings: read" on public.app_settings for select to authenticated using (true);
create policy "app_settings: admin manage" on public.app_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "enrollments: own" on public.enrollments for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "enrollments: staff manage" on public.enrollments for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "lesson_progress: own" on public.lesson_progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "lesson_progress: staff read" on public.lesson_progress for select to authenticated
  using (public.is_staff());

create policy "registrations: own" on public.live_session_registrations for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "registrations: staff manage" on public.live_session_registrations for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "submissions: own read" on public.assignment_submissions for select to authenticated
  using (user_id = auth.uid());
create policy "submissions: own insert" on public.assignment_submissions for insert to authenticated
  with check (user_id = auth.uid() and status <> 'graded' and score is null and graded_at is null);
create policy "submissions: own update before graded" on public.assignment_submissions for update to authenticated
  using (user_id = auth.uid() and status <> 'graded')
  with check (user_id = auth.uid() and status <> 'graded' and score is null and graded_at is null);
create policy "submissions: staff manage" on public.assignment_submissions for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "quiz_attempts: own read" on public.quiz_attempts for select to authenticated
  using (user_id = auth.uid());
create policy "quiz_attempts: own insert" on public.quiz_attempts for insert to authenticated
  with check (user_id = auth.uid() and score is null and passed is null);
create policy "quiz_attempts: own update answers" on public.quiz_attempts for update to authenticated
  using (user_id = auth.uid() and submitted_at is null)
  with check (user_id = auth.uid() and score is null and passed is null);
create policy "quiz_attempts: staff manage" on public.quiz_attempts for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "certificates: own read" on public.certificates for select to authenticated
  using (user_id = auth.uid());
create policy "certificates: staff manage" on public.certificates for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "notifications: own" on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy "notifications: own mark read" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications: own delete" on public.notifications for delete to authenticated
  using (user_id = auth.uid());
create policy "notifications: staff manage" on public.notifications for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "tickets: own read" on public.support_tickets for select to authenticated
  using (user_id = auth.uid());
create policy "tickets: own insert" on public.support_tickets for insert to authenticated
  with check (user_id = auth.uid());
create policy "tickets: staff manage" on public.support_tickets for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "discussions: read" on public.discussions for select to authenticated using (true);
create policy "discussions: create own" on public.discussions for insert to authenticated
  with check (author_id = auth.uid());
create policy "discussions: edit own or staff" on public.discussions for update to authenticated
  using (author_id = auth.uid() or public.is_staff());
create policy "discussions: delete own or staff" on public.discussions for delete to authenticated
  using (author_id = auth.uid() or public.is_staff());

create policy "replies: read" on public.discussion_replies for select to authenticated using (true);
create policy "replies: create own" on public.discussion_replies for insert to authenticated
  with check (author_id = auth.uid());
create policy "replies: edit own or staff" on public.discussion_replies for update to authenticated
  using (author_id = auth.uid() or public.is_staff());
create policy "replies: delete own or staff" on public.discussion_replies for delete to authenticated
  using (author_id = auth.uid() or public.is_staff());

insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', true),
  ('course-content', 'course-content', false),
  ('resources', 'resources', false),
  ('submissions', 'submissions', false)
on conflict (id) do nothing;

create policy "avatars: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars: update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "content: read" on storage.objects for select to authenticated
  using (bucket_id in ('course-content', 'resources'));
create policy "content: staff manage" on storage.objects for all to authenticated
  using (bucket_id in ('course-content', 'resources') and public.is_staff())
  with check (bucket_id in ('course-content', 'resources') and public.is_staff());

create policy "submissions: own files" on storage.objects for all to authenticated
  using (bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "submissions: staff read" on storage.objects for select to authenticated
  using (bucket_id = 'submissions' and public.is_staff());
